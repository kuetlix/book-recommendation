"""Benchmark: how does the data structure affect data-processing time?

Run from the project root with the venv active:  python ml/benchmark.py

It only READS the real tables. The document-style copy of the ratings is built in a
TEMP table, which disappears when the script ends. Nothing is written to your data.

It compares two ways of storing the same ratings:
  1) relational : one row per (user, book, rating)         -> the table we use (ratings)
  2) document   : one JSONB document per user              -> {"book_id": rating, ...}
and also prints F1@10, computed from the latest saved model run.
"""
import os
import statistics
import time

import pandas as pd
import psycopg

DATABASE_URL = os.environ.get("DATABASE_URL", "dbname=bookrec")


def timed(fn, runs):
    """Run fn several times and return (median seconds, result of the last run)."""
    times = []
    result = None
    for _ in range(runs):
        start = time.perf_counter()
        result = fn()
        times.append(time.perf_counter() - start)
    return statistics.median(times), result


def ms(seconds):
    return f"{seconds * 1000:9.2f} ms"


def main():
    with psycopg.connect(DATABASE_URL) as conn:
        cur = conn.cursor()
        print("Connected to database:", conn.info.dbname, "| host:", conn.info.host or "(local socket)")

        # ---------- F1 from the latest model run ----------
        cur.execute(
            "SELECT id, algorithm, k, precision_at_k, recall_at_k "
            "FROM model_runs ORDER BY id DESC LIMIT 1"
        )
        run = cur.fetchone()
        if run:
            run_id, algo, k, p, r = run
            p, r = float(p), float(r)
            f1 = 2 * p * r / (p + r) if (p + r) else 0.0
            print(f"\nLatest model run #{run_id} ({algo}, k={k}): "
                  f"Precision@{k}={p:.4f}  Recall@{k}={r:.4f}  F1@{k}={f1:.4f}")

        # ---------- build the document-style copy (TEMP table) ----------
        user_key = "COALESCE(seed_user_id, -user_id)"
        build_start = time.perf_counter()
        cur.execute(
            f"""CREATE TEMP TABLE user_docs AS
                SELECT {user_key} AS user_key,
                       jsonb_object_agg(book_id::text, rating) AS ratings
                FROM ratings
                GROUP BY {user_key}"""
        )
        cur.execute("ALTER TABLE user_docs ADD PRIMARY KEY (user_key)")
        build_time = time.perf_counter() - build_start
        cur.execute("ANALYZE user_docs")

        cur.execute("SELECT count(*) FROM ratings")
        n_ratings = cur.fetchone()[0]
        cur.execute("SELECT count(*) FROM user_docs")
        n_docs = cur.fetchone()[0]

        cur.execute("SELECT pg_total_relation_size('ratings'), pg_total_relation_size('user_docs')")
        size_rel, size_doc = cur.fetchone()

        # a heavy user and a popular book for the lookup tests
        cur.execute(f"SELECT {user_key} FROM ratings GROUP BY {user_key} ORDER BY count(*) DESC LIMIT 1")
        sample_user = cur.fetchone()[0]
        cur.execute("SELECT book_id FROM ratings GROUP BY book_id ORDER BY count(*) DESC LIMIT 1")
        sample_book = cur.fetchone()[0]

        print(f"\nData: {n_ratings} ratings -> {n_docs} user documents "
              f"(document table built in {build_time:.2f} s)")
        print(f"Size on disk (table + indexes): relational {size_rel / 1e6:.1f} MB | "
              f"document {size_doc / 1e6:.1f} MB")

        # ---------- test 1: load everything for training ----------
        def load_relational():
            cur.execute(f"SELECT {user_key}, book_id, rating FROM ratings")
            return pd.DataFrame(cur.fetchall(), columns=["user_key", "book_id", "rating"])

        def load_document():
            cur.execute("SELECT user_key, ratings FROM user_docs")
            rows = []
            for key, doc in cur.fetchall():
                for book_id, rating in doc.items():
                    rows.append((key, int(book_id), rating))
            return pd.DataFrame(rows, columns=["user_key", "book_id", "rating"])

        t_rel, df_rel = timed(load_relational, 3)
        t_doc, df_doc = timed(load_document, 3)
        same = len(df_rel) == len(df_doc)

        # ---------- test 2: all ratings of ONE user ----------
        # filter on the real column (seed_user_id or user_id) so the index can be used
        owner_col = "seed_user_id" if sample_user > 0 else "user_id"
        owner_val = sample_user if sample_user > 0 else -sample_user
        t_user_rel, _ = timed(lambda: cur.execute(
            f"SELECT book_id, rating FROM ratings WHERE {owner_col} = %s", (owner_val,)).fetchall(), 20)
        t_user_doc, _ = timed(lambda: cur.execute(
            "SELECT ratings FROM user_docs WHERE user_key = %s", (sample_user,)).fetchall(), 20)

        # ---------- test 3: average rating of ONE book ----------
        t_book_rel, _ = timed(lambda: cur.execute(
            "SELECT avg(rating), count(*) FROM ratings WHERE book_id = %s", (sample_book,)).fetchall(), 20)
        t_book_doc, _ = timed(lambda: cur.execute(
            "SELECT avg((ratings ->> %s)::int), count(*) FROM user_docs WHERE ratings ? %s",
            (str(sample_book), str(sample_book))).fetchall(), 5)

        # same test with a GIN index on the documents
        cur.execute("CREATE INDEX idx_user_docs_gin ON user_docs USING GIN (ratings)")
        cur.execute("ANALYZE user_docs")
        t_book_gin, _ = timed(lambda: cur.execute(
            "SELECT avg((ratings ->> %s)::int), count(*) FROM user_docs WHERE ratings ? %s",
            (str(sample_book), str(sample_book))).fetchall(), 20)

        print("\nMedian time (lower is better)")
        print("-" * 66)
        print(f"{'Test':<42}{'relational':>12}{'document':>12}")
        print(f"{'1) load all ratings for training':<42}{ms(t_rel):>12}{ms(t_doc):>12}")
        print(f"{'2) all ratings of one user':<42}{ms(t_user_rel):>12}{ms(t_user_doc):>12}")
        print(f"{'3) average rating of one book (no GIN)':<42}{ms(t_book_rel):>12}{ms(t_book_doc):>12}")
        print(f"{'3b) same, document with GIN index':<42}{'':>12}{ms(t_book_gin):>12}")
        print("-" * 66)
        print("Same number of rows loaded by both designs:", same)

        conn.rollback()  # nothing to keep: the TEMP table is dropped too


if __name__ == "__main__":
    main()
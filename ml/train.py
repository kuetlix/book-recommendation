"""Offline training script: item-based collaborative filtering.

Run from the project root with the venv active:  python ml/train.py
Steps: load ratings -> hide 20% as test -> cosine similarity between books
-> measure Precision@10 / Recall@10 -> save similar books and the result.
"""
import os
import time

import numpy as np
import pandas as pd
import psycopg
from psycopg.types.json import Jsonb
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity

DATABASE_URL = os.environ.get("DATABASE_URL", "dbname=bookrec")
TOP_K = 50           # similar books stored for each book
EVAL_K = 10          # Precision@10 and Recall@10
LIKE_THRESHOLD = 4   # a rating >= 4 means "the user liked this book"

#read with sql from db
def load_data(conn):
    """Read all ratings and all book ids from the database."""
    with conn.cursor() as cur:
        # Seed users and real users share one column: real users get a negative key
        cur.execute("SELECT COALESCE(seed_user_id, -user_id), book_id, rating FROM ratings")
        ratings = pd.DataFrame(cur.fetchall(), columns=["user_key", "book_id", "rating"])

        cur.execute("SELECT id FROM books ORDER BY id")
        book_ids = [row[0] for row in cur.fetchall()]
    return ratings, book_ids

#20 randomly,model dont see them
def split_train_test(ratings):
    """Hide about 20% of the ratings. The model must never see them while training."""
    rng = np.random.default_rng(42)
    is_test = rng.random(len(ratings)) < 0.2
    return ratings[~is_test], ratings[is_test]

#row user,column books
def build_matrix(ratings, book_ids):
    """Table of users (rows) x books (columns). A cell is the rating, or 0 if not rated."""
    book_index = {book_id: i for i, book_id in enumerate(book_ids)}
    user_codes, user_keys = pd.factorize(ratings["user_key"])
    columns = ratings["book_id"].map(book_index).to_numpy()
    return csr_matrix(
        (ratings["rating"].to_numpy(dtype=float), (user_codes, columns)),
        shape=(len(user_keys), len(book_ids)),
    )

#compute cosine similarity between books most similar 50 books
def compute_similar_books(matrix, book_ids):
    """For every book, find the TOP_K most similar books using cosine similarity."""
    similarity = cosine_similarity(matrix.T.tocsr())  # books x books
    np.fill_diagonal(similarity, 0)                   # a book is not similar to itself

    similar = {}
    for i, book_id in enumerate(book_ids):
        best = np.argsort(similarity[i])[::-1][:TOP_K]
        similar[book_id] = [
            {"book_id": book_ids[j], "score": round(float(similarity[i, j]), 4)}
            for j in best
            if similarity[i, j] > 0
        ]
    return similar

#evaluate the model
def evaluate(train, test, similar):
    """Average Precision@10 and Recall@10 over users, using only the hidden test ratings."""
    seen = train.groupby("user_key")["book_id"].apply(set)
    liked_train = train[train["rating"] >= LIKE_THRESHOLD].groupby("user_key")
    hidden_liked = test[test["rating"] >= LIKE_THRESHOLD].groupby("user_key")["book_id"].apply(set)

    precisions, recalls = [], []
    for user, relevant in hidden_liked.items():
        if user not in liked_train.groups:
            continue  # nothing to base recommendations on

        # Score every candidate book: similarity x the rating the user gave
        scores = {}
        rows = liked_train.get_group(user)
        for book_id, rating in zip(rows["book_id"], rows["rating"]):
            for item in similar[book_id]:
                if item["book_id"] not in seen[user]:
                    scores[item["book_id"]] = scores.get(item["book_id"], 0) + item["score"] * rating
        top = sorted(scores, key=scores.get, reverse=True)[:EVAL_K]
        hits = len(set(top) & relevant)
        precisions.append(hits / EVAL_K)
        recalls.append(hits / len(relevant))

    return float(np.mean(precisions)), float(np.mean(recalls)), len(precisions)

#save the similar books to db as jsonb
def save_similar_books(conn, similar):
    with conn.cursor() as cur:
        cur.executemany(
            "UPDATE books SET similar_books = %s WHERE id = %s",
            [(Jsonb(items), book_id) for book_id, items in similar.items()],
        )

#save the model run to db
def save_model_run(conn, precision, recall, train_count, millis):
    with conn.cursor() as cur:
        cur.execute(
            """INSERT INTO model_runs
                 (algorithm, k, precision_at_k, recall_at_k, train_ratings_count, training_time_ms)
               VALUES (%s, %s, %s, %s, %s, %s)
               RETURNING id""",
            ("item-based cosine", EVAL_K, round(precision, 4), round(recall, 4), train_count, millis),
        )
        return cur.fetchone()[0]


def main():
    started = time.time()

    with psycopg.connect(DATABASE_URL) as conn:
        ratings, book_ids = load_data(conn)
        train, test = split_train_test(ratings)
        print(f"books: {len(book_ids)}, ratings: {len(ratings)} (train {len(train)}, test {len(test)})")

        # 1) Measure quality: learn from train only, test on the hidden ratings
        similar_train = compute_similar_books(build_matrix(train, book_ids), book_ids)
        precision, recall, users = evaluate(train, test, similar_train)

        # 2) Final model: learn again from ALL ratings and save it for the website
        similar_all = compute_similar_books(build_matrix(ratings, book_ids), book_ids)
        save_similar_books(conn, similar_all)

        millis = int((time.time() - started) * 1000)
        run_id = save_model_run(conn, precision, recall, len(train), millis)

    print(f"evaluated users: {users}")
    print(f"Precision@{EVAL_K}: {precision:.4f}")
    print(f"Recall@{EVAL_K}: {recall:.4f}")
    print(f"saved model_runs id {run_id} ({millis} ms)")


if __name__ == "__main__":
    main()
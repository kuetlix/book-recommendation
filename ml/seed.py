import pandas as pd
import os
import psycopg

books = pd.read_csv("data/books.csv", dtype={"isbn": str})
ratings = pd.read_csv("data/ratings.csv")

print(len(books), "books")
print(len(ratings), "ratings")

# 1) Remove duplicate (user, book) pairs
before = len(ratings)
ratings = ratings.drop_duplicates(subset=["user_id", "book_id"])
print("duplicates removed:", before - len(ratings))

# 2) Pick the 3000 most popular books (real Goodreads popularity)
top_books = books.sort_values("ratings_count", ascending=False).head(3000)
top_ids = top_books["id"]

# 3) Keep only the ratings of those books
top_ratings = ratings[ratings["book_id"].isin(top_ids)]

per_book = top_ratings.groupby("book_id").size()
print("books kept:", len(top_books))
print("ratings kept:", len(top_ratings))
print("distinct users:", top_ratings["user_id"].nunique())
print("ratings per book - min:", per_book.min(), "max:", per_book.max())

# ---- Tags -> genres ----
# raw tag name -> our genre name (anything not listed is dropped)
GENRE_MAP = {
    "fiction": "fiction", "novels": "fiction", "novel": "fiction",
    "fantasy": "fantasy", "urban-fantasy": "fantasy",
    "science-fiction": "science-fiction", "sci-fi": "science-fiction", "scifi": "science-fiction",
    "classics": "classics", "classic": "classics",
    "young-adult": "young-adult", "ya": "young-adult",
    "romance": "romance",
    "historical-fiction": "historical-fiction", "historical": "historical-fiction",
    "non-fiction": "non-fiction", "nonfiction": "non-fiction",
    "mystery": "mystery", "crime": "mystery",
    "thriller": "thriller", "suspense": "thriller",
    "paranormal": "paranormal", "supernatural": "paranormal",
    "contemporary": "contemporary", "contemporary-fiction": "contemporary",
    "realistic-fiction": "contemporary",
    "horror": "horror",
    "dystopian": "dystopian", "dystopia": "dystopian",
    "children": "children", "childrens": "children", "children-s": "children",
    "children-s-books": "children", "kids": "children", "picture-books": "children",
    "middle-grade": "children",
    "humor": "humor",
    "adventure": "adventure",
    "chick-lit": "chick-lit",
    "graphic-novels": "graphic-novels", "graphic-novel": "graphic-novels", "comics": "graphic-novels",
    "memoir": "biography", "biography": "biography",
    "history": "history",
    "poetry": "poetry",
    "philosophy": "philosophy",
    "plays": "plays", "drama": "drama",
    "literature": "literature",
}

book_tags = pd.read_csv("data/book_tags.csv")
tags = pd.read_csv("data/tags.csv")

# book_tags.goodreads_book_id matches books.book_id (NOT books.id)
bt = book_tags[book_tags["goodreads_book_id"].isin(top_books["book_id"])]
bt = bt.merge(tags, on="tag_id")
bt = bt[bt["tag_name"].isin(list(GENRE_MAP))]
bt["genre"] = bt["tag_name"].map(GENRE_MAP)

# total votes per (book, genre), then keep the 5 strongest genres per book
genre_counts = bt.groupby(["goodreads_book_id", "genre"])["count"].sum().reset_index()
genre_counts = genre_counts.sort_values(["goodreads_book_id", "count"], ascending=[True, False])
book_genres = genre_counts.groupby("goodreads_book_id")["genre"].apply(lambda g: list(g.head(5)))

top_books = top_books.copy()
top_books["tags"] = top_books["book_id"].map(book_genres)
top_books["tags"] = top_books["tags"].apply(lambda x: x if isinstance(x, list) else [])

print("books with no genre:", (top_books["tags"].str.len() == 0).sum())
print(top_books[["title", "tags"]].head(10).to_string())

# ---- Compute rating stats from the ratings we keep ----
stats = top_ratings.groupby("book_id")["rating"].agg(["mean", "size"])
top_books["avg"] = top_books["id"].map(stats["mean"]).round(2)
top_books["cnt"] = top_books["id"].map(stats["size"])

# ---- Build rows for the books table ----
book_rows = []
for r in top_books.itertuples():
    isbn = None if pd.isna(r.isbn) else str(r.isbn).zfill(10)
    year = None if pd.isna(r.original_publication_year) else int(r.original_publication_year)
    lang = None if pd.isna(r.language_code) else r.language_code
    book_rows.append((
        int(r.book_id), r.title, r.authors, year, lang, isbn,
        float(r.avg), int(r.cnt), int(r.work_text_reviews_count), r.tags,
    ))

# ---- Write to PostgreSQL ----
DB_URL = os.environ.get("DATABASE_URL", "dbname=bookrec")

with psycopg.connect(DB_URL) as conn:
    with conn.cursor() as cur:
        cur.execute("TRUNCATE ratings, books RESTART IDENTITY CASCADE")
        cur.executemany(
            """
            INSERT INTO books
              (goodreads_book_id, title, authors, original_publication_year,
               language, isbn, average_rating, ratings_count, reviews_count, tags)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s::text[])
            """,
            book_rows,
        )
print("books inserted:", len(book_rows))

# ---- Map CSV book ids -> our database book ids ----
with psycopg.connect(DB_URL) as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT goodreads_book_id, id FROM books")
        gr_to_db = dict(cur.fetchall())          # {goodreads id: our id}

csv_to_gr = dict(zip(top_books["id"], top_books["book_id"]))   # {csv id: goodreads id}
csv_to_db = {csv_id: gr_to_db[gr] for csv_id, gr in csv_to_gr.items()}

top_ratings = top_ratings.copy()
top_ratings["db_book_id"] = top_ratings["book_id"].map(csv_to_db)
print("unmapped ratings:", top_ratings["db_book_id"].isna().sum())

# ---- Bulk-load the ratings ----
with psycopg.connect(DB_URL) as conn:
    with conn.cursor() as cur:
        with cur.copy("COPY ratings (seed_user_id, book_id, rating) FROM STDIN") as copy:
            for row in top_ratings[["user_id", "db_book_id", "rating"]].itertuples(index=False):
                copy.write_row((int(row.user_id), int(row.db_book_id), int(row.rating)))
print("ratings inserted:", len(top_ratings))
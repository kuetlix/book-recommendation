--To run the file again, first delete the old tables.
DROP TABLE IF EXISTS recommendations CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS model_runs CASCADE;
DROP TABLE IF EXISTS books CASCADE;
DROP TABLE IF EXISTS users CASCADE;

--1)Users:users who register on the site
CREATE TABLE users(
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW() --TIMESTAMP WITH TIME ZONE
);

--2)Books:Goodbooks-10k dataset but 3k of them are used in the project
CREATE TABLE books(
    id                        SERIAL PRIMARY KEY,--primary key for the table
    goodreads_book_id         INTEGER UNIQUE,
    title                     TEXT NOT NULL,
    authors                   TEXT NOT NULL,
    original_publication_year INTEGER,
    language                  TEXT,
    isbn                      TEXT,
    average_rating            NUMERIC(3,2) NOT NULL DEFAULT 0,
    ratings_count             INTEGER      NOT NULL DEFAULT 0,
    reviews_count             INTEGER      NOT NULL DEFAULT 0,
    tags                      TEXT[]       NOT NULL DEFAULT '{}',--array of tags for the book {'fantasy','favorites','owned,young-adult','classics'}
    similar_books             JSONB        NOT NULL DEFAULT '[]'
);

--3)model_runs:one row each tme Python training script runs
CREATE TABLE model_runs (
    id                  SERIAL PRIMARY KEY,
    algorithm           TEXT         NOT NULL,
    k                   INTEGER      NOT NULL DEFAULT 10,
    precision_at_k      NUMERIC(6,4) NOT NULL,
    recall_at_k         NUMERIC(6,4) NOT NULL,
    train_ratings_count INTEGER      NOT NULL,
    training_time_ms    INTEGER      NOT NULL,
    trained_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

--4) ratings: 1-5 star ratings (site users + Kaggle seed users)
CREATE TABLE ratings (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
    seed_user_id INTEGER,
    book_id      INTEGER  NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_ratings_user_book      UNIQUE (user_id, book_id),
    CONSTRAINT uq_ratings_seed_user_book UNIQUE (seed_user_id, book_id),
    CONSTRAINT chk_ratings_one_owner     CHECK (num_nonnulls(user_id, seed_user_id) = 1)
);

--5) reviews: user reviews of books
CREATE TABLE reviews (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    text       TEXT    NOT NULL CHECK (length(trim(text)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

--6) recommendations: personal recommendation list generated for a user
CREATE TABLE recommendations (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    items        JSONB   NOT NULL,
    model_run_id INTEGER REFERENCES model_runs(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

--indexes: speed up frequent queries
CREATE INDEX idx_ratings_book_id  ON ratings (book_id);
CREATE INDEX idx_reviews_book_id  ON reviews (book_id);
CREATE INDEX idx_reviews_user_id  ON reviews (user_id);
CREATE INDEX idx_recs_user_id     ON recommendations (user_id);
CREATE INDEX idx_books_tags       ON books USING GIN (tags);
CREATE INDEX idx_books_year       ON books (original_publication_year);
CREATE INDEX idx_books_avg_rating ON books (average_rating);
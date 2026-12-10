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
    created_at TIMESTAMPTZ DEFAULT NOW() --TIMESTAMP WITH TIME ZONE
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

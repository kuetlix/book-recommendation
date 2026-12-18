# Book Recommendation: A Full-Stack Platform Based on User Ratings

Web Programming 2026 final project and Database & Machine Learning Integration project.
**Author:** Kübra Etli (student no. 230408003)<br>
**Repository:** https://github.com/kuetlix/book-recommendation

Users browse and filter 3,000 books, rate and review them, and get personalized
recommendations. Recommendations come from an item-based collaborative filtering model
that **reads its data directly from PostgreSQL and writes its results back to PostgreSQL**.

## Architecture

![Architecture](docs/architecture.png)

| Layer | Technology |
|---|---|
| Client | React, Vite, react-router, axios |
| API | Node.js, Express 5, JWT, bcrypt, `pg` |
| Database | PostgreSQL 16 (6 tables, 7 indexes) |
| ML pipeline | Python, pandas, scikit-learn, psycopg 3 |

The API builds each cover URL from the book's ISBN; the browser loads the image from Open Library and shows a placeholder if there is none.

Data flow: browser → REST API (HTTP/JSON, JWT in `Authorization` header) → PostgreSQL (parameterized SQL).
The ML scripts run offline: `train.py` reads ratings from the database, trains the model and
stores the similar-books table and the evaluation result back in the database.

## Database

Tables: `users`, `books`, `ratings`, `reviews`, `recommendations`, `model_runs`.
Full definition: [`database/schema.sql`](database/schema.sql).

## Machine learning model

- **Algorithm:** item-based collaborative filtering with cosine similarity; the top 50 similar books of every book are stored in `books.similar_books`.
- **Split:** 80% train / 20% test (239,516 / 59,827 ratings). A rating of 4 or higher means "liked".
- **Metrics (Precision@10 / Recall@10):** 0.0931 / 0.2563 (8,550 evaluated users). Each run is saved in `model_runs` and shown on the *Model Performance* page.
- **Dataset:** Kaggle *Goodbooks-10k*. The file has 981,756 ratings for 10,000 books; the project uses the 3,000 most-rated books, which gives 299,343 ratings from 18,357 users.

## Requirements

| Software | Version used |
|---|---|
| Node.js | 26.10 |
| PostgreSQL | 16.16 |
| Python | 3.12 |
| Express | 5 |
| React / Vite | 19 / 8 |
| Docker Desktop (optional) | 28.3 |

## Setup

```bash
git clone https://github.com/kuetlix/book-recommendation.git
cd book-recommendation
```

**1. Database**

```bash
createdb bookrec
psql bookrec -f database/schema.sql
```

**2. Dataset.** Download *Goodbooks-10k* from Kaggle and put `books.csv`, `ratings.csv`,
`book_tags.csv` and `tags.csv` into a `data/` folder in the project root (the folder is git-ignored).

**3. Load the data and train the model**

```bash
python3 -m venv ml/venv
source ml/venv/bin/activate
pip install -r ml/requirements.txt
python ml/seed.py      # CSV -> PostgreSQL (WARNING: truncates books and ratings)
python ml/train.py     # PostgreSQL -> model -> PostgreSQL
```

Both scripts use the `DATABASE_URL` environment variable and fall back to the local `bookrec` database.

**4. API**

```bash
cd server
cp .env.example .env      # then set JWT_SECRET to a long random value
npm install
npm run dev               # http://localhost:4000
```

Check: `curl http://localhost:4000/api/health` → `{"status":"ok","books":3000}`

**5. Client**

```bash
cd ../client              # from server/ back to the project root, then into client/
cp .env.example .env      # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev               # http://localhost:5173
```

## API

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | no | Create account / get JWT |
| GET | `/api/books` | no | List with search, filters, sorting, pagination |
| GET | `/api/books/:id` | no | Book detail and similar books |
| GET, POST | `/api/ratings` | yes | List / create own ratings |
| PUT, DELETE | `/api/ratings/:id` | yes | Edit / delete own rating |
| GET, POST | `/api/books/:id/reviews` | GET no, POST yes | List / write reviews |
| PUT, DELETE | `/api/reviews/:id` | yes | Edit / delete own review |
| GET | `/api/users/me` | yes | Profile with own ratings and reviews |
| GET | `/api/recommendations/me` | yes | Personalized (or starter) recommendations |
| GET | `/api/model/metrics` | no | Latest model run and history |

## Security notes

- `.env` files are never committed; only `.env.example` with placeholders.
- All SQL uses parameterized queries; sort columns are whitelisted.
- Passwords are hashed with bcrypt; sessions use signed JWTs.

## Model evaluation and data-structure comparison

**F1 score.** F1 is the harmonic mean of precision and recall: F1 = 2 · P · R / (P + R).
With Precision@10 = 0.0931 and Recall@10 = 0.2563 the model gets **F1@10 ≈ 0.137**.
This is computed from the two averaged metrics, not as the average of per-user F1 values.

**Relational table vs. JSON documents.** `ml/benchmark.py` stores the same ratings two ways
and times typical operations. The document copy (one JSONB document per user,
`{"book_id": rating}`) is built in a temporary table; the real tables are only read.
Measured on a MacBook Pro with a local PostgreSQL 16.16 (299,346 ratings, 18,360 users,
median of 3 to 20 runs):

| Operation | Relational | JSONB documents |
|---|---|---|
| Load all ratings for training | 139 ms | 173 ms |
| All ratings of one user | 0.10 ms | 0.06 ms |
| Average rating of one book | 0.04 ms | 1.79 ms (0.28 ms with a GIN index) |
| Size on disk (table and indexes) | 37.4 MB | 6.7 MB |

Reading: documents are slightly faster for "everything about one user" and much smaller,
but any book-level question has to look inside every document (about 45 times slower
without an index, about 7 times slower with a GIN index). The site needs both user and book
queries, joins with `books` and `reviews`, and constraints (foreign keys, unique ratings,
1-5 check), so the relational design was kept. Loading all ratings for training was about
20% faster from the relational table. Write and update costs were not measured.
Run it yourself: `python ml/benchmark.py`.

## Docker (optional)

### Run the whole project

One command starts the database, the API, the website and Adminer (a web page to browse the tables).
Docker Desktop must be running. Two files must exist first:

- `server/.env` (copy `server/.env.example`; it holds `JWT_SECRET`)
- `.env` in the project root (copy `.env.example`; set `POSTGRES_PASSWORD`, letters and digits only)

The database address inside Docker is set by `docker-compose.yml`.

```bash
docker compose up -d --build   # build the images and start 4 containers
docker compose ps              # all four should be "Up"
```

| Container | What it is | Address |
|---|---|---|
| `bookrec-client` | React website | http://localhost:5173 |
| `bookrec-api` | Express API | http://localhost:4000/api/health |
| `bookrec-adminer` | Table browser | http://localhost:8080 |
| `bookrec-db` | PostgreSQL 16 | localhost:5433 |

Adminer login: System `PostgreSQL`, Server `db`, Username `bookrec`, Password: the value of
`POSTGRES_PASSWORD` in `.env`, Database `bookrec`.

On a new (empty) Docker database, load the data and train the model once (see *Database only*
below for the commands). Stop everything with `docker compose down` (data is kept) or
`docker compose down -v` (data is deleted).

### Database only

Instead of installing PostgreSQL locally, the database can run in a Docker container
(tested with Docker 28.3.2). The schema is loaded automatically the first time the
container starts. The container uses port 5433 on the host, so it does not clash with
a local PostgreSQL on port 5432. Create the root `.env` file first (see above).

```bash
docker compose up -d db     # start only PostgreSQL 16 (container: bookrec-db)
docker compose ps           # check that the container is running
docker exec -it bookrec-db psql -U bookrec -d bookrec -c "\dt"   # list the tables
```

Load the data and train the model against the Docker database (step 3 above, with a different `DATABASE_URL`):

```bash
source .env                # loads POSTGRES_PASSWORD from the root .env file
export DATABASE_URL="postgresql://bookrec:$POSTGRES_PASSWORD@localhost:5433/bookrec"
source ml/venv/bin/activate
python ml/seed.py
python ml/train.py
```

To let the API use this database, set the same `DATABASE_URL` in `server/.env`.
The password is kept in the root `.env` file, which is not committed.

```bash
docker compose down         # stop the container (the data is kept)
docker compose down -v      # stop and DELETE the data
```

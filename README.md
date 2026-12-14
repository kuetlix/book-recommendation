# Book Recommendation: A Full-Stack Platform Based on User Ratings

Web Programming 2026 final project and Database & Machine Learning Integration project.
**Author:** Kübra Etli (student no. 230408003)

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

- **Algorithm:** item-based collaborative filtering with cosine similarity; the top 50 similar books of every book are stored in `recommendations`.
- **Split:** 80% train / 20% test (239,516 / 59,827 ratings). A rating of 4 or higher means "liked".
- **Metrics (Precision@10 / Recall@10):** 0.0931 / 0.2563 (8,550 evaluated users). Each run is saved in `model_runs` and shown on the *Model Performance* page.
- **Dataset:** Kaggle *Goodbooks-10k*. The file has 981,756 ratings for 10,000 books; the project uses the 3,000 most-rated books, which gives 299,343 ratings from 18,357 users.

## Requirements

| Software | Version used |
|---|---|
| Node.js | 26.10 |
| PostgreSQL | 16.16 |
| Python | 3.9 |
| Express | 5 |
| React / Vite | 19 / 8 |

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
cd client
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

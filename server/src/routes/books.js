import { Router } from "express";
import pool from "../db.js";

const router = Router();

// proposal sort options -> SQL ORDER BY
const SORT_OPTIONS = {
  highest_rated: "average_rating DESC, ratings_count DESC",
  most_rated: "ratings_count DESC",
  most_reviewed: "reviews_count DESC",
  newest: "original_publication_year DESC NULLS LAST",
};

// Open Library cover URL. default=false -> 404 if no cover (React shows placeholder)
function coverUrl(isbn) {
  return isbn
    ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
    : null;
}

// "" or missing -> null, valid number -> number, invalid -> NaN
function optionalNumber(value) {
  if (value === undefined || value === "") return null;
  return Number(value);
}

// GET /api/books?search=&author=&tag=&yearFrom=&yearTo=&language=&minRating=&sort=&page=&limit=
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;
    const orderBy = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.most_rated;

    const { search, author, tag, language } = req.query;
    const yearFrom = optionalNumber(req.query.yearFrom);
    const yearTo = optionalNumber(req.query.yearTo);
    const minRating = optionalNumber(req.query.minRating);

    if ([yearFrom, yearTo, minRating].some(Number.isNaN)) {
      return res
        .status(400)
        .json({ error: "yearFrom, yearTo and minRating must be numbers" });
    }

    // Build the WHERE part step by step
    const conditions = [];
    const params = [];
    const add = (condition, value) => {
      params.push(value);
      conditions.push(condition.replaceAll("?", `$${params.length}`));
    };

    if (search) add("(title ILIKE ? OR authors ILIKE ?)", `%${search}%`);
    if (author) add("authors ILIKE ?", `%${author}%`);
    if (tag) add("tags @> ARRAY[?]::text[]", tag);
    if (language) add("language = ?", language);
    if (yearFrom !== null) add("original_publication_year >= ?", yearFrom);
    if (yearTo !== null) add("original_publication_year <= ?", yearTo);
    if (minRating !== null) add("average_rating >= ?", minRating);

    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";

    const countResult = await pool.query(`SELECT COUNT(*) FROM books ${where}`, params);
    const total = Number(countResult.rows[0].count);

    const booksResult = await pool.query(
      `SELECT id, title, authors, original_publication_year, isbn, language, tags,
              average_rating::float AS average_rating, ratings_count, reviews_count
       FROM books ${where}
       ORDER BY ${orderBy}, id
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    res.json({
      books: booksResult.rows.map((b) => ({ ...b, coverUrl: coverUrl(b.isbn) })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
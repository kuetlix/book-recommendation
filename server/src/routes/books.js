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

// GET /api/books?search=harry&sort=newest&page=1&limit=20
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;
    const search = req.query.search || "";
    const orderBy = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.most_rated;

    const where = "WHERE title ILIKE $1 OR authors ILIKE $1";
    const params = [`%${search}%`];

    const countResult = await pool.query(`SELECT COUNT(*) FROM books ${where}`, params);
    const total = Number(countResult.rows[0].count);

    const booksResult = await pool.query(
      `SELECT id, title, authors, original_publication_year, isbn,
              average_rating, ratings_count, reviews_count
       FROM books ${where}
       ORDER BY ${orderBy}, id
       LIMIT $2 OFFSET $3`,
      [...params, limit, offset]
    );

    res.json({
      books: booksResult.rows,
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
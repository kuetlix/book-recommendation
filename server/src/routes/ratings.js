import { Router } from "express";
import pool from "../db.js";
import requireAuth from "../middleware/auth.js";
import { refreshRecommendations } from "../services/recommender.js";

const router = Router();

// Every route in this file needs a logged-in user
router.use(requireAuth);

function isValidRating(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

// Recalculate average_rating and ratings_count of one book
async function updateBookStats(bookId) {
  await pool.query(
    `UPDATE books
     SET average_rating = COALESCE((SELECT ROUND(AVG(rating), 2) FROM ratings WHERE book_id = $1), 0),
         ratings_count  = (SELECT COUNT(*) FROM ratings WHERE book_id = $1)
     WHERE id = $1`,
    [bookId]
  );
}

// GET /api/ratings  -> my ratings
router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT r.id, r.book_id AS "bookId", r.rating, r.created_at,
              b.title, b.authors
       FROM ratings r
       JOIN books b ON b.id = r.book_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json({ ratings: result.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/ratings  body: { bookId, rating }
router.post("/", async (req, res, next) => {
  try {
    const { bookId, rating } = req.body || {};

    if (!Number.isInteger(bookId) || !isValidRating(rating)) {
      return res.status(400).json({ error: "bookId and a rating between 1 and 5 are required" });
    }

    const result = await pool.query(
      `INSERT INTO ratings (user_id, book_id, rating)
       VALUES ($1, $2, $3)
       RETURNING id, book_id AS "bookId", rating`,
      [req.user.id, bookId, rating]
    );

    await updateBookStats(bookId);
        await updateBookStats(bookId);
    await refreshRecommendations(req.user.id).catch(console.error);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "You already rated this book, use PUT to change it" });
    }
    if (err.code === "23503") {
      return res.status(404).json({ error: "Book not found" });
    }
    next(err);
  }
});

// PUT /api/ratings/:id  body: { rating }
router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rating } = req.body || {};

    if (!Number.isInteger(id) || !isValidRating(rating)) {
      return res.status(400).json({ error: "A valid id and a rating between 1 and 5 are required" });
    }

    const result = await pool.query(
      `UPDATE ratings SET rating = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, book_id AS "bookId", rating`,
      [rating, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Rating not found" });
    }

    await updateBookStats(result.rows[0].bookId);
        await updateBookStats(result.rows[0].bookId);
    await refreshRecommendations(req.user.id).catch(console.error);
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/ratings/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Rating id must be a number" });
    }

    const result = await pool.query(
      "DELETE FROM ratings WHERE id = $1 AND user_id = $2 RETURNING book_id",
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Rating not found" });
    }

    await updateBookStats(result.rows[0].book_id);
        await updateBookStats(result.rows[0].book_id);
    await refreshRecommendations(req.user.id).catch(console.error);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
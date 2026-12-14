import { Router } from "express";
import pool from "../db.js";
import requireAuth from "../middleware/auth.js";

const router = Router();

// Change reviews_count of one book by +1 or -1 (keeps the numbers loaded from the dataset)
async function changeReviewCount(bookId, change) {
  await pool.query(
    "UPDATE books SET reviews_count = GREATEST(reviews_count + $2, 0) WHERE id = $1",
    [bookId, change]
  );
}

// GET /api/books/:id/reviews  -> reviews of one book (public)
router.get("/books/:id/reviews", async (req, res, next) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId)) {
      return res.status(400).json({ error: "Book id must be a number" });
    }

    const result = await pool.query(
      `SELECT rv.id, rv.text, rv.created_at, rv.updated_at,
              rv.user_id AS "userId", u.name AS "userName"
       FROM reviews rv
       JOIN users u ON u.id = rv.user_id
       WHERE rv.book_id = $1
       ORDER BY rv.created_at DESC`,
      [bookId]
    );

    res.json({ reviews: result.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/books/:id/reviews  body: { text }
router.post("/books/:id/reviews", requireAuth, async (req, res, next) => {
  try {
    const bookId = Number(req.params.id);
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

    if (!Number.isInteger(bookId)) {
      return res.status(400).json({ error: "Book id must be a number" });
    }
    if (text.length === 0) {
      return res.status(400).json({ error: "Review text cannot be empty" });
    }
    if (text.length > 2000) {
      return res.status(400).json({ error: "Review text must be at most 2000 characters" });
    }

    const result = await pool.query(
      `INSERT INTO reviews (user_id, book_id, text)
       VALUES ($1, $2, $3)
       RETURNING id, text, created_at, updated_at, user_id AS "userId"`,
      [req.user.id, bookId, text]
    );

    await changeReviewCount(bookId, 1);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    // 23503 = foreign key violation (book does not exist)
    if (err.code === "23503") {
      return res.status(404).json({ error: "Book not found" });
    }
    next(err);
  }
});

// PUT /api/reviews/:id  body: { text }
router.put("/reviews/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Review id must be a number" });
    }
    if (text.length === 0) {
      return res.status(400).json({ error: "Review text cannot be empty" });
    }
    if (text.length > 2000) {
      return res.status(400).json({ error: "Review text must be at most 2000 characters" });
    }

    const result = await pool.query(
      `UPDATE reviews SET text = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, text, created_at, updated_at,
                 book_id AS "bookId", user_id AS "userId"`,
      [text, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Review not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/reviews/:id
router.delete("/reviews/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Review id must be a number" });
    }

    const result = await pool.query(
      "DELETE FROM reviews WHERE id = $1 AND user_id = $2 RETURNING book_id",
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Review not found" });
    }

    await changeReviewCount(result.rows[0].book_id, -1);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
import { Router } from "express";
import pool from "../db.js";
import requireAuth from "../middleware/auth.js";

const router = Router();

// GET /api/users/me  -> profile with my ratings and my reviews
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userResult = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [req.user.id]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const ratingsResult = await pool.query(
      `SELECT r.id, r.book_id AS "bookId", r.rating, r.created_at,
              b.title, b.authors
       FROM ratings r
       JOIN books b ON b.id = r.book_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    const reviewsResult = await pool.query(
      `SELECT rv.id, rv.text, rv.created_at, rv.updated_at,
              rv.book_id AS "bookId", b.title
       FROM reviews rv
       JOIN books b ON b.id = rv.book_id
       WHERE rv.user_id = $1
       ORDER BY rv.created_at DESC`,
      [req.user.id]
    );

    res.json({
      user,
      ratings: ratingsResult.rows,
      reviews: reviewsResult.rows,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
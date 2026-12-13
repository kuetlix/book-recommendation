import { Router } from "express";
import pool from "../db.js";
import requireAuth from "../middleware/auth.js";
import { refreshRecommendations } from "../services/recommender.js";

const router = Router();

function coverUrl(isbn) {
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false` : null;
}

// GET /api/recommendations/me  -> my recommended books
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    // Use the saved list; if there is none yet, build it now
    const saved = await pool.query(
      "SELECT items FROM recommendations WHERE user_id = $1",
      [req.user.id]
    );
    const items = saved.rows[0] ? saved.rows[0].items : await refreshRecommendations(req.user.id);

    const booksResult = await pool.query(
      `SELECT id, title, authors, isbn, average_rating::float AS average_rating
       FROM books WHERE id = ANY($1::int[])`,
      [items.map((item) => item.bookId)]
    );
    const byId = new Map(booksResult.rows.map((b) => [b.id, b]));

    const recommendations = items
      .filter((item) => byId.has(item.bookId))
      .map((item) => {
        const book = byId.get(item.bookId);
        return { ...book, coverUrl: coverUrl(book.isbn), match: item.match };
      });

    // Starter list items have no match score
    const type = items.length > 0 && items[0].match === null ? "starter" : "personal";
    res.json({ type, recommendations });
  } catch (err) {
    next(err);
  }
});

export default router;
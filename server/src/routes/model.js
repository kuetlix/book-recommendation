import { Router } from "express";
import pool from "../db.js";

const router = Router();

// GET /api/model/metrics  -> latest training runs (public)
router.get("/metrics", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, algorithm, k,
              precision_at_k::float AS "precisionAtK",
              recall_at_k::float AS "recallAtK",
              train_ratings_count AS "trainRatingsCount",
              training_time_ms AS "trainingTimeMs",
              trained_at AS "trainedAt"
       FROM model_runs
       ORDER BY trained_at DESC, id DESC
       LIMIT 10`
    );
    res.json({ latest: result.rows[0] || null, history: result.rows });
  } catch (err) {
    next(err);
  }
});

export default router;
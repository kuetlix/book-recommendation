import "dotenv/config";
import express from "express";
import cors from "cors";
import pool from "./db.js";
import booksRouter from "./routes/books.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRouter from "./routes/auth.js";
import ratingsRouter from "./routes/ratings.js";
import reviewsRouter from "./routes/reviews.js";
import usersRouter from "./routes/users.js";
import recommendationsRouter from "./routes/recommendations.js";
import modelRouter from "./routes/model.js";

const app = express();

// In production only the front-end address (CORS_ORIGIN) may call the API
const corsOrigin = process.env.CORS_ORIGIN;
app.use(cors(corsOrigin ? { origin: corsOrigin.split(",") } : undefined));

app.use(express.json());

app.get("/api/health", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT COUNT(*) AS books FROM books");
    res.json({ status: "ok", books: Number(rows[0].books) });
  }
  catch (err) {
    next(err);
  }
});

app.use("/api/books", booksRouter);
app.use("/api/auth", authRouter);
app.use("/api/ratings", ratingsRouter);
app.use("/api", reviewsRouter);
app.use("/api/users", usersRouter);
app.use("/api/recommendations", recommendationsRouter);
app.use("/api/model", modelRouter);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
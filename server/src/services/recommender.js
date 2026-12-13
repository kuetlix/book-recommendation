import pool from "../db.js";

const LIKE_THRESHOLD = 4; // same rule as ml/train.py: a rating >= 4 means "liked"
const LIST_SIZE = 20;

// Most popular books the user has not rated yet (used when we know nothing about the user)
async function getStarterList(ratedIds) {
  const result = await pool.query(
    `SELECT id FROM books
     WHERE NOT (id = ANY($1::int[]))
     ORDER BY ratings_count DESC, average_rating DESC
     LIMIT $2`,
    [ratedIds, LIST_SIZE]
  );
  return result.rows.map((row) => ({ bookId: row.id, match: null }));
}

// Build the recommendation list of one user (does not save anything)
export async function buildRecommendations(userId) {
  const ratingsResult = await pool.query(
    "SELECT book_id, rating FROM ratings WHERE user_id = $1",
    [userId]
  );
  const ratings = ratingsResult.rows;
  const ratedIds = ratings.map((r) => r.book_id);
  const liked = ratings.filter((r) => r.rating >= LIKE_THRESHOLD);

  // New user (or nothing liked yet): show the most popular books
  if (liked.length === 0) {
    return getStarterList(ratedIds);
  }

  // Similar-book lists of the books the user liked
  const similarResult = await pool.query(
    "SELECT id, similar_books FROM books WHERE id = ANY($1::int[])",
    [liked.map((r) => r.book_id)]
  );
  const similarById = new Map(similarResult.rows.map((row) => [row.id, row.similar_books]));

  // Score = similarity x the rating the user gave, summed over liked books
  const rated = new Set(ratedIds);
  const scores = new Map();
  for (const { book_id, rating } of liked) {
    for (const s of similarById.get(book_id) || []) {
      if (rated.has(s.book_id)) continue; // remove books already rated
      scores.set(s.book_id, (scores.get(s.book_id) || 0) + s.score * rating);
    }
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, LIST_SIZE);
  if (ranked.length === 0) {
    return getStarterList(ratedIds);
  }

  // Match score: 100 = best match in this user's list
  const best = ranked[0][1];
  return ranked.map(([bookId, score]) => ({
    bookId,
    match: Math.round((score / best) * 100),
  }));
}

// Replace the saved recommendations of one user
export async function saveRecommendations(userId, items) {
  const run = await pool.query("SELECT id FROM model_runs ORDER BY trained_at DESC, id DESC LIMIT 1");
  const modelRunId = run.rows[0]?.id ?? null;

  await pool.query("DELETE FROM recommendations WHERE user_id = $1", [userId]);
  await pool.query(
    "INSERT INTO recommendations (user_id, items, model_run_id) VALUES ($1, $2, $3)",
    [userId, JSON.stringify(items), modelRunId]
  );
}

// Build + save. Called again every time the user adds, changes or deletes a rating
export async function refreshRecommendations(userId) {
  const items = await buildRecommendations(userId);
  await saveRecommendations(userId, items);
  return items;
}
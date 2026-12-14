import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ReviewForm from "./ReviewForm";

function ReviewList({ bookId }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    async function loadReviews() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/books/${bookId}/reviews`);
        setReviews(res.data.reviews);
      } catch (err) {
        setError("Could not load reviews.");
      } finally {
        setLoading(false);
      }
    }
    loadReviews();
  }, [bookId, refresh]);

  const reload = () => setRefresh((n) => n + 1);

  const handleCreate = async (text) => {
    await api.post(`/books/${bookId}/reviews`, { text });
    reload();
  };

  const handleUpdate = async (reviewId, text) => {
    await api.put(`/reviews/${reviewId}`, { text });
    setEditingId(null);
    reload();
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      reload();
    } catch (err) {
      setError("Could not delete the review.");
    }
  };

  return (
    <section className="reviews">
      <h2>Reviews ({reviews.length})</h2>

      {user ? (
        <ReviewForm submitLabel="Post review" onSubmit={handleCreate} />
      ) : (
        <p>
          <Link to="/login">Login</Link> to write a review.
        </p>
      )}

      {error && <p className="error-text">{error}</p>}
      {loading && <p>Loading reviews...</p>}
      {!loading && reviews.length === 0 && <p>No reviews yet. Be the first!</p>}

      <ul className="review-list">
        {reviews.map((r) => (
          <li key={r.id} className="review-item">
            <div className="review-header">
              <strong>{r.userName}</strong>
              <span className="review-date">
                {new Date(r.created_at).toLocaleDateString()}
                {r.updated_at !== r.created_at && " (edited)"}
              </span>
            </div>

            {editingId === r.id ? (
              <ReviewForm
                initialText={r.text}
                submitLabel="Save"
                onSubmit={(text) => handleUpdate(r.id, text)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <p className="review-text">{r.text}</p>
            )}

            {user && user.id === r.userId && editingId !== r.id && (
              <div className="review-actions">
                <button className="link-button" onClick={() => setEditingId(r.id)}>
                  Edit
                </button>
                <button className="link-button" onClick={() => handleDelete(r.id)}>
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ReviewList;
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ReviewForm from "../components/ReviewForm";

function ProfilePage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load your profile"));
  }, [refresh]);

  const reload = () => setRefresh((n) => n + 1);

  async function handleDeleteRating(ratingId) {
    if (!window.confirm("Delete this rating?")) return;
    setActionError("");
    try {
      await api.delete(`/ratings/${ratingId}`);
      reload();
    } catch (err) {
      setActionError("Could not delete the rating");
    }
  }

  async function handleUpdateReview(reviewId, text) {
    await api.put(`/reviews/${reviewId}`, { text });
    setEditingId(null);
    reload();
  }

  async function handleDeleteReview(reviewId) {
    if (!window.confirm("Delete this review?")) return;
    setActionError("");
    try {
      await api.delete(`/reviews/${reviewId}`);
      reload();
    } catch (err) {
      setActionError("Could not delete the review");
    }
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (!profile) {
    return <p>Loading profile...</p>;
  }

  const { user, ratings, reviews } = profile;

  return (
    <div className="profile">
      <div className="profile-header">
        <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <p className="review-date">
            Member since {new Date(user.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      {actionError && <p className="form-error">{actionError}</p>}

      <div className="profile-columns">
        <section>
          <h3>My ratings ({ratings.length})</h3>
          {ratings.length === 0 && <p>You have not rated any book yet.</p>}
          <ul className="profile-list">
            {ratings.map((r) => (
              <li key={r.id}>
                <Link to={`/books/${r.bookId}`}>{r.title}</Link>
                <span className="profile-stars">{"★".repeat(r.rating)}</span>
                <button className="link-button" onClick={() => handleDeleteRating(r.id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>My reviews ({reviews.length})</h3>
          {reviews.length === 0 && <p>You have not written any review yet.</p>}
          <ul className="profile-list">
            {reviews.map((rv) => (
              <li key={rv.id}>
                <Link to={`/books/${rv.bookId}`}>{rv.title}</Link>

                {editingId === rv.id ? (
                  <ReviewForm
                    initialText={rv.text}
                    submitLabel="Save"
                    onSubmit={(text) => handleUpdateReview(rv.id, text)}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <>
                    <p className="review-text">{rv.text}</p>
                    <div className="review-actions">
                      <button className="link-button" onClick={() => setEditingId(rv.id)}>
                        Edit
                      </button>
                      <button className="link-button" onClick={() => handleDeleteReview(rv.id)}>
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <button className="logout-button" onClick={handleLogout}>
        Log out
      </button>
    </div>
  );
}

export default ProfilePage;
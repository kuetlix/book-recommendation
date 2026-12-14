import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load your profile"));
  }, []);

  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (!profile) {
    return <p>Loading profile...</p>;
  }

  const { user, ratings, reviews } = profile;

  return (
    <div className="profile">
      <h2>Profile</h2>
      <p>
        <strong>{user.name}</strong> · {user.email}
      </p>
      <p>
        Member since {new Date(user.created_at).toLocaleDateString()} ·{" "}
        {ratings.length} ratings · {reviews.length} reviews
      </p>

      <h3>My ratings</h3>
      {ratings.length === 0 && <p>You have not rated any book yet.</p>}
      <ul className="profile-list">
        {ratings.map((r) => (
          <li key={r.id}>
            <Link to={`/books/${r.bookId}`}>{r.title}</Link>
            <span className="profile-stars">{"★".repeat(r.rating)}</span>
          </li>
        ))}
      </ul>

      <h3>My reviews</h3>
      {reviews.length === 0 && <p>You have not written any review yet.</p>}
      <ul className="profile-list">
        {reviews.map((rv) => (
          <li key={rv.id}>
            <Link to={`/books/${rv.bookId}`}>{rv.title}</Link>
            <p className="review-text">{rv.text}</p>
            <span className="review-date">
              {new Date(rv.created_at).toLocaleDateString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProfilePage;
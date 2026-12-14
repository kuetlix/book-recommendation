import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import BookList from "../components/BookList";
import RatingInput from "../components/RatingInput";
import ReviewList from "../components/ReviewList";

function BookDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [book, setBook] = useState(null);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [myRatings, setMyRatings] = useState([]);
  const [saving, setSaving] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [refresh, setRefresh] = useState(0); // add 1 to reload the data

  // Load the book (again when the id changes or after a rating change)
  useEffect(() => {
    api
      .get(`/books/${id}`)
      .then((res) => {
        setBook(res.data);
        setError("");
      })
      .catch((err) =>
        setError(err.response?.status === 404 ? "Book not found" : "Could not load the book")
      );
  }, [id, refresh]);

  // Load my ratings to find out if I already rated this book
  useEffect(() => {
    if (!user) return;
    api
      .get("/ratings")
      .then((res) => setMyRatings(res.data.ratings))
      .catch(() => {});
  }, [user, refresh]);

  const myRating = user ? myRatings.find((r) => r.bookId === Number(id)) : undefined;

  async function handleRate(stars) {
    setSaving(true);
    setRatingError("");
    try {
      if (myRating) {
        await api.put(`/ratings/${myRating.id}`, { rating: stars });
      } else {
        await api.post("/ratings", { bookId: Number(id), rating: stars });
      }
      setRefresh((n) => n + 1);
    } catch (err) {
      setRatingError(err.response?.data?.error || "Could not save your rating");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setSaving(true);
    setRatingError("");
    try {
      await api.delete(`/ratings/${myRating.id}`);
      setRefresh((n) => n + 1);
    } catch (err) {
      setRatingError(err.response?.data?.error || "Could not remove your rating");
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (!book || String(book.id) !== id) {
    return <p>Loading book...</p>;
  }

  const showImage = book.coverUrl && !imageFailed;

  return (
    <div>
      <Link to="/" className="back-link">
        ← Back to books
      </Link>

      <div className="book-detail">
        {showImage ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="book-cover-placeholder">No cover</div>
        )}

        <div className="book-info">
          <h2>{book.title}</h2>
          <p className="book-authors">{book.authors}</p>
          <p className="book-rating">
            ★ {Number(book.average_rating).toFixed(2)} · {book.ratings_count} ratings ·{" "}
            {book.reviews_count} reviews
          </p>
          <p>
            Published: {book.original_publication_year ?? "unknown"} · Language:{" "}
            {book.language ?? "unknown"}
          </p>

          <div className="tag-list">
            {(book.tags || []).map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>

          <h3>Your rating</h3>
          {user ? (
            <>
              <RatingInput
                value={myRating ? myRating.rating : 0}
                onRate={handleRate}
                onRemove={handleRemove}
                disabled={saving}
              />
              {ratingError && <p className="form-error">{ratingError}</p>}
            </>
          ) : (
            <p>
              <Link to="/login">Login</Link> to rate this book.
            </p>
          )}
        </div>
      </div>

      <ReviewList bookId={Number(id)} />

      {book.similarBooks.length > 0 && (
        <section>
          <h3>Similar books</h3>
          <BookList books={book.similarBooks} />
        </section>
      )}
    </div>
  );
}

export default BookDetailPage;
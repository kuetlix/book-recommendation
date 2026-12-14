import { useState } from "react";
import { Link } from "react-router-dom";

function RecommendationCard({ book, showMatch }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = book.coverUrl && !imageFailed;
  const match = book.match === null ? null : Math.round(book.match);

  return (
    <Link to={`/books/${book.id}`} className="rec-card">
      {showImage ? (
        <img src={book.coverUrl} alt={book.title} onError={() => setImageFailed(true)} />
      ) : (
        <div className="book-cover-placeholder">No cover</div>
      )}
      <h3>{book.title}</h3>
      <p className="book-authors">{book.authors}</p>
      <p className="book-rating">★ {Number(book.average_rating).toFixed(2)}</p>

      {showMatch && match !== null && (
        <div className="match">
          <span className="match-label">Match {match}%</span>
          <div className="match-bar">
            <div className="match-fill" style={{ width: `${match}%` }} />
          </div>
        </div>
      )}
    </Link>
  );
}

function RecommendationList({ books, type }) {
  if (books.length === 0) {
    return <p>No recommendations yet.</p>;
  }

  return (
    <div className="rec-grid">
      {books.map((book) => (
        <RecommendationCard key={book.id} book={book} showMatch={type === "personal"} />
      ))}
    </div>
  );
}

export default RecommendationList;
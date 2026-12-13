import { useState } from "react";
import { Link } from "react-router-dom";

function BookCard({ book }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = book.coverUrl && !imageFailed;

  return (
    <Link to={`/books/${book.id}`} className="book-card">
      {showImage ? (
        <img
          src={book.coverUrl}
          alt={book.title}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="book-cover-placeholder">No cover</div>
      )}

      <h3>{book.title}</h3>
      <p className="book-authors">{book.authors}</p>
      <p className="book-rating">
        ★ {Number(book.average_rating).toFixed(2)}
        {book.ratings_count != null && ` (${book.ratings_count})`}
      </p>
    </Link>
  );
}

export default BookCard;
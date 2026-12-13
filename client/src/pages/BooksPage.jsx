import { useEffect, useState } from "react";
import api from "../api/axios";
import BookList from "../components/BookList";

function BooksPage() {
  const [books, setBooks] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Runs on first open and every time "page" changes
  useEffect(() => {
    api
      .get("/books", { params: { page } })
      .then((res) => {
        setBooks(res.data.books);
        setTotalPages(res.data.totalPages);
        setError("");
      })
      .catch(() => setError("Could not load books"))
      .finally(() => setLoading(false));
  }, [page]);

  function goToPage(newPage) {
    setLoading(true);
    setPage(newPage);
    window.scrollTo(0, 0);
  }

  return (
    <div>
      <h2>Books</h2>

      {error && <p className="form-error">{error}</p>}

      {loading ? <p>Loading books...</p> : <BookList books={books} />}

      <div className="pagination">
        <button onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading}>
          Previous
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button
          onClick={() => goToPage(page + 1)}
          disabled={page >= totalPages || loading}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default BooksPage;
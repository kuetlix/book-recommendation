import { useEffect, useState } from "react";
import api from "../api/axios";
import BookList from "../components/BookList";
import FilterBar from "../components/FilterBar";
import { EMPTY_FILTERS } from "../constants";

function BooksPage() {
  const [books, setBooks] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Runs on first open and every time "page" or "filters" change
  useEffect(() => {
    // Send only the filters that are filled in
    const params = { page };
    for (const [key, value] of Object.entries(filters)) {
      if (value !== "") {
        params[key] = value;
      }
    }

    api
      .get("/books", { params })
      .then((res) => {
        setBooks(res.data.books);
        setTotalPages(res.data.totalPages);
        setTotal(res.data.total);
        setError("");
      })
      .catch((err) => setError(err.response?.data?.error || "Could not load books"))
      .finally(() => setLoading(false));
  }, [page, filters]);

  function goToPage(newPage) {
    setLoading(true);
    setPage(newPage);
    window.scrollTo(0, 0);
  }

  function applyFilters(newFilters) {
    setLoading(true);
    setPage(1);
    setFilters(newFilters);
  }

  return (
    <div>
      <h2>Books</h2>

      <FilterBar filters={filters} onApply={applyFilters} />

      {error && <p className="form-error">{error}</p>}

      {!loading && !error && <p className="result-count">{total} books found</p>}

      {loading ? <p>Loading books...</p> : <BookList books={books} />}

      <div className="pagination">
        <button onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading}>
          Previous
        </button>
        <span>
          Page {page} of {Math.max(totalPages, 1)}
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
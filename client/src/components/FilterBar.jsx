import { useState } from "react";
import { GENRES, LANGUAGES, SORT_OPTIONS, EMPTY_FILTERS } from "../constants";

function FilterBar({ filters, onApply }) {
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState("");

  // One function for all inputs: the input's "name" tells which filter changed
  function handleChange(event) {
    setDraft({ ...draft, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (draft.yearFrom && draft.yearTo && Number(draft.yearFrom) > Number(draft.yearTo)) {
      setError("Start year cannot be later than end year");
      return;
    }

    setError("");
    onApply({
      ...draft,
      search: draft.search.trim(),
      author: draft.author.trim(),
    });
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
    setError("");
    onApply(EMPTY_FILTERS);
  }

  return (
    <form className="filter-bar" onSubmit={handleSubmit}>
      <input
        type="text"
        name="search"
        placeholder="Search by title or author"
        value={draft.search}
        onChange={handleChange}
      />

      <input
        type="text"
        name="author"
        placeholder="Author"
        value={draft.author}
        onChange={handleChange}
      />

      <select name="tag" value={draft.tag} onChange={handleChange}>
        <option value="">All genres</option>
        {GENRES.map((genre) => (
          <option key={genre} value={genre}>
            {genre}
          </option>
        ))}
      </select>

      <input
        type="number"
        name="yearFrom"
        placeholder="Year from"
        value={draft.yearFrom}
        onChange={handleChange}
      />

      <input
        type="number"
        name="yearTo"
        placeholder="Year to"
        value={draft.yearTo}
        onChange={handleChange}
      />

      <select name="language" value={draft.language} onChange={handleChange}>
        <option value="">All languages</option>
        {LANGUAGES.map((lang) => (
          <option key={lang.value} value={lang.value}>
            {lang.label}
          </option>
        ))}
      </select>

      <select name="minRating" value={draft.minRating} onChange={handleChange}>
        <option value="">Any rating</option>
        <option value="3">3+ stars</option>
        <option value="3.5">3.5+ stars</option>
        <option value="4">4+ stars</option>
        <option value="4.5">4.5+ stars</option>
      </select>

      <select name="sort" value={draft.sort} onChange={handleChange}>
        <option value="">Sort by</option>
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <div className="filter-actions">
        <button type="submit">Apply</button>
        <button type="button" className="secondary" onClick={handleReset}>
          Reset
        </button>
      </div>

      {error && <p className="form-error filter-error">{error}</p>}
    </form>
  );
}

export default FilterBar;
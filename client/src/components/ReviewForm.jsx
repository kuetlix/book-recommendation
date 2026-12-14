import { useState } from "react";

const MAX_LENGTH = 2000;

function ReviewForm({ initialText = "", submitLabel = "Post review", onSubmit, onCancel }) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();

    if (!trimmed) {
      setError("Review cannot be empty.");
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError(`Review cannot be longer than ${MAX_LENGTH} characters.`);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit(trimmed);
      if (!initialText) setText("");
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Could not save the review."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write your review..."
        rows={4}
        disabled={saving}
      />
      <div className="review-form-footer">
        <span className="char-count">
          {text.length} / {MAX_LENGTH}
        </span>
        <div>
          {onCancel && (
            <button type="button" className="link-button" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          )}
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : submitLabel}
          </button>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}

export default ReviewForm;
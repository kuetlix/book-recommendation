import { useState } from "react";

function RatingInput({ value, onRate, onRemove, disabled }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0;

  return (
    <div className="rating-input">
      <div className="stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={star <= shown ? "star filled" : "star"}
            disabled={disabled}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onRate(star)}
            aria-label={`Rate ${star} out of 5`}
          >
            ★
          </button>
        ))}
      </div>

      {value > 0 && (
        <button
          type="button"
          className="link-button"
          onClick={onRemove}
          disabled={disabled}
        >
          Remove my rating
        </button>
      )}
    </div>
  );
}

export default RatingInput;
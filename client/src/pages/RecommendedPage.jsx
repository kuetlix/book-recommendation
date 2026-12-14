import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import RecommendationList from "../components/RecommendationList";

function RecommendedPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/recommendations/me")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load recommendations"));
  }, []);

  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (!data) {
    return <p>Loading recommendations...</p>;
  }

  return (
    <div>
      <h2>Recommended for You</h2>

      {data.type === "starter" ? (
        <div className="starter-box">
          <strong>New here? No ratings yet.</strong>
          <p>We show the most popular books for now.</p>
          <p>
            <Link to="/">Rate a few books</Link> to get personal recommendations.
          </p>
        </div>
      ) : (
        <p>Based on your ratings, you may like these books.</p>
      )}

      <RecommendationList books={data.recommendations} type={data.type} />
    </div>
  );
}

export default RecommendedPage;
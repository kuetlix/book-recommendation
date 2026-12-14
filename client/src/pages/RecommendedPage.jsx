import { useEffect, useState } from "react";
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
        <p>
          These are the most popular books. Rate some books and your personal
          recommendations will appear here.
        </p>
      ) : (
        <p>Based on your ratings, you may like these books.</p>
      )}
      <RecommendationList books={data.recommendations} type={data.type} />
    </div>
  );
}

export default RecommendedPage;
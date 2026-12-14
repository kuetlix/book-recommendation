import { useEffect, useState } from "react";
import api from "../api/axios";
import MetricsCard from "../components/MetricsCard";

function percent(value) {
  return `${(Number(value) * 100).toFixed(2)}%`;
}

function ModelPerformancePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/model/metrics")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load model metrics"));
  }, []);

  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (!data) {
    return <p>Loading model metrics...</p>;
  }
  if (!data.latest) {
    return <p>The model has not been trained yet.</p>;
  }

  const { latest, history } = data;

  return (
    <div>
      <h2>Model Performance</h2>
      <p>
        Algorithm: {latest.algorithm}. Trained on{" "}
        {new Date(latest.trainedAt).toLocaleString()}.
      </p>

      <div className="metrics-grid">
        <MetricsCard
          title={`Precision@${latest.k}`}
          value={percent(latest.precisionAtK)}
          description={`Of the ${latest.k} books we recommend, this share is books the user really liked.`}
        />
        <MetricsCard
          title={`Recall@${latest.k}`}
          value={percent(latest.recallAtK)}
          description={`Of all the books the user liked, this share appears in our top ${latest.k}.`}
        />
        <MetricsCard
          title="Training ratings"
          value={Number(latest.trainRatingsCount).toLocaleString()}
          description="Ratings used to train the model (the rest were hidden for testing)."
        />
        <MetricsCard
          title="Training time"
          value={`${(Number(latest.trainingTimeMs) / 1000).toFixed(1)} s`}
          description="How long the offline training script took."
        />
      </div>

      <h3>Training history</h3>
      <table className="history-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Precision@{latest.k}</th>
            <th>Recall@{latest.k}</th>
            <th>Training ratings</th>
          </tr>
        </thead>
        <tbody>
          {history.map((run) => (
            <tr key={run.id ?? run.trainedAt}>
              <td>{new Date(run.trainedAt).toLocaleDateString()}</td>
              <td>{percent(run.precisionAtK)}</td>
              <td>{percent(run.recallAtK)}</td>
              <td>{Number(run.trainRatingsCount).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ModelPerformancePage;
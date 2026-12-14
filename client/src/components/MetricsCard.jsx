function MetricsCard({ title, value, description }) {
  return (
    <div className="metrics-card">
      <p className="metrics-title">{title}</p>
      <p className="metrics-value">{value}</p>
      {description && <p className="metrics-description">{description}</p>}
    </div>
  );
}

export default MetricsCard;
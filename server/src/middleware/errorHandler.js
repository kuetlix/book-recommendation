// Unknown address -> 404 JSON
export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

// Any error passed with next(err) ends up here -> 500 JSON
export function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
}
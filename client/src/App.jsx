import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";

function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<h2>Books page (coming soon)</h2>} />
        </Routes>
      </main>
    </>
  );
}

export default App;
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand">
        Book Recommendation
      </NavLink>

      <div className="navbar-links">
        <NavLink to="/" end>Books</NavLink>
        <NavLink to="/model">Model Performance</NavLink>

        {user ? (
          <>
            <NavLink to="/recommended">Recommended for You</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <button onClick={handleLogout}>Logout ({user.name})</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
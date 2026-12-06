// src/components/Navbar.jsx - top menu, changes if you are logged in / admin
import { Link, useNavigate } from "react-router-dom";
import { logoutApi } from "../api";

function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const logout = async () => {
    await logoutApi();
    setUser(null);
    navigate("/login");
  };

  return (
    <header>
      <Link to="/" className="logo">
        book<span>my</span>show
      </Link>
      <nav>
        <Link to="/">Shows</Link>
        {user ? (
          <>
            <Link to="/bookings">My Bookings</Link>
            {user.role === "admin" && <Link to="/admin">Admin</Link>}
            <span className="hello">Hi, {user.name}</span>
            <button className="btn-small" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </nav>
    </header>
  );
}

export default Navbar;

// src/App.jsx - checks if we are logged in, then shows the right page for the URL
import { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { refreshAccessToken } from "./api";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ShowDetails from "./pages/ShowDetails";
import MyBookings from "./pages/MyBookings";
import Admin from "./pages/Admin";

function App() {
  const [user, setUser] = useState(null); // logged in user, null = guest
  const [checking, setChecking] = useState(true); // true until we know if we are logged in

  // on page load: try the refresh token cookie to stay logged in after a reload
  useEffect(() => {
    refreshAccessToken().then((u) => {
      setUser(u);
      setChecking(false);
    });
  }, []);

  if (checking) {
    return <p className="loading">Loading...</p>;
  }

  return (
    <>
      <Navbar user={user} setUser={setUser} />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/shows/:id" element={<ShowDetails user={user} />} />
          <Route path="/bookings" element={<MyBookings user={user} />} />
          <Route path="/admin" element={<Admin user={user} />} />
          <Route path="*" element={<h2>Page not found</h2>} />
        </Routes>
      </main>
    </>
  );
}

export default App;

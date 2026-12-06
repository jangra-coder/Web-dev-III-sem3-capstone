// src/pages/Home.jsx - list of shows, search + category filter, live seat count
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, connectSocket, formatDate } from "../api";
import Message from "../components/Message";

const CATEGORIES = ["Movie", "Concert", "Comedy", "Sports", "Other"];

function Home() {
  const [shows, setShows] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadShows = async () => {
    try {
      const params = new URLSearchParams({ search, category });
      setShows(await api("/api/shows?" + params));
      setMsg(null);
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadShows();

    // live: when anyone books or cancels, change the number on the card
    const socket = connectSocket();
    socket.on("seatsUpdated", (data) => {
      setShows((old) =>
        old.map((s) => (s._id === data.showId ? { ...s, availableSeats: data.availableSeats } : s))
      );
    });
    return () => socket.disconnect(); // close the connection when we leave the page
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    loadShows();
  };

  return (
    <>
      <h1>Shows</h1>

      <form className="filters" onSubmit={onSearch}>
        <input placeholder="Search by title" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button type="submit">Search</button>
      </form>

      <Message msg={msg} />
      {loading && <p>Loading shows... (the server may take a minute to wake up)</p>}
      {!loading && shows.length === 0 && <p>No shows found.</p>}

      <div className="grid">
        {shows.map((show) => {
          const over = new Date(show.showTime) <= new Date();
          return (
            <div className="card" key={show._id}>
              <span className="tag">{show.category}</span>
              <h3>{show.title}</h3>
              <p className="small">{show.venue}</p>
              <p className="small">{formatDate(show.showTime)}</p>
              <p>Rs. {show.price}</p>
              <p>
                Seats left: <span className="seats">{show.availableSeats}</span>
              </p>
              {over ? (
                <button disabled>Show over</button>
              ) : show.availableSeats === 0 ? (
                <button disabled>Sold out</button>
              ) : (
                <Link className="btn" to={"/shows/" + show._id}>
                  Book
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default Home;

// src/pages/Admin.jsx - admin: add / edit / delete shows, see all bookings, live activity
import { useEffect, useState } from "react";
import { api, connectSocket, formatDate } from "../api";
import Message from "../components/Message";

const CATEGORIES = ["Movie", "Concert", "Comedy", "Sports", "Other"];
const EMPTY_FORM = {
  title: "",
  category: "Movie",
  venue: "",
  showTime: "",
  price: "",
  totalSeats: "",
  description: "",
};

// Date -> "YYYY-MM-DDTHH:MM" in local time, the format <input type="datetime-local"> needs
function toInputDate(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function Admin({ user }) {
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null = adding a new show
  const [activity, setActivity] = useState([]);
  const [msg, setMsg] = useState(null);

  const isAdmin = user && user.role === "admin";

  const loadShows = async () => setShows(await api("/api/shows"));
  const loadAllBookings = async () => setBookings(await api("/api/bookings"));

  const addActivity = (text) => {
    const time = new Date().toLocaleTimeString("en-IN");
    setActivity((old) => [`${time} - ${text}`, ...old]);
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadShows();
    loadAllBookings();

    // the server put this socket in the "admins" room because our token has role admin
    const socket = connectSocket();
    socket.on("newBooking", (d) => {
      addActivity(`${d.userName} booked ${d.seats} seat(s) for ${d.showTitle} (Rs. ${d.totalPrice})`);
      loadAllBookings();
    });
    socket.on("bookingCancelled", (d) => {
      addActivity(`A booking of ${d.seats} seat(s) for ${d.showTitle} was cancelled`);
      loadAllBookings();
    });
    socket.on("seatsUpdated", (d) => {
      setShows((old) => old.map((s) => (s._id === d.showId ? { ...s, availableSeats: d.availableSeats } : s)));
    });
    return () => socket.disconnect();
  }, [isAdmin]);

  if (!isAdmin) {
    return <Message msg={{ text: "Only admins can open this page.", error: true }} />;
  }

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const editShow = (s) => {
    setEditingId(s._id);
    setForm({
      title: s.title,
      category: s.category,
      venue: s.venue,
      showTime: toInputDate(s.showTime),
      price: s.price,
      totalSeats: s.totalSeats,
      description: s.description || "",
    });
    window.scrollTo(0, 0);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const saveShow = async (e) => {
    e.preventDefault();
    // frontend validation (the Show model checks again on the server)
    if (!editingId && new Date(form.showTime) <= new Date()) {
      return setMsg({ text: "Show time must be in the future", error: true });
    }
    if (Number(form.price) < 0 || Number(form.totalSeats) < 1) {
      return setMsg({ text: "Price can't be negative and a show needs at least 1 seat", error: true });
    }
    const body = {
      ...form,
      // the browser's local time -> ISO string, so the server saves the right time
      showTime: new Date(form.showTime).toISOString(),
      price: Number(form.price),
      totalSeats: Number(form.totalSeats),
    };
    try {
      if (editingId) {
        await api("/api/shows/" + editingId, { method: "PUT", body });
        setMsg({ text: "Show updated", error: false });
      } else {
        await api("/api/shows", { method: "POST", body });
        setMsg({ text: "Show added", error: false });
      }
      resetForm();
      loadShows();
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  const deleteShow = async (id) => {
    if (!window.confirm("Delete this show?")) return;
    try {
      await api("/api/shows/" + id, { method: "DELETE" });
      setMsg({ text: "Show deleted", error: false });
      loadShows();
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  const cancelBooking = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try {
      await api(`/api/bookings/${id}/cancel`, { method: "PATCH" });
      loadAllBookings();
      loadShows();
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  return (
    <>
      <h1>Admin dashboard</h1>
      <Message msg={msg} />

      <div className="two-columns">
        <div className="card">
          <h2>{editingId ? "Edit show" : "Add a show"}</h2>
          <form onSubmit={saveShow}>
            <label>Title</label>
            <input name="title" required value={form.title} onChange={change} />
            <label>Category</label>
            <select name="category" value={form.category} onChange={change}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label>Venue</label>
            <input name="venue" required value={form.venue} onChange={change} />
            <label>Date and time</label>
            <input type="datetime-local" name="showTime" required value={form.showTime} onChange={change} />
            <label>Price per seat (Rs.)</label>
            <input type="number" name="price" min="0" required value={form.price} onChange={change} />
            <label>Total seats</label>
            <input type="number" name="totalSeats" min="1" required value={form.totalSeats} onChange={change} />
            <label>Description</label>
            <textarea name="description" rows="3" value={form.description} onChange={change} />
            <button type="submit">{editingId ? "Save changes" : "Add show"}</button>{" "}
            {editingId && (
              <button type="button" className="btn-grey" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </form>
        </div>

        <div className="card">
          <h2>Live activity</h2>
          <p className="small">New bookings and cancellations show up here without refreshing.</p>
          <ul className="activity">
            {activity.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="section-title">Shows</h2>
      <div className="table-box">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Venue</th>
              <th>When</th>
              <th>Price</th>
              <th>Seats left</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shows.map((s) => (
              <tr key={s._id}>
                <td>{s.title}</td>
                <td>{s.venue}</td>
                <td>{formatDate(s.showTime)}</td>
                <td>Rs. {s.price}</td>
                <td>
                  {s.availableSeats} / {s.totalSeats}
                </td>
                <td className="actions">
                  <button className="btn-small btn-grey" onClick={() => editShow(s)}>
                    Edit
                  </button>
                  <button className="btn-small" onClick={() => deleteShow(s._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">All bookings</h2>
      <div className="table-box">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Show</th>
              <th>Seats</th>
              <th>Total</th>
              <th>Status</th>
              <th>Booked on</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td>
                  {b.user ? (
                    <>
                      {b.user.name}
                      <br />
                      <span className="small">{b.user.email}</span>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
                <td>{b.show ? b.show.title : "(deleted show)"}</td>
                <td>{b.seats}</td>
                <td>Rs. {b.totalPrice}</td>
                <td className={"status-" + b.status}>{b.status}</td>
                <td>{formatDate(b.createdAt)}</td>
                <td>
                  {b.status === "confirmed" && (
                    <button className="btn-small" onClick={() => cancelBooking(b._id)}>
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default Admin;

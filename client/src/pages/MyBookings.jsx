// src/pages/MyBookings.jsx - my bookings: list, cancel, email status
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api, connectSocket, formatDate } from "../api";
import Message from "../components/Message";

function MyBookings({ user }) {
  const [bookings, setBookings] = useState([]);
  const [msg, setMsg] = useState(null);

  const loadBookings = async () => {
    try {
      setBookings(await api("/api/bookings/my"));
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  useEffect(() => {
    if (!user) return;
    loadBookings();

    // when my confirmation email is sent, reload the list to show it
    const socket = connectSocket();
    socket.on("emailSent", loadBookings);
    return () => socket.disconnect();
  }, [user]);

  // this page needs login
  if (!user) {
    return <Navigate to="/login" />;
  }

  const cancelBooking = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try {
      await api(`/api/bookings/${id}/cancel`, { method: "PATCH" });
      setMsg({ text: "Booking cancelled, seats are free again.", error: false });
      loadBookings();
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  return (
    <>
      <h1>My Bookings</h1>
      <Message msg={msg} />

      <div className="table-box">
        <table>
          <thead>
            <tr>
              <th>Show</th>
              <th>Venue</th>
              <th>When</th>
              <th>Seats</th>
              <th>Total</th>
              <th>Status</th>
              <th>Email</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 && (
              <tr>
                <td colSpan="8">No bookings yet.</td>
              </tr>
            )}
            {bookings.map((b) => {
              const show = b.show; // filled by populate() on the server
              const canCancel = b.status === "confirmed" && show && new Date(show.showTime) > new Date();
              return (
                <tr key={b._id}>
                  <td>{show ? show.title : "(deleted show)"}</td>
                  <td>{show ? show.venue : ""}</td>
                  <td>{show ? formatDate(show.showTime) : ""}</td>
                  <td>{b.seats}</td>
                  <td>Rs. {b.totalPrice}</td>
                  <td className={"status-" + b.status}>{b.status}</td>
                  <td>
                    {b.emailPreviewUrl ? (
                      <a href={b.emailPreviewUrl} target="_blank" rel="noreferrer">
                        open
                      </a>
                    ) : b.emailSent ? (
                      "sent"
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    {canCancel && (
                      <button className="btn-small" onClick={() => cancelBooking(b._id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default MyBookings;

// src/pages/ShowDetails.jsx - one show: details, book seats, live seat count, email message
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, connectSocket, formatDate } from "../api";
import Message from "../components/Message";

function ShowDetails({ user }) {
  const { id } = useParams(); // the :id from /shows/:id
  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState("1"); // text from the input box
  const [msg, setMsg] = useState(null);
  const [emailText, setEmailText] = useState(null);
  const [emailLink, setEmailLink] = useState(null);

  useEffect(() => {
    api("/api/shows/" + id)
      .then(setShow)
      .catch((err) => setMsg({ text: err.message, error: true }));

    const socket = connectSocket();

    // live seat count for this show
    socket.on("seatsUpdated", (data) => {
      if (data.showId === id) {
        setShow((old) => (old ? { ...old, availableSeats: data.availableSeats } : old));
      }
    });

    // only I get this one (my own room on the server)
    socket.on("emailSent", (data) => {
      if (data.emailPreviewUrl) {
        setEmailLink(data.emailPreviewUrl); // on my computer: Ethereal test inbox link
      } else {
        setEmailText("Confirmation email sent to " + (user ? user.email : "you"));
      }
    });

    return () => socket.disconnect();
  }, [id]);

  const book = async (e) => {
    e.preventDefault();
    const count = Number(seats);
    // frontend validation (the server checks again)
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return setMsg({ text: "You can book 1 to 10 seats", error: true });
    }
    if (count > show.availableSeats) {
      return setMsg({ text: `Only ${show.availableSeats} seat(s) left`, error: true });
    }
    try {
      const booking = await api("/api/bookings", { method: "POST", body: { showId: id, seats: count } });
      setMsg({
        text: `Booked ${booking.seats} seat(s) for Rs. ${booking.totalPrice}. Confirmation email is on the way...`,
        error: false,
      });
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  if (!show) {
    return msg ? <Message msg={msg} /> : <p>Loading...</p>;
  }

  return (
    <>
      <Message msg={msg} />

      <div className="two-columns">
        <div className="card">
          <span className="tag">{show.category}</span>
          <h2>{show.title}</h2>
          <p>{show.description}</p>
          <p className="small">Venue: {show.venue}</p>
          <p className="small">When: {formatDate(show.showTime)}</p>
          <p>Price: Rs. {show.price} per seat</p>
          <p>
            Seats left: <span className="seats">{show.availableSeats}</span> / {show.totalSeats}
          </p>
        </div>

        <div className="card">
          <h2>Book tickets</h2>
          {!user ? (
            <p>
              Please <Link to="/login">login</Link> to book tickets.
            </p>
          ) : (
            <form onSubmit={book}>
              <label>Number of seats (1 - 10)</label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
              <p className="small">Total: Rs. {(Number(seats) || 0) * show.price}</p>
              <button type="submit">Book now</button>
            </form>
          )}
          {emailText && <p>{emailText}</p>}
          {emailLink && (
            <p>
              Your confirmation email is ready:{" "}
              <a href={emailLink} target="_blank" rel="noreferrer">
                open email
              </a>
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default ShowDetails;

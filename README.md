# Book My Show - Web Dev III Capstone

**Rahul (2501350043)** - B.Tech CSE (Full Stack), Semester 3, Section B
Course: Web Development - III

A Book My Show style full stack (MERN) app. Users can see shows, book tickets and get a confirmation
email. Seat counts change live on every open page, and the admin sees new bookings
as they happen.

**Live site:** https://bookmyshow-rahul-043.vercel.app (frontend on Vercel)
**API:** https://bookmyshow-rahul-043.onrender.com/api (backend on Render)
**GitHub:** https://github.com/jangra-coder/Web-dev-III-sem3-capstone

The backend is on Render's free plan, so after some time without visits it goes to sleep.
The first page load can take about a minute while it wakes up.

## Features

| Phase | What is done |
| --- | --- |
| 1. Backend design | Express + MVC folders, MongoDB with Mongoose (User, Show, Booking), route list |
| 2. Auth | Register / login with bcrypt + JWT, access token (15 min) + refresh token (httpOnly cookie, 7 days), login with GitHub (OAuth), protected routes, roles (user / admin) |
| 3. CRUD + booking + email | Admin adds / edits / deletes shows, users book and cancel tickets, confirmation email (Nodemailer locally, Brevo on the live site) |
| 4. Real-time | EventEmitter + Socket.IO: live seat count for everyone, live booking alerts for admins, "email ready" message for the user |
| 5. Frontend | React (Vite + React Router): shows with search and category filter, login / register, booking page, my bookings, admin dashboard; form validation and a mobile layout |
| 6. Deploy + docs | API docs, Postman collection, sample data, frontend on Vercel, backend on Render |

## Tech used

- **Frontend:** React 19, React Router, Vite, socket.io-client, plain CSS
- **Backend:** Node.js, Express.js 4
- **Database:** MongoDB (Atlas on the live site) + Mongoose
- bcrypt, jsonwebtoken, cookie-parser
- GitHub OAuth (done with `fetch`, no extra library)
- Nodemailer with an Ethereal test inbox (on my computer) and Brevo (on the live site)
- Socket.IO + Node's EventEmitter
- dotenv, cors

## Folder structure

The backend is in the main folder, the React frontend is in `client/`.

```
client/                  React frontend (Vite)
  src/
    main.jsx             starts React with the router
    App.jsx              checks login (refresh token), routes -> pages
    api.js               fetch wrapper (access token + auto refresh), Socket.IO connection
    components/          Navbar, Message
    pages/               Home, Login, ShowDetails, MyBookings, Admin
    index.css            styles (+ mobile layout)
  vite.config.js         dev proxy: /api and /socket.io -> localhost:3000
  vercel.json            Vercel: /api -> Render, every other path -> index.html
config/
  db.js                  connect to MongoDB
  mailer.js              emails: Brevo if a key is set, else Nodemailer + Ethereal
models/
  User.js                name, email, passwordHash, githubId, role, refreshToken
  Show.js                title, category, venue, showTime, price, totalSeats, availableSeats
  Booking.js             user -> User, show -> Show, seats, totalPrice, status
controllers/
  authController.js      register, login, refresh, logout, me
  githubController.js    login with GitHub
  showController.js      shows CRUD
  bookingController.js   book, my bookings, cancel, all bookings
routes/                  URL -> middleware -> controller
middleware/auth.js       authenticate (JWT) and authorize (role)
events/
  bookingEvents.js       the EventEmitter
  emailListener.js       sends the email when a booking is made
socket.js                Socket.IO (rooms + live events)
docs/                    API docs and Postman collection
app.js                   Express app, routes, error handler
server.js                starts everything
seed.js                  sample data
```

## Database design

```
User 1 ---- * Booking * ---- 1 Show
```

- **users**: `name`, `email` (unique), `passwordHash` (bcrypt), `githubId`, `role` (user / admin), `refreshToken`
- **shows**: `title`, `category` (Movie / Concert / Comedy / Sports / Other), `description`, `venue`, `showTime`, `price`, `totalSeats`, `availableSeats`
- **bookings**: `user` (ref User), `show` (ref Show), `seats` (1-10), `totalPrice`, `status` (confirmed / cancelled), `emailPreviewUrl`

Bookings keep only the ids of the user and the show (references), and `populate()` fills in the details when needed.

## How to run on your computer

1. Install Node.js (20 or newer) and MongoDB, and start MongoDB
2. Backend (main folder): `npm install`, copy `.env.example` to `.env` and put any long random
   strings in the two token secrets, `npm run seed` (adds the sample data below), then `npm run dev`
   (API on http://localhost:3000)
3. Frontend (second terminal): `cd client`, `npm install`, `npm run dev`
4. open http://localhost:5173 (Vite sends `/api` and `/socket.io` to the backend on port 3000)

### Demo accounts (from `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| admin | admin@example.com | Admin@123 |
| user | rahul@example.com | Rahul@123 |

New accounts made from the register page are always normal users.

## Environment variables

| Name | Example | Used for |
| --- | --- | --- |
| PORT | 3000 | server port |
| NODE_ENV | development | `production` makes the cookie https-only |
| MONGODB_URI | mongodb://127.0.0.1:27017/BookMyShow | database |
| CLIENT_URL | http://localhost:5173 | the React app's address: CORS for Socket.IO, and where GitHub login sends you back |
| ACCESS_TOKEN_SECRET | (long random string) | signs access tokens |
| REFRESH_TOKEN_SECRET | (another long random string) | signs refresh tokens |
| GITHUB_CLIENT_ID | from GitHub | GitHub login |
| GITHUB_CLIENT_SECRET | from GitHub | GitHub login |
| GITHUB_CALLBACK_URL | http://localhost:3000/api/auth/github/callback | GitHub login |
| BREVO_API_KEY | (empty on your computer) | only on the live site, real emails |
| BREVO_FROM | your verified sender email | only on the live site |

### Setting up GitHub login

1. GitHub > Settings > Developer settings > OAuth Apps > New OAuth App
2. Homepage URL: `http://localhost:5173`
3. Authorization callback URL: `http://localhost:3000/api/auth/github/callback`
4. Copy the Client ID and a new Client Secret into `.env`

## Emails

- **On my computer** (no Brevo key): Nodemailer sends to an Ethereal test inbox. Nothing is really delivered, but each booking gets an "open email" link to see the email.
- **On the live site**: Render's free plan blocks the SMTP ports (25, 465, 587), so Nodemailer can't send from there. When `BREVO_API_KEY` is set, `config/mailer.js` sends the same email with Brevo's API over https, to the user's real inbox (check spam too).

## API

All routes with request / response examples: [docs/API.md](docs/API.md)

Postman: import [docs/BookMyShow.postman_collection.json](docs/BookMyShow.postman_collection.json)
(run `npm run seed` first). It has 28 requests with tests, including the error cases.

| Method | Route | Who |
| --- | --- | --- |
| POST | /api/auth/register | anyone |
| POST | /api/auth/login | anyone |
| POST | /api/auth/refresh | anyone with the cookie |
| POST | /api/auth/logout | anyone |
| GET | /api/auth/me | logged in |
| GET | /api/auth/github | anyone |
| GET | /api/shows | anyone |
| GET | /api/shows/:id | anyone |
| POST | /api/shows | admin |
| PUT | /api/shows/:id | admin |
| DELETE | /api/shows/:id | admin |
| POST | /api/bookings | logged in |
| GET | /api/bookings/my | logged in |
| PATCH | /api/bookings/:id/cancel | owner or admin |
| GET | /api/bookings | admin |

## How a booking works (request flow)

1. `POST /api/bookings` -> `routes/bookingRoutes.js`
2. `authenticate` checks the access token and puts `{ id, role }` in `req.user`
3. `createBooking` takes the seats with one query (`availableSeats >= seats`, then `$inc` by `-seats`), so two people can't get the same last seats
4. the booking is saved and `bookingEvents.emit("bookingCreated")` is called, then the reply (201) is sent
5. `emailListener.js` sends the confirmation email, saves its link, then emits `emailSent`
6. `socket.js` sends `seatsUpdated` to everyone, `newBooking` to the admins room, and `emailSent` to that user's room

## Real-time events (Socket.IO)

| Event | Who gets it |
| --- | --- |
| seatsUpdated | everyone (guests too) |
| newBooking | admins |
| bookingCancelled | admins |
| emailSent | only the user who booked |

## Deployment

| Part | Where | Settings |
| --- | --- | --- |
| Frontend (`client/`) | Vercel | Vite build (`npm run build` -> `dist`). `client/vercel.json` forwards `/api/*` to Render and sends every other path to `index.html` (so React Router links work on refresh) |
| Backend (API + Socket.IO) | Render web service | build `npm install`, start `npm start`, env variables from the table above with `NODE_ENV=production` and `CLIENT_URL=https://bookmyshow-rahul-043.vercel.app` |
| Database | MongoDB Atlas | its connection string is `MONGODB_URI` on Render |

Why `/api` goes through Vercel: the refresh token is an httpOnly cookie. If the pages (vercel.app)
called Render (onrender.com) directly, it would be a cross-site cookie, and many browsers block those.
Through Vercel the cookie stays on the same site as the pages. Socket.IO connects to Render directly
(it sends the access token itself, no cookie needed), see `SOCKET_URL` in `client/src/api.js`.

The backend only serves the API, the pages are the React app. GitHub login's callback URL is
`https://bookmyshow-rahul-043.vercel.app/api/auth/github/callback` (set in the GitHub OAuth App and in `GITHUB_CALLBACK_URL`).

## Screenshots

Taken on the live site (Vercel + Render).

**Shows (home page)**

![Shows](docs/screenshots/home.png)

**Login / register, with login with GitHub**

![Login](docs/screenshots/login.png)

**Booking a show** - the seat count goes down right away on every open page

![Booking](docs/screenshots/booking.png)

**My bookings**

![My bookings](docs/screenshots/my-bookings.png)

**Admin dashboard** - the booking shows up in "Live activity" without refreshing

![Admin dashboard](docs/screenshots/admin.png)

**On a phone**

![Mobile](docs/screenshots/mobile.png)

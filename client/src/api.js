// src/api.js - everything that talks to the backend
import { io } from "socket.io-client";

// "/api/..." calls go to the same site: on my computer Vite's proxy sends them to port 3000,
// on the live site vercel.json sends them to Render. So the refresh token cookie always works.
// Socket.IO can't go through Vercel, so on the live site it connects to Render directly.
const SOCKET_URL = import.meta.env.DEV ? "" : "https://bookmyshow-rahul-043.onrender.com";

let accessToken = null; // kept only in memory (not localStorage), so other scripts can't steal it

export function setAccessToken(token) {
  accessToken = token;
}

// get a new access token using the refresh token cookie. Returns the user, or null if not logged in
export async function refreshAccessToken() {
  const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
  if (!res.ok) {
    accessToken = null;
    return null;
  }
  const data = await res.json();
  accessToken = data.accessToken;
  return data.user;
}

// call our API. If the access token has expired (401), refresh it once and try again.
export async function api(path, options = {}) {
  const send = () =>
    fetch(path, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: "include",
    });

  let res = await send();
  if (res.status === 401 && accessToken && (await refreshAccessToken())) {
    res = await send(); // same request again, now with the new token
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}

export async function logoutApi() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  accessToken = null;
}

// Socket.IO connection. The token lets the server put us in our own room (and "admins")
export function connectSocket() {
  const options = { auth: accessToken ? { token: accessToken } : {} };
  return SOCKET_URL ? io(SOCKET_URL, options) : io(options);
}

export function formatDate(date) {
  return new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

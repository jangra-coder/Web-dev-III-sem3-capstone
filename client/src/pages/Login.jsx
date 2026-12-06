// src/pages/Login.jsx - login, register, login with GitHub
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, setAccessToken } from "../api";
import Message from "../components/Message";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/; // same check as the User model on the server

function Login({ setUser }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [regForm, setRegForm] = useState({ name: "", email: "", password: "" });

  // ?error=... is set by the server when GitHub login goes wrong
  const githubError = params.get("error");
  const [msg, setMsg] = useState(
    githubError === "github-not-set-up"
      ? { text: "GitHub login is not set up on this server yet.", error: true }
      : githubError
      ? { text: "GitHub login failed, please try again.", error: true }
      : null
  );

  const login = async (email, password) => {
    const data = await api("/api/auth/login", { method: "POST", body: { email, password } });
    setAccessToken(data.accessToken); // the refresh token was saved as a cookie by the server
    setUser(data.user);
    navigate("/");
  };

  const onLogin = async (e) => {
    e.preventDefault(); // stop the normal form submit (page reload)
    try {
      await login(loginForm.email, loginForm.password);
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  const onRegister = async (e) => {
    e.preventDefault();
    // frontend validation (the server checks the same things again)
    if (regForm.name.trim().length < 2) {
      return setMsg({ text: "Name must be at least 2 characters", error: true });
    }
    if (!EMAIL_PATTERN.test(regForm.email)) {
      return setMsg({ text: "Please enter a valid email", error: true });
    }
    if (regForm.password.length < 6) {
      return setMsg({ text: "Password must be at least 6 characters", error: true });
    }
    try {
      await api("/api/auth/register", { method: "POST", body: regForm });
      await login(regForm.email, regForm.password); // log in straight after registering
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };

  return (
    <>
      <Message msg={msg} />

      <div className="two-columns">
        <div className="card">
          <h2>Login</h2>
          <form onSubmit={onLogin}>
            <label>Email</label>
            <input
              type="email"
              required
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
            />
            <label>Password</label>
            <input
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            />
            <button type="submit">Login</button>
          </form>
          {/* a normal link (not React Router): the server sends the browser to GitHub */}
          <a className="btn github-btn" href="/api/auth/github">
            Login with GitHub
          </a>
        </div>

        <div className="card">
          <h2>Create account</h2>
          <form onSubmit={onRegister}>
            <label>Name</label>
            <input
              required
              value={regForm.name}
              onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
            />
            <label>Email</label>
            <input
              type="email"
              required
              value={regForm.email}
              onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
            />
            <label>Password (min 6 characters)</label>
            <input
              type="password"
              required
              minLength={6}
              value={regForm.password}
              onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
            />
            <button type="submit">Register</button>
          </form>
        </div>
      </div>
    </>
  );
}

export default Login;

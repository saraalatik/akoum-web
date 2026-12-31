import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "./compents/Sidebar.jsx";
import Layout from "./compents/Layout.jsx";
import Admin from "./Page/Admin.jsx";
import About from "./Page/About.jsx";
import Contact from "./Page/Contact.jsx";
import Home from "./Page/Home.jsx";
import Services from "./Page/Services.jsx";
import { api } from "./api.js";

function NotFound() {
  return (
    <section className="panel glass not-found">
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Go to Home
      </Link>
    </section>
  );
}

function Login({ onLogin, authError }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <section className="panel glass login-page">
      <span className="pill">Administrator access</span>
      <h1>Login</h1>
      <p>Sign in with your administrator username and password.</p>
      <form
        className="login-form"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          setIsSubmitting(true);
          const form = new FormData(event.currentTarget);
          try {
            await onLogin({
              username: form.get("username"),
              password: form.get("password"),
            });
            navigate("/admin");
          } catch (loginError) {
            setError(loginError.message);
          } finally {
            setIsSubmitting(false);
          }
        }}
      >
        <label htmlFor="login-username">Username</label>
        <input id="login-username" name="username" type="text" autoComplete="username" required />
        <label htmlFor="login-password">Password</label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
        {(error || authError) && <p className="login-message" role="alert">{error || authError}</p>}
      </form>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const loader = document.getElementById("startup-loader");
    if (!loader) return undefined;

    const hideTimer = window.setTimeout(() => {
      loader.classList.add("is-hidden");
      window.setTimeout(() => loader.remove(), 400);
    }, 550);

    return () => window.clearTimeout(hideTimer);
  }, []);

  useEffect(() => {
    api("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error) => {
        if (error.status !== 401) setAuthError(error.message);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const handleLogin = async (credentials) => {
    const { user: signedInUser } = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    setUser(signedInUser);
    setAuthError("");
  };

  const handleLogout = async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <div className="app">
      <Sidebar isAdmin={user?.role === "admin"} />
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact />} />
          <Route
            path="/login"
            element={
              user
                ? <Navigate to="/admin" replace />
                : <Layout><Login onLogin={handleLogin} authError={authError} /></Layout>
            }
          />
          <Route
            path="/admin"
            element={
              authLoading
                ? <Layout><p role="status">Checking administrator session...</p></Layout>
                : user?.role === "admin"
                  ? <Layout><Admin user={user} onLogout={handleLogout} /></Layout>
                  : <Navigate to="/login" replace />
            }
          />
          <Route path="*" element={<Layout><NotFound /></Layout>} />
        </Routes>
      </main>
    </div>
  );
}

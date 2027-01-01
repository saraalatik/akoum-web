import { Link, Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import Dashboard from "./Page/Dashboard.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Layout from "./components/Layout.jsx";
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
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <section className="panel glass login-page">
      <h1>{isSignup ? "Sign up" : "Login"}</h1>
      <p>{isSignup ? "Create your student account." : "Sign in with your username and password."}</p>
      <form
        className="login-form"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          setIsSubmitting(true);
          const body = Object.fromEntries(new FormData(event.currentTarget));
          try {
            await onLogin(isSignup ? "/auth/signup" : "/auth/login", body);
          } catch (loginError) {
            setError(loginError.message);
            setIsSubmitting(false);
          }
        }}
      >
        {isSignup && (
          <>
            <label htmlFor="full-name">Full name</label>
            <input id="full-name" name="full_name" minLength={2} autoComplete="name" required />
          </>
        )}
        <label htmlFor="login-username">Username</label>
        <input id="login-username" name="username" type="text" autoComplete="username" required />
        <label htmlFor="login-password">Password</label>
        <input id="login-password" name="password" type="password" minLength={isSignup ? 8 : undefined} required />
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Please wait..." : isSignup ? "Create account" : "Sign in"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => { setIsSignup(!isSignup); setError(""); }}>
          {isSignup ? "I already have an account" : "Create a student account"}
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

  const handleLogin = async (path, body) => {
    const { user: signedInUser } = await api(path, {
      method: "POST",
      body: JSON.stringify(body),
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
      <Sidebar isAdmin={user?.role === "admin"} isStudent={user?.role === "student"} />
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
                ? <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />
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
          <Route
  path="/dashboard"
  element={
    authLoading
      ? <Layout><p role="status">Loading...</p></Layout>
      : user?.role === "student"
        ? <Layout><Dashboard user={user} onLogout={handleLogout} /></Layout>
        : <Navigate to="/login" replace />
  }
/>
          <Route path="*" element={<Layout><NotFound /></Layout>} />
        </Routes>
      </main>
    </div>
  );
}

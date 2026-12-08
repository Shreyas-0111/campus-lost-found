import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", staffCode: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = mode === "login" ? await api.login(form) : await api.register(form);
      signIn(res);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>{mode === "login" ? "Sign in" : "Create an account"}</h1>
      {mode === "register" && (
        <label>Full name<input value={form.name} onChange={set("name")} required /></label>
      )}
      <label>Email<input type="email" value={form.email} onChange={set("email")} required /></label>
      <label>Password<input type="password" value={form.password} onChange={set("password")} minLength={6} required /></label>
      {mode === "register" && (
        <label>Staff code (leave blank if you are a student)
          <input value={form.staffCode} onChange={set("staffCode")} />
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="muted">
        {mode === "login" ? "New here?" : "Already registered?"}{" "}
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
          {mode === "login" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </form>
  );
}

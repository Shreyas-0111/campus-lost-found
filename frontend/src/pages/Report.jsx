import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Report() {
  const { user } = useAuth();
  const isStaff = user.role === "staff";
  const [type, setType] = useState(isStaff ? "found" : "lost");
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", category: "Other", location: "", date: new Date().toISOString().slice(0, 10) });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => { api.items({ type: "none" }).then((d) => setCategories(d.categories)).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault();
    if (!file) return setError("Add a photo of the item");
    setBusy(true); setError("");
    const body = new FormData();
    body.append("type", type);
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    body.append("image", file);
    try {
      const res = await api.create(body);
      navigate(`/items/${res.item._id}`, { state: { embedded: res.embedded } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>{type === "lost" ? "Report a lost item" : "Log a found item"}</h1>
      {isStaff && (
        <div className="tabs small">
          <button type="button" className={type === "found" ? "on" : ""} onClick={() => setType("found")}>Found item</button>
          <button type="button" className={type === "lost" ? "on" : ""} onClick={() => setType("lost")}>Lost report</button>
        </div>
      )}
      <div className="two-col">
        <div>
          <label>What is it?<input value={form.title} onChange={set("title")} placeholder="Black Dell laptop bag" required /></label>
          <label>Category
            <select value={form.category} onChange={set("category")}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label>{type === "lost" ? "Where did you last have it?" : "Where was it found?"}
            <input value={form.location} onChange={set("location")} placeholder="Central library, 2nd floor" required />
          </label>
          <label>Date<input type="date" value={form.date} max={new Date().toISOString().slice(0, 10)} onChange={set("date")} /></label>
          <label>Details<textarea rows={3} value={form.description} onChange={set("description")} placeholder="Stickers, scratches, brand, contents" /></label>
        </div>
        <div>
          <label>Photo
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
          <div className="preview">{preview ? <img src={preview} alt="Selected item" /> : <span className="muted">A clear photo on a plain background gives the best matches.</span>}</div>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Uploading and analysing photo…" : type === "lost" ? "Submit report" : "Log item"}</button>
    </form>
  );
}

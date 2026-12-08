import { useEffect, useState } from "react";
import { api } from "../api.js";
import ItemCard from "../components/ItemCard.jsx";

export default function Browse() {
  const [filters, setFilters] = useState({ type: "found", category: "", location: "", q: "", status: "open" });
  const [data, setData] = useState({ items: [], categories: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api.items(filters).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [filters]);

  return (
    <>
      <section className="intro">
        <h1>Lost something on campus?</h1>
        <p>Staff log every item they find with a photo. Report what you lost and we rank the closest-looking found items for you.</p>
      </section>

      <div className="tabs" role="tablist">
        {[["found", "Found items"], ["lost", "Lost reports"]].map(([v, label]) => (
          <button key={v} role="tab" aria-selected={filters.type === v} className={filters.type === v ? "on" : ""}
            onClick={() => setFilters({ ...filters, type: v })}>{label}</button>
        ))}
      </div>

      <div className="filters">
        <input placeholder="Search title or description" value={filters.q} onChange={set("q")} aria-label="Search" />
        <select value={filters.category} onChange={set("category")} aria-label="Category">
          <option value="">All categories</option>
          {data.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input placeholder="Location (e.g. library)" value={filters.location} onChange={set("location")} aria-label="Location" />
        <select value={filters.status} onChange={set("status")} aria-label="Status">
          <option value="open">Open</option>
          <option value="claim_pending">Claim pending</option>
          <option value="returned">Returned</option>
          <option value="">Any status</option>
        </select>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && data.items.length === 0 && (
        <p className="empty">Nothing matches these filters. Clear a filter or check back later.</p>
      )}
      <div className="grid">{data.items.map((it) => <ItemCard key={it._id} item={it} />)}</div>
    </>
  );
}

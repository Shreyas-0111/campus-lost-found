import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Claims() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api.pendingClaims().then((d) => setItems(d.items)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const resolve = async (id, approve) => {
    try { await api.resolve(id, approve); load(); } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h1>Pending claims</h1>
      {error && <p className="error">{error}</p>}
      {items && items.length === 0 && <p className="empty">No claims waiting for review.</p>}
      <ul className="claims">
        {items?.map((it) => (
          <li key={it._id}>
            <img src={it.imagePath} alt="" />
            <div>
              <Link to={`/items/${it._id}`}><strong>{it.title}</strong></Link>
              <p className="muted">Claimed by {it.claim?.claimedBy?.name} ({it.claim?.claimedBy?.email})</p>
              <p className="quote">{it.claim?.note}</p>
              <div className="row">
                <button className="btn primary" onClick={() => resolve(it._id, true)}>Approve</button>
                <button className="btn" onClick={() => resolve(it._id, false)}>Reject</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

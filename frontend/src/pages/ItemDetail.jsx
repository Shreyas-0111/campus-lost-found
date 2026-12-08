import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import ItemCard, { STATUS_LABEL } from "../components/ItemCard.jsx";

export default function ItemDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { item } = await api.item(id);
      setItem(item);
      if (user && item.status === "open") setMatches(await api.matches(id));
      else setMatches(null);
    } catch (e) {
      setError(e.message);
    }
  }, [id, user]);

  useEffect(() => { load(); }, [load]);

  const act = (fn) => async () => {
    setError("");
    try { await fn(); await load(); } catch (e) { setError(e.message); }
  };

  if (error && !item) return <p className="error">{error}</p>;
  if (!item) return <p className="muted pad">Loading…</p>;

  const isOwner = user && item.reportedBy?._id === user.id;
  const isStaff = user?.role === "staff";

  return (
    <>
      <Link to="/" className="back">Back to browse</Link>
      <article className="detail">
        <img src={item.imagePath} alt={item.title} className="detail-img" />
        <div>
          <span className={`pill ${item.type} static`}>{item.type === "lost" ? "Lost" : "Found"}</span>
          <h1>{item.title}</h1>
          <p className={`status ${item.status}`}>{STATUS_LABEL[item.status]}</p>
          <dl>
            <dt>Category</dt><dd>{item.category}</dd>
            <dt>{item.type === "lost" ? "Last seen" : "Found at"}</dt><dd>{item.location}</dd>
            <dt>Date</dt><dd>{new Date(item.date).toLocaleDateString()}</dd>
            <dt>Reported by</dt><dd>{item.reportedBy?.name}</dd>
            {item.description && (<><dt>Details</dt><dd>{item.description}</dd></>)}
          </dl>

          {state?.embedded === false && (
            <p className="notice">Saved, but the photo could not be analysed because the ML service is offline. Matching will not work for this item.</p>
          )}
          {error && <p className="error" role="alert">{error}</p>}

          {item.type === "found" && item.status === "open" && (
            user ? (
              <div className="box">
                <h2>Is this yours?</h2>
                <label>Tell staff something only the owner would know
                  <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Colour of the lining, what is inside, scratches…" />
                </label>
                <button className="btn primary" onClick={act(async () => { await api.claim(item._id, note); setNote(""); })}>Claim this item</button>
              </div>
            ) : <p><Link to="/login">Sign in</Link> to claim this item.</p>
          )}

          {item.status === "claim_pending" && (
            <div className="box">
              <h2>Claim pending</h2>
              <p>Requested by {item.claim?.claimedBy?.name || "a student"} on {item.claim?.requestedAt && new Date(item.claim.requestedAt).toLocaleDateString()}.</p>
              {isStaff && (
                <>
                  <p className="quote">{item.claim?.note}</p>
                  <div className="row">
                    <button className="btn primary" onClick={act(() => api.resolve(item._id, true))}>Approve and mark returned</button>
                    <button className="btn" onClick={act(() => api.resolve(item._id, false))}>Reject claim</button>
                  </div>
                </>
              )}
            </div>
          )}

          {item.type === "lost" && item.status === "open" && (isOwner || isStaff) && (
            <button className="btn" onClick={act(() => api.close(item._id))}>I got it back, close this report</button>
          )}
        </div>
      </article>

      {item.status === "open" && user && (
        <section>
          <h2>{item.type === "lost" ? "Closest found items" : "Lost reports that look similar"}</h2>
          {matches === null ? <p className="muted">Comparing photos…</p>
            : matches.matches.length === 0 ? <p className="empty">{matches.note || "No similar items yet. New found items are compared automatically, so check back soon."}</p>
            : <div className="grid">{matches.matches.map((m) => <ItemCard key={m.item._id} item={m.item} score={m.score} />)}</div>}
        </section>
      )}
    </>
  );
}

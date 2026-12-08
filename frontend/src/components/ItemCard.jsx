import { Link } from "react-router-dom";

export const STATUS_LABEL = { open: "Open", claim_pending: "Claim pending", returned: "Returned" };

export default function ItemCard({ item, score }) {
  return (
    <Link to={`/items/${item._id}`} className={`card ${item.type}`}>
      <div className="card-img">
        <img src={item.imagePath} alt={item.title} loading="lazy" />
        <span className={`pill ${item.type}`}>{item.type === "lost" ? "Lost" : "Found"}</span>
        {score != null && <span className="score">{Math.round(score * 100)}% similar</span>}
      </div>
      <div className="card-body">
        <h3>{item.title}</h3>
        <p className="muted">{item.location} · {new Date(item.date).toLocaleDateString()}</p>
        <p className="meta">
          <span>{item.category}</span>
          <span className={`status ${item.status}`}>{STATUS_LABEL[item.status]}</span>
        </p>
      </div>
    </Link>
  );
}

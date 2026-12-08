import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import ItemCard from "../components/ItemCard.jsx";

export default function MyReports() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.mine().then((d) => setItems(d.items)).catch((e) => setError(e.message)); }, []);

  return (
    <>
      <h1>My reports</h1>
      {error && <p className="error">{error}</p>}
      {items && items.length === 0 && <p className="empty">You have not reported anything. <Link to="/report">Report a lost item</Link></p>}
      <div className="grid">{items?.map((it) => <ItemCard key={it._id} item={it} />)}</div>
    </>
  );
}

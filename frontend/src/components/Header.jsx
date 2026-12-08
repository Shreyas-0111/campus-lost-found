import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Header() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <span className="brand-tag" aria-hidden="true" />
        Campus Lost &amp; Found
      </Link>
      <nav>
        <NavLink to="/" end>Browse</NavLink>
        {user && <NavLink to="/report">{user.role === "staff" ? "Log an item" : "Report lost item"}</NavLink>}
        {user && <NavLink to="/mine">My reports</NavLink>}
        {user?.role === "staff" && <NavLink to="/claims">Claims</NavLink>}
      </nav>
      <div className="who">
        {user ? (
          <>
            <span>{user.name}{user.role === "staff" ? " (staff)" : ""}</span>
            <button className="btn ghost" onClick={() => { signOut(); navigate("/"); }}>Sign out</button>
          </>
        ) : (
          <Link className="btn" to="/login">Sign in</Link>
        )}
      </div>
    </header>
  );
}

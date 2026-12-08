import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Header from "./components/Header.jsx";
import Browse from "./pages/Browse.jsx";
import Login from "./pages/Login.jsx";
import Report from "./pages/Report.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import MyReports from "./pages/MyReports.jsx";
import Claims from "./pages/Claims.jsx";

function Protected({ staff, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="muted pad">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (staff && user.role !== "staff") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/login" element={<Login />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route path="/report" element={<Protected><Report /></Protected>} />
          <Route path="/mine" element={<Protected><MyReports /></Protected>} />
          <Route path="/claims" element={<Protected staff><Claims /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

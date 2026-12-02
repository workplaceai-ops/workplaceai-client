import { Link, Route, Routes } from "react-router-dom";
import HealthBadge from "./components/HealthBadge";
import HomePage from "./components/HomePage";
import DocumentDetail from "./components/DocumentDetail";

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">W</span>
          <span>
            WorkMind <small>Step 1 · Document processing</small>
          </span>
        </Link>
        <HealthBadge />
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/documents/:docId" element={<DocumentDetail />} />
          <Route
            path="*"
            element={
              <p className="muted">
                Page not found. <Link to="/">Back home</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

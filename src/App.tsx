import { Link, NavLink, Route, Routes } from "react-router-dom";
import HealthBadge from "./components/HealthBadge";
import HomePage from "./components/HomePage";
import DocumentDetail from "./components/DocumentDetail";
import ChatPage from "./components/chat/ChatPage";

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">W</span>
          <span>
            WorkMind <small>Documents and employee chatbot</small>
          </span>
        </Link>
        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            Documents
          </NavLink>
          <NavLink to="/chat" className={({ isActive }) => (isActive ? "active" : "")}>
            Chat
          </NavLink>
        </nav>
        <HealthBadge />
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/documents/:docId" element={<DocumentDetail />} />
          <Route path="/chat" element={<ChatPage />} />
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

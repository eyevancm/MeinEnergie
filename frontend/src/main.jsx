import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { Logo, Icon } from "./components/primitives.jsx";
import "./index.css";

// Views (lazy-loaded stubs until each slice is implemented)
import Dashboard from "./views/Dashboard.jsx";
import CarbonBudget from "./views/CarbonBudget.jsx";
import Events from "./views/Events.jsx";
import Settings from "./views/Settings.jsx";

const NAV = [
  { to: "/",        label: "Dashboard", icon: "activity" },
  { to: "/carbon",  label: "Carbon",    icon: "leaf"     },
  { to: "/events",  label: "Events",    icon: "calendar" },
  { to: "/settings",label: "Settings",  icon: "settings" },
];

function App() {
  return (
    <BrowserRouter>
      <div style={{ minHeight: "100vh", background: "#f7f6f8", display: "flex", flexDirection: "column" }}>
        <nav style={{
          background: "#fff", borderBottom: "1px solid #e5e5e5",
          padding: "0 24px", display: "flex", alignItems: "center", gap: 32, height: 56,
        }}>
          <Logo scale={0.9} />
          <div style={{ display: "flex", gap: 4, flex: 1 }}>
            {NAV.map(n => (
              <NavLink key={n.to} to={n.to} end={n.to === "/"}
                style={({ isActive }) => ({
                  display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                  borderRadius: 6, textDecoration: "none",
                  fontFamily: "Montserrat", fontSize: 11, fontWeight: 600,
                  letterSpacing: "0.10em", textTransform: "uppercase",
                  color: isActive ? "#3d8283" : "#525252",
                  background: isActive ? "#f2fdfd" : "transparent",
                })}>
                <Icon name={n.icon} size={14} />
                {n.label}
              </NavLink>
            ))}
          </div>
        </nav>
        <main style={{ flex: 1, padding: "24px", maxWidth: 1200, width: "100%", margin: "0 auto" }}>
          <Routes>
            <Route path="/"         element={<Dashboard />} />
            <Route path="/carbon"   element={<CarbonBudget />} />
            <Route path="/events"   element={<Events />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

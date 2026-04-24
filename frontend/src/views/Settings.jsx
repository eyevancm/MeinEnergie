import { useEffect, useState } from "react";
import { Button, Card } from "../components/primitives.jsx";

const HEATING_TYPES = ["district_heat", "gas", "heat_pump", "electric"];
const COMMUTE_MODES = ["transit", "car", "bike", "walk"];
const VEHICLE_TYPES = ["ice", "hybrid", "ev"];

const inputStyle = {
  fontFamily: "Hind Madurai", fontSize: 14, padding: "8px 10px",
  border: "1px solid #d4d4d4", borderRadius: 6, width: "100%",
};

const labelStyle = {
  fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em",
  textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600,
  display: "block", marginBottom: 4,
};

export default function Settings() {
  const [profile, setProfile] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/profile").then(r => r.json()).then(setProfile).catch(() => {});
  }, []);

  const save = async () => {
    setError(null);
    const r = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    if (r.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } else {
      const body = await r.json();
      setError(typeof body.detail === "string" ? body.detail : "Validation error");
    }
  };

  const set = (key, value) => setProfile(p => ({ ...p, [key]: value }));

  if (!profile) return <p style={{ color: "#7a7a7a" }}>Loading…</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 560 }}>
      <h1 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 700, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase" }}>
        Settings
      </h1>

      <Card title="Household">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <label style={labelStyle}>Persons</label>
            <input data-testid="persons-input" type="number" min={1} max={10}
              value={profile.persons ?? ""}
              onChange={e => set("persons", parseInt(e.target.value))}
              style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Apartment m²</label>
            <input data-testid="apartment-m2-input" type="number" min={10}
              value={profile.apartment_m2 ?? ""}
              onChange={e => set("apartment_m2", parseFloat(e.target.value))}
              style={inputStyle} />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <label style={labelStyle}>Heating type</label>
          <select value={profile.heating_type ?? "district_heat"}
            onChange={e => set("heating_type", e.target.value)}
            style={inputStyle}>
            {HEATING_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
          </select>
        </div>
      </Card>

      <Card title="Commute">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <label style={labelStyle}>Mode</label>
            <select data-testid="commute-mode-select" value={profile.commute_mode ?? "transit"}
              onChange={e => set("commute_mode", e.target.value)}
              style={inputStyle}>
              {COMMUTE_MODES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {profile.commute_mode === "car" && (
            <div>
              <label style={labelStyle}>Vehicle type</label>
              <select data-testid="vehicle-type-select" value={profile.vehicle_type ?? "ice"}
                onChange={e => set("vehicle_type", e.target.value)}
                style={inputStyle}>
                {VEHICLE_TYPES.map(v => <option key={v} value={v}>{v.toUpperCase()}</option>)}
              </select>
            </div>
          )}
          <div>
            <label style={labelStyle}>km/day</label>
            <input type="number" min={0} value={profile.commute_km_per_day ?? ""}
              onChange={e => set("commute_km_per_day", parseFloat(e.target.value))}
              style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Days/week</label>
            <input type="number" min={0} max={7} value={profile.commute_days_per_week ?? ""}
              onChange={e => set("commute_days_per_week", parseInt(e.target.value))}
              style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>WFH days/week</label>
            <input type="number" min={0} max={7} value={profile.wfh_days_per_week ?? ""}
              onChange={e => set("wfh_days_per_week", parseInt(e.target.value))}
              style={inputStyle} />
          </div>
        </div>
      </Card>

      {error && (
        <div style={{ padding: "10px 14px", background: "#fbf2f2", borderRadius: 6,
          fontFamily: "Hind Madurai", fontSize: 13, color: "#6c1e2d" }}>
          {error}
        </div>
      )}

      <Button data-testid="settings-save-btn" onClick={save}>
        {saved ? "Saved ✓" : "Save settings"}
      </Button>
    </div>
  );
}

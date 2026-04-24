import { useEffect, useState } from "react";
import * as chrono from "chrono-node";
import { Button, Card } from "../components/primitives.jsx";
import { EventRow } from "../components/composites.jsx";

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toDMY(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-");
  return `${d}/${m}/${y}`;
}

// Parse dd/mm/yyyy, dd/mm/yy, natural language via chrono. Returns YYYY-MM-DD or null.
function parseDate(raw) {
  const s = raw.trim();
  if (!s) return null;

  // dd/mm/yyyy or dd/mm/yy
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const year = y.length === 2 ? 2000 + parseInt(y) : parseInt(y);
    const date = new Date(year, parseInt(m) - 1, parseInt(d));
    if (!isNaN(date)) return toYMD(date);
  }

  // Natural language via chrono
  const parsed = chrono.parseDate(s, new Date(), { forwardDate: false });
  if (parsed) return toYMD(parsed);

  return null;
}

const EVENT_TYPES = [
  "wfh_change", "new_appliance", "appliance_removed", "household_change",
  "heating_change", "pv_installed", "ev_acquired", "provider_switch",
  "renovation", "seasonal", "custom",
];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [form, setForm] = useState({ dateRaw: "", date: "", event_type: "custom", description: "" });
  const [dateError, setDateError] = useState(null);

  const load = () =>
    fetch("/api/events").then(r => r.json()).then(setEvents).catch(() => {});

  useEffect(() => { load(); }, []);

  const handleDateChange = (raw) => {
    const parsed = parseDate(raw);
    setForm(f => ({ ...f, dateRaw: raw, date: parsed ?? "" }));
    setDateError(raw && !parsed ? "Can't parse that date — try dd/mm/yyyy or 'yesterday'" : null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.date) { setDateError("Please enter a valid date"); return; }
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: form.date, event_type: form.event_type, description: form.description }),
    });
    setForm({ dateRaw: "", date: "", event_type: "custom", description: "" });
    setDateError(null);
    load();
  };

  const deleteEvent = async (id) => {
    setEvents(ev => ev.filter(e => e.id !== id));
    await fetch(`/api/events/${id}`, { method: "DELETE" });
    if (selected === id) { setSelected(null); setAnalysis(null); }
  };

  const selectEvent = async (id) => {
    if (selected === id) { setSelected(null); setAnalysis(null); return; }
    setSelected(id);
    const r = await fetch(`/api/events/${id}/analysis`);
    setAnalysis(await r.json());
  };

  const inputStyle = {
    fontFamily: "Hind Madurai", fontSize: 14, padding: "8px 10px",
    border: "1px solid #d4d4d4", borderRadius: 6, width: "100%",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <h1 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 700, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase" }}>
        Life Events
      </h1>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24, alignItems: "start" }}>

        {/* Left: form + analysis */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Card title="Add event">
            <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <input
                  data-testid="event-date-input"
                  type="text"
                  placeholder="dd/mm/yyyy or 'yesterday', 'last week monday'…"
                  value={form.dateRaw}
                  onChange={e => handleDateChange(e.target.value)}
                  style={{ ...inputStyle, borderColor: dateError ? "#c63253" : "#d4d4d4" }}
                  autoComplete="off"
                />
                {form.date && !dateError && (
                  <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#449d9e", marginTop: 4 }}>
                    → {toDMY(form.date)}
                  </div>
                )}
                {dateError && (
                  <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#c63253", marginTop: 4 }}>
                    {dateError}
                  </div>
                )}
              </div>
              <select data-testid="event-type-select" value={form.event_type}
                onChange={e => setForm(f => ({ ...f, event_type: e.target.value }))}
                style={inputStyle}>
                {EVENT_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
              </select>
              <input data-testid="event-description-input" type="text"
                placeholder="Description (optional)" value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                style={inputStyle} />
              <Button data-testid="event-submit-btn" type="submit" size="sm">Add event</Button>
            </form>
          </Card>

          {analysis && selected && (
            <div data-testid="analysis-panel">
              <Card title="Event analysis" eyebrow="30-day before / after">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                  {["before", "after"].map(w => (
                    <div key={w} style={{ padding: 16, background: "#fafafa", borderRadius: 8 }}>
                      <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", marginBottom: 8 }}>{w}</div>
                      <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 22 }}>
                        {analysis[w]?.avg_daily_kwh?.toFixed(2)} <span style={{ fontSize: 12, fontWeight: 400, color: "#7a7a7a" }}>kWh/day</span>
                      </div>
                      {analysis[w]?.data_quality === "insufficient_data" && (
                        <div style={{ fontSize: 11, color: "#ff7b47", marginTop: 4 }}>insufficient data</div>
                      )}
                    </div>
                  ))}
                  <div style={{ padding: 16, background: "#fafafa", borderRadius: 8 }}>
                    <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", marginBottom: 8 }}>delta</div>
                    <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 22,
                      color: (analysis.delta?.avg_daily_kwh ?? 0) < 0 ? "#2e5758" : "#6c1e2d" }}>
                      {analysis.delta?.avg_daily_kwh?.toFixed(2)} <span style={{ fontSize: 12, fontWeight: 400, color: "#7a7a7a" }}>kWh/day</span>
                    </div>
                  </div>
                </div>
                {analysis.note && (
                  <div style={{ marginTop: 12, padding: "10px 14px", background: "#fff5f0", borderRadius: 6,
                    fontFamily: "Hind Madurai", fontSize: 13, color: "#9c2c00" }}>
                    ⚠ {analysis.note}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>

        {/* Right: timeline sidebar */}
        <div style={{ position: "sticky", top: 20 }}>
          {events.length === 0
            ? <div data-testid="events-empty-state" style={{ color: "#7a7a7a", fontFamily: "Hind Madurai", fontSize: 14, padding: 20, textAlign: "center", background: "#fafafa", borderRadius: 10, border: "1px solid #e5e5e5" }}>
                No events yet. Add one above to start tracking changes.
              </div>
            : <Card title="Timeline">
                {events.map(ev => (
                  <EventRow key={ev.id} date={toDMY(ev.date)} domain="life" title={ev.event_type.replace(/_/g, " ")}
                    desc={ev.description} onClick={() => selectEvent(ev.id)} onDelete={() => deleteEvent(ev.id)} />
                ))}
              </Card>
          }
        </div>

      </div>
    </div>
  );
}

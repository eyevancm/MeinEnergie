import { useState } from "react";
import { Icon, Delta } from "./primitives.jsx";

export function Stat({ label, value, unit, tone }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600 }}>{label}</span>
      <span style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 24, fontVariantNumeric: "tabular-nums", color: tone === "danger" ? "#6c1e2d" : tone === "success" ? "#2e5758" : "#171717", lineHeight: 1 }}>
        {value}
        {unit && <span style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#7a7a7a", fontWeight: 400, marginLeft: 4 }}>{unit}</span>}
      </span>
    </div>
  );
}

export function BigStatCell({ label, value, unit, note, highlight }) {
  return (
    <div style={{
      background: highlight ? "#f2fdfd" : "#fafafa",
      border: highlight ? "1px solid #87e9ea" : "1px solid transparent",
      borderRadius: 10, padding: "14px 16px",
    }}>
      <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600, marginBottom: 8 }}>{label}</div>
      <div>
        <span style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 28, fontVariantNumeric: "tabular-nums", color: "#171717", lineHeight: 1 }}>{value}</span>
        {unit && <span style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#7a7a7a", marginLeft: 4 }}>{unit}</span>}
      </div>
      {note && <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 6 }}>{note}</div>}
    </div>
  );
}

export function BenchBar({ label, width, value, color }) {
  return (
    <div data-testid={`bench-bar-${label?.toLowerCase().replace(/\s+/g, "-")}`}
         style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10, fontSize: 13 }}>
      <span style={{ width: 110, fontFamily: "Montserrat", fontSize: 11, letterSpacing: "0.10em", textTransform: "uppercase", color: "#525252", fontWeight: 500 }}>{label}</span>
      <div style={{ flex: 1, height: 10, background: "#e5e5e5", borderRadius: 5, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${Math.min(100, Math.max(0, width))}%`, background: color, borderRadius: 5, transition: "width 400ms ease" }} />
      </div>
      <span style={{ width: 100, textAlign: "right", fontFamily: "ui-monospace, Menlo, monospace", color: "#525252", fontSize: 12 }}>{value}</span>
    </div>
  );
}

export function GridSignalBanner({ signal = "green", carbon, price, hint }) {
  const map = {
    green: { color: "#449d9e", bg: "#f2fdfd", border: "#87e9ea", label: "GREEN · CLEAN HOURS" },
    amber: { color: "#ff7b47", bg: "#fff5f0", border: "#ffac8a", label: "AMBER · MIXED" },
    red:   { color: "#c63253", bg: "#fbf2f2", border: "#eea6ad", label: "RED · PEAK FOSSIL" },
  };
  const s = map[signal] || map.amber;
  return (
    <div data-testid="grid-signal-banner"
         style={{
           display: "flex", alignItems: "center", gap: 16, padding: "16px 20px",
           background: s.bg, border: `1px solid ${s.border}`, borderRadius: 10,
         }}>
      <div style={{
        width: 12, height: 12, borderRadius: "50%", background: s.color,
        boxShadow: `0 0 0 4px ${s.border}`, flexShrink: 0,
      }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "Montserrat", fontWeight: 700, fontSize: 11, letterSpacing: "0.16em", color: s.color }}>{s.label}</div>
        {hint && <div style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#525252", marginTop: 2 }}>{hint}</div>}
      </div>
      {(carbon != null || price != null) && (
        <div style={{ display: "flex", gap: 20, flexShrink: 0 }}>
          {carbon != null && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 16, color: "#171717" }}>{carbon}</div>
              <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a" }}>gCO₂/kWh</div>
            </div>
          )}
          {price != null && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 16, color: "#171717" }}>{price}</div>
              <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a" }}>€/MWh</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const DOMAIN_MAP = {
  electricity: { color: "#449d9e", bg: "#f2fdfd", icon: "zap",   label: "Electricity", sub: "measured" },
  transport:   { color: "#64526c", bg: "#f6f4f8", icon: "train", label: "Transport",   sub: "estimated" },
  heating:     { color: "#ed4200", bg: "#fff5f0", icon: "flame", label: "Heating",     sub: "estimated" },
};

export function DomainTile({ domain, value, unit, delta, deltaTone, active, onClick, source }) {
  const d = DOMAIN_MAP[domain];
  const [hov, setHov] = useState(false);
  const displaySource = source || d?.sub;
  return (
    <button
      data-testid={`domain-${domain}`}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        "--domain-color": d?.color,
        textAlign: "left", cursor: "pointer",
        border: `1px solid ${active ? d?.color : (hov ? "#c3b9c8" : "#e5e5e5")}`,
        background: active ? d?.bg : "#fff", borderRadius: 12, padding: 20, display: "flex",
        flexDirection: "column", gap: 14, fontFamily: "inherit",
        transition: "border-color 150ms, background 150ms",
      }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{
          width: 38, height: 38, borderRadius: "50%", background: d?.color,
          color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {d && <Icon name={d.icon} size={20} stroke="#fff" />}
        </div>
        {displaySource && (
          <span data-testid={displaySource === "estimated" ? "estimated-tag" : undefined}
                style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#a1a1a1", fontWeight: 500 }}>
            {displaySource}
          </span>
        )}
      </div>
      <div>
        <div style={{ fontFamily: "Montserrat", fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#525252", fontWeight: 600, marginBottom: 4 }}>{d?.label}</div>
        <div style={{ fontFamily: "Montserrat", fontSize: 32, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: "#171717", lineHeight: 1 }}>
          {value}
          <span style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#7a7a7a", marginLeft: 4, fontWeight: 400 }}>{unit}</span>
        </div>
      </div>
      {delta && <Delta positive={deltaTone === "bad"}>{delta}</Delta>}
    </button>
  );
}

export function EventRow({ id, date, domain, title, desc, onClick, onDelete }) {
  const colors = { electricity: "#449d9e", transport: "#64526c", heating: "#ed4200", life: "#c3b9c8", provider: "#245170" };
  const [hov, setHov] = useState(false);
  const [delHov, setDelHov] = useState(false);
  return (
    <div data-testid="event-row"
         onClick={onClick}
         onMouseEnter={() => setHov(true)}
         onMouseLeave={() => { setHov(false); setDelHov(false); }}
         style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 8, cursor: "pointer", background: hov ? "#f7f6f8" : "transparent" }}>
      <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, color: "#7a7a7a", width: 70, flexShrink: 0 }}>{date}</span>
      <span style={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, background: colors[domain] || "#c3b9c8" }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "Montserrat", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "#171717", fontWeight: 600 }}>{title}</div>
        <div style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#525252", marginTop: 2 }}>{desc}</div>
      </div>
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete "${title}"?`)) onDelete(); }}
          onMouseEnter={(e) => { e.stopPropagation(); setDelHov(true); }}
          onMouseLeave={(e) => { e.stopPropagation(); setDelHov(false); }}
          style={{
            background: delHov ? "rgba(198,50,83,0.10)" : "transparent",
            border: "none", cursor: "pointer",
            width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: delHov ? "#c63253" : "#a1a1a1",
            opacity: hov ? 1 : 0,
            transition: "opacity 120ms, background 120ms, color 120ms",
          }}
        >
          <Icon name="trash" size={14} />
        </button>
      )}
    </div>
  );
}

export function ScenarioRow({ id, name, desc, checked, onToggle }) {
  return (
    <label style={{
      display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
      background: checked ? "#f2fdfd" : "#fafafa",
      border: `1px solid ${checked ? "#87e9ea" : "transparent"}`,
      borderRadius: 8, cursor: "pointer", transition: "background 150ms",
    }}>
      <input type="checkbox" checked={checked} onChange={() => onToggle(id)} style={{ accentColor: "#3d8283", margin: 0 }} />
      <div>
        <div style={{ fontFamily: "Hind Madurai", fontSize: 14, fontWeight: 600, color: "#171717" }}>{name}</div>
        <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 1 }}>{desc}</div>
      </div>
    </label>
  );
}

// MeinEnergie UI Kit — primitives
// Follows colors_and_type.css. All components are cosmetic; no real data.

const { useState, useMemo } = React;

// ---------- Icon wrapper (Lucide-style inline SVGs) ----------
const iconPaths = {
  zap: "M13 2 L4 14 H11 L10 22 L20 10 H13 Z",
  train: null, // drawn inline below
  flame: "M12 2 C13 8 18 9 16 15 C15 18 13 19 12 19 C11 19 9 18 8 15 C6 9 11 8 12 2 Z",
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  plus: "M12 5v14M5 12h14",
  arrowRight: "M5 12h14M13 5l7 7-7 7",
  chevronDown: "M6 9l6 6 6-6",
  menu: "M4 6h16M4 12h16M4 18h16",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  home: "M3 12L12 3l9 9v9a2 2 0 0 1-2 2h-4v-7h-6v7H5a2 2 0 0 1-2-2z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0",
  leaf: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10zM2 21c0-3 1.85-5.36 5.08-6",
  euro: "M4 10h12M4 14h9M19 6.71a6.5 6.5 0 1 0 0 10.58",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.35-4.35",
  gauge: "M12 14l4-4 M3.34 19a10 10 0 1 1 17.32 0",
};

function Icon({ name, size = 18, stroke = "currentColor", strokeWidth = 1.75, style }) {
  if (name === "train") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
           stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
           style={style}>
        <rect x="4" y="4" width="16" height="14" rx="3" />
        <path d="M4 12h16M8 18l-2 3M16 18l2 3" />
        <circle cx="8.5" cy="15" r="1" />
        <circle cx="15.5" cy="15" r="1" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
         style={style}>
      <path d={iconPaths[name] || ""} />
    </svg>
  );
}

// ---------- Logo ----------
// Exact Figma lockup: 113×30 frame. Icon 16×16 at (0,7); "mein" at (19,0) Tangerine Bold 16; "ENERGIE" at (19,15) Montserrat Bold 12.
const BRAND_RED = "#DA121A";
const LEAF_PATH = "M 6.825 12.325 L 11.425 8.225 C 11.575 8.092 11.617 7.933 11.55 7.75 C 11.483 7.567 11.35 7.458 11.15 7.425 L 7.55 7.075 L 9.7 4.1 C 9.75 4.017 9.779 3.937 9.788 3.862 C 9.797 3.787 9.767 3.716 9.7 3.65 C 9.633 3.567 9.55 3.529 9.45 3.538 C 9.35 3.547 9.258 3.584 9.175 3.65 L 4.6 7.75 C 4.45 7.883 4.408 8.042 4.475 8.225 C 4.542 8.408 4.675 8.517 4.875 8.55 L 8.475 8.9 L 6.3 11.875 C 6.25 11.958 6.225 12.037 6.225 12.112 C 6.225 12.187 6.258 12.258 6.325 12.325 C 6.392 12.392 6.471 12.426 6.563 12.425 C 6.655 12.424 6.742 12.391 6.825 12.325 Z M 8 16 C 7.067 16 6.188 15.854 5.363 15.562 C 4.538 15.27 3.784 14.858 3.1 14.325 L 1.725 15.7 C 1.625 15.8 1.513 15.875 1.388 15.925 C 1.263 15.975 1.134 16 1 16 C 0.717 16 0.479 15.904 0.288 15.712 C 0.097 15.52 0.001 15.283 0 15 C 0 14.867 0.025 14.738 0.075 14.613 C 0.125 14.488 0.2 14.376 0.3 14.275 L 1.675 12.9 C 1.142 12.217 0.729 11.463 0.438 10.638 C 0.147 9.813 0.001 8.934 0 8 C 0 5.767 0.775 3.875 2.325 2.325 C 3.875 0.775 5.767 0 8 0 L 16 0 L 16 8 C 16 10.233 15.225 12.125 13.675 13.675 C 12.125 15.225 10.233 16 8 16 Z";
function Logo({ scale = 1, onDark = false }) {
  return (
    <div style={{ position: "relative", width: 113 * scale, height: 30 * scale, display: "inline-block" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: "top left", width: 113, height: 30 }}>
        <svg viewBox="0 0 16 16" fill="none" style={{ position: "absolute", left: 0, top: 7, width: 16, height: 16, color: BRAND_RED }}>
          <path d={LEAF_PATH} fill="currentColor" fillRule="nonzero" />
        </svg>
        <span style={{ position: "absolute", left: 19, top: 0, fontFamily: "Tangerine, 'Brush Script MT', cursive", fontWeight: 700, fontStyle: "italic", fontSize: 16, lineHeight: 1, color: BRAND_RED }}>mein</span>
        <span style={{ position: "absolute", left: 19, top: 15, fontFamily: "Montserrat", fontWeight: 700, fontSize: 12, lineHeight: 1, color: onDark ? "#fff" : "#000" }}>ENERGIE</span>
      </div>
    </div>
  );
}

// ---------- Button ----------
function Button({ variant = "primary", size = "md", icon, iconRight, children, disabled, onClick, style }) {
  const [hov, setHov] = useState(false);
  const base = {
    fontFamily: "Montserrat",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.10em",
    border: "none",
    borderRadius: 6,
    cursor: disabled ? "not-allowed" : "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    transition: "background 150ms, border-color 150ms, box-shadow 150ms",
    fontSize: size === "sm" ? 11 : 12,
    padding: size === "sm" ? "6px 12px" : "10px 18px",
    whiteSpace: "nowrap",
  };
  const variants = {
    primary: {
      background: disabled ? "#f5f5f5" : (hov ? "#346969" : "#3d8283"),
      color: disabled ? "#a1a1a1" : "#fff",
      boxShadow: disabled ? "none" : "0 7px 16px rgba(61,130,131,0.22)",
    },
    secondary: {
      background: "#fff",
      color: disabled ? "#a1a1a1" : "#404040",
      border: `1px solid ${hov ? "#7a7a7a" : "#d4d4d4"}`,
    },
    minimal: {
      background: hov ? "#f2fdfd" : "transparent",
      color: "#3d8283",
    },
    danger: {
      background: hov ? "#842036" : "#a32642",
      color: "#fff",
    },
  };
  return (
    <button style={{ ...base, ...variants[variant], ...style }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      onClick={disabled ? null : onClick} disabled={disabled}>
      {icon && <Icon name={icon} size={14} />}
      {children}
      {iconRight && <Icon name={iconRight} size={14} />}
    </button>
  );
}

// ---------- Card ----------
function Card({ title, eyebrow, actions, promoted, children, padding = 24, style }) {
  return (
    <section style={{
      background: promoted ? "#f2fdfd" : "#fff",
      border: `1px solid ${promoted ? "#87e9ea" : "#e5e5e5"}`,
      borderRadius: promoted ? 16 : 10,
      boxShadow: promoted ? "0 4px 12px rgba(26,55,56,0.10)" : "0 2px 6px rgba(26,55,56,0.08)",
      padding,
      ...style,
    }}>
      {(title || actions) && (
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, gap: 16, flexWrap: "wrap" }}>
          <div>
            {eyebrow && <div style={{ fontFamily: "Montserrat", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 500, marginBottom: 4 }}>{eyebrow}</div>}
            {title && <h2 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 600, fontSize: 17, letterSpacing: "0.10em", textTransform: "uppercase", color: "#171717" }}>{title}</h2>}
          </div>
          {actions && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

// ---------- Badge / Delta ----------
function Badge({ tone = "neutral", children, dot }) {
  const tones = {
    neutral:   { bg: "#efecf0", fg: "#504057" },
    brand:     { bg: "#d9f9f9", fg: "#2e5758" },
    success:   { bg: "#d9f9f9", fg: "#2e5758" },
    info:      { bg: "#def4ff", fg: "#245170" },
    warning:   { bg: "#ffe7dd", fg: "#9c2c00" },
    danger:    { bg: "#f8e3e5", fg: "#6c1e2d" },
    electricity:{ bg: "#f2fdfd", fg: "#3d8283" },
    transport: { bg: "#f1fbff", fg: "#245170" },
    heating:   { bg: "#fff5f0", fg: "#c33200" },
  };
  const dotColors = { success:"#449d9e", warning:"#ff7b47", danger:"#c63253", info:"#245170", neutral:"#9e8ea6", brand:"#3d8283" };
  const t = tones[tone] || tones.neutral;
  return (
    <span style={{
      fontFamily: "Montserrat", fontWeight: 600, fontSize: 10,
      letterSpacing: "0.12em", textTransform: "uppercase",
      padding: "3px 10px", borderRadius: 999,
      display: "inline-flex", alignItems: "center", gap: 6,
      background: t.bg, color: t.fg,
    }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColors[tone] || t.fg }} />}
      {children}
    </span>
  );
}

function Delta({ positive, children }) {
  const good = !positive; // down consumption = good
  return (
    <span style={{
      fontFamily: "Hind Madurai", fontSize: 13, fontWeight: 500,
      padding: "3px 9px", borderRadius: 4, display: "inline-block",
      background: good ? "#d9f9f9" : "#f8e3e5",
      color: good ? "#2e5758" : "#6c1e2d",
    }}>
      {children}
    </span>
  );
}

// ---------- Segmented control ----------
function Segmented({ options, value, onChange }) {
  return (
    <div style={{ display: "inline-flex", border: "1px solid #d4d4d4", borderRadius: 6, overflow: "hidden", background: "#fff" }}>
      {options.map((o, i) => (
        <button key={o.value} onClick={() => onChange(o.value)} style={{
          fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.10em", textTransform: "uppercase",
          background: value === o.value ? "#3d8283" : "transparent",
          color: value === o.value ? "#fff" : "#525252",
          border: "none", padding: "8px 14px", cursor: "pointer",
          borderRight: i < options.length - 1 ? "1px solid #e5e5e5" : "none",
        }}>{o.label}</button>
      ))}
    </div>
  );
}

// ---------- Select ----------
function Select({ label, value, onChange, options }) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "Hind Madurai", fontSize: 13, color: "#525252" }}>
      {label && <span style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600 }}>{label}</span>}
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        fontFamily: "Hind Madurai", fontSize: 13, padding: "6px 10px",
        border: "1px solid #d4d4d4", borderRadius: 6, background: "#fff", color: "#171717", cursor: "pointer",
      }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

Object.assign(window, { Icon, Logo, Button, Card, Badge, Delta, Segmented, Select });

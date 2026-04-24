// MeinEnergie UI Kit — Date range picker
// Two modes: preset groups and calendar (start/end inclusive)

function fmtShort(d) {
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function daysBetween(a, b) {
  const ms = Math.abs(b.getTime() - a.getTime());
  return Math.round(ms / 86400000) + 1;
}
function addDays(d, n) {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function isSameDay(a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const PRESET_GROUPS = [
  {
    label: "Days",
    options: [
      { id: "7d",  label: "7 days",  days: 7 },
      { id: "14d", label: "14 days", days: 14 },
      { id: "30d", label: "30 days", days: 30 },
    ],
  },
  {
    label: "Weeks",
    options: [
      { id: "4w",  label: "4 weeks",  days: 28 },
      { id: "8w",  label: "8 weeks",  days: 56 },
      { id: "12w", label: "12 weeks", days: 84 },
    ],
  },
  {
    label: "Months",
    options: [
      { id: "3m",  label: "3 months",  days: 90 },
      { id: "6m",  label: "6 months",  days: 180 },
      { id: "12m", label: "12 months", days: 365 },
    ],
  },
];

// ---------- Calendar (two-month dual view) ----------
function Calendar({ start, end, onChange, today }) {
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(end || today));
  const [hover, setHover] = useState(null);
  const [pendingStart, setPendingStart] = useState(null);

  const months = [viewMonth, new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1)];

  const handleClick = (d) => {
    if (!pendingStart) {
      setPendingStart(d);
    } else {
      let s = pendingStart, e = d;
      if (e < s) [s, e] = [e, s];
      onChange(s, e);
      setPendingStart(null);
      setHover(null);
    }
  };

  const inRange = (d) => {
    if (pendingStart && hover) {
      const [s, e] = pendingStart <= hover ? [pendingStart, hover] : [hover, pendingStart];
      return d >= s && d <= e;
    }
    return start && end && d >= start && d <= end;
  };
  const isStart = (d) => isSameDay(d, pendingStart) || (!pendingStart && isSameDay(d, start));
  const isEnd = (d) => !pendingStart && isSameDay(d, end);

  const renderMonth = (monthDate) => {
    const y = monthDate.getFullYear(), m = monthDate.getMonth();
    const firstDay = new Date(y, m, 1);
    const lastDay = new Date(y, m + 1, 0);
    // Monday-first: shift so Mon=0 ... Sun=6
    const offset = (firstDay.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) cells.push(new Date(y, m, d));
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <div>
        <div style={{ fontFamily: "Montserrat", fontSize: 12, fontWeight: 600, letterSpacing: "0.10em", textTransform: "uppercase", textAlign: "center", color: "#171717", marginBottom: 10 }}>
          {monthDate.toLocaleString("en", { month: "long" })} {y}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.10em", textTransform: "uppercase", color: "#a1a1a1", fontWeight: 600, textAlign: "center", marginBottom: 4 }}>
          {["Mo","Tu","We","Th","Fr","Sa","Su"].map(d => <div key={d} style={{ padding: "4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const isInRange = inRange(d);
            const isS = isStart(d);
            const isE = isEnd(d);
            const isFuture = d > today;
            const isTodayDay = isSameDay(d, today);
            return (
              <button key={i}
                disabled={isFuture}
                onClick={() => !isFuture && handleClick(d)}
                onMouseEnter={() => pendingStart && setHover(d)}
                style={{
                  fontFamily: "Hind Madurai", fontSize: 13, fontWeight: 500,
                  height: 32, border: "none", cursor: isFuture ? "not-allowed" : "pointer",
                  background: isS || isE ? "#3d8283"
                            : isInRange ? "#d9f9f9"
                            : "transparent",
                  color: isS || isE ? "#fff"
                        : isFuture ? "#d4d4d4"
                        : isTodayDay ? "#3d8283"
                        : "#171717",
                  borderRadius: isS && isE ? 6 : isS ? "6px 0 0 6px" : isE ? "0 6px 6px 0" : isInRange ? 0 : 6,
                  fontWeight: isTodayDay || isS || isE ? 700 : 500,
                  outline: isTodayDay && !isS && !isE ? "1px solid #3d8283" : "none",
                  outlineOffset: -2,
                }}>
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <button onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                style={{ border: "1px solid #e5e5e5", background: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", color: "#525252" }}>‹</button>
        <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a" }}>
          {pendingStart
            ? <span>Pick end date · start: <b style={{ color: "#171717" }}>{fmtShort(pendingStart)}</b></span>
            : <span>Click a start date</span>}
        </div>
        <button onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                style={{ border: "1px solid #e5e5e5", background: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", color: "#525252" }}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {months.map((m, i) => <div key={i}>{renderMonth(m)}</div>)}
      </div>
    </div>
  );
}

// ---------- Date range picker (trigger + popover) ----------
function DateRangePicker({ value, onChange }) {
  // value: { mode: "preset"|"custom", presetId?, start, end }
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(value.mode === "custom" ? "custom" : "preset");
  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const ref = React.useRef(null);

  React.useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const pickPreset = (preset) => {
    const end = today;
    const start = addDays(end, -(preset.days - 1));
    onChange({ mode: "preset", presetId: preset.id, start, end, label: preset.label });
    setOpen(false);
  };
  const pickCustom = (start, end) => {
    onChange({ mode: "custom", start, end, label: `${fmtShort(start)} – ${fmtShort(end)}` });
    setOpen(false);
  };

  const summary = value.mode === "preset"
    ? `Last ${value.label}`
    : `${fmtShort(value.start)} – ${fmtShort(value.end)}`;
  const dayCount = value.start && value.end ? daysBetween(value.start, value.end) : 0;

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button onClick={() => setOpen(o => !o)} style={{
        fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.10em", textTransform: "uppercase",
        padding: "8px 14px", background: "#fff", color: "#171717",
        border: `1px solid ${open ? "#3d8283" : "#d4d4d4"}`, borderRadius: 6, cursor: "pointer",
        display: "inline-flex", alignItems: "center", gap: 8,
        transition: "border-color 150ms",
      }}>
        <Icon name="calendar" size={14} />
        <span>{summary}</span>
        <span style={{ color: "#a1a1a1", fontSize: 10, marginLeft: 4 }}>▾</span>
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 50,
          background: "#fff", border: "1px solid #e5e5e5", borderRadius: 10,
          boxShadow: "0 16px 40px rgba(26,55,56,0.18)",
          width: 640, padding: 20,
        }}>
          {/* Tabs */}
          <div style={{ display: "inline-flex", border: "1px solid #e5e5e5", borderRadius: 6, overflow: "hidden", marginBottom: 18 }}>
            {[
              { v: "preset", label: "Preset ranges" },
              { v: "custom", label: "Date picker" },
            ].map((t, i) => (
              <button key={t.v} onClick={() => setTab(t.v)} style={{
                fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.10em", textTransform: "uppercase",
                background: tab === t.v ? "#3d8283" : "transparent",
                color: tab === t.v ? "#fff" : "#525252",
                border: "none", padding: "8px 18px", cursor: "pointer",
                borderRight: i === 0 ? "1px solid #e5e5e5" : "none",
              }}>{t.label}</button>
            ))}
          </div>

          {tab === "preset" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
              {PRESET_GROUPS.map(group => (
                <div key={group.label}>
                  <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600, marginBottom: 10 }}>
                    {group.label}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {group.options.map(opt => {
                      const active = value.mode === "preset" && value.presetId === opt.id;
                      return (
                        <button key={opt.id} onClick={() => pickPreset(opt)} style={{
                          fontFamily: "Hind Madurai", fontSize: 14, fontWeight: 500,
                          padding: "10px 14px",
                          textAlign: "left",
                          background: active ? "#f2fdfd" : "#fafafa",
                          color: active ? "#2e5758" : "#171717",
                          border: `1px solid ${active ? "#87e9ea" : "transparent"}`,
                          borderRadius: 8, cursor: "pointer",
                          transition: "background 150ms, border-color 150ms",
                        }}
                          onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "#f5f5f5"; }}
                          onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "#fafafa"; }}>
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Calendar
              start={value.mode === "custom" ? value.start : null}
              end={value.mode === "custom" ? value.end : null}
              today={today}
              onChange={pickCustom}
            />
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, paddingTop: 14, borderTop: "1px solid #f5f5f5" }}>
            <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a" }}>
              {value.start && value.end && <span>{fmtShort(value.start)} – {fmtShort(value.end)} · <b style={{ color: "#171717" }}>{dayCount}</b> day{dayCount !== 1 ? "s" : ""}</span>}
            </div>
            <button onClick={() => setOpen(false)} style={{
              fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.10em", textTransform: "uppercase",
              padding: "8px 16px", background: "transparent", color: "#525252",
              border: "1px solid #d4d4d4", borderRadius: 6, cursor: "pointer",
            }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { DateRangePicker, fmtShort, daysBetween, addDays });

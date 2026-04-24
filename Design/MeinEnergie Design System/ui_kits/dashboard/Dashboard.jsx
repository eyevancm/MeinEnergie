// MeinEnergie UI Kit — page composition

function Header({ view, setView }) {
  const nav = [
    { id: "dashboard", label: "Dashboard" },
    { id: "history", label: "History" },
    { id: "scenarios", label: "What-if" },
    { id: "events", label: "Life events" },
    { id: "settings", label: "Settings" },
  ];
  return (
    <header style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "18px 32px", background: "#fff", borderBottom: "1px solid #e5e5e5",
      position: "sticky", top: 0, zIndex: 10,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
        <Logo size={42} />
        <nav style={{ display: "flex", gap: 4 }}>
          {nav.map(n => (
            <button key={n.id} onClick={() => setView(n.id)} style={{
              fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
              padding: "8px 14px", border: "none", background: view === n.id ? "#f2fdfd" : "transparent",
              color: view === n.id ? "#3d8283" : "#525252", borderRadius: 6, cursor: "pointer",
            }}>{n.label}</button>
          ))}
        </nav>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button style={{ border: "none", background: "transparent", cursor: "pointer", color: "#525252", padding: 8 }}>
          <Icon name="bell" size={18} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 14px 6px 6px", background: "#fafafa", borderRadius: 999 }}>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg, #3d8283, #245170)", color: "#fff",
                       display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Montserrat", fontWeight: 600, fontSize: 12 }}>LN</div>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontFamily: "Hind Madurai", fontSize: 13, fontWeight: 600, color: "#171717" }}>Lena Novak</div>
            <div style={{ fontFamily: "Hind Madurai", fontSize: 11, color: "#7a7a7a" }}>Wien 1070 · 2p</div>
          </div>
        </div>
      </div>
    </header>
  );
}

function Dashboard() {
  const [view, setView] = useState("dashboard");
  const [gran, setGran] = useState("day");
  const [domain, setDomain] = useState("electricity");
  const [showPV, setShowPV] = useState(false);
  const [showCO2, setShowCO2] = useState(true);
  const [showEUR, setShowEUR] = useState(true);
  const [scenarios, setScenarios] = useState({ dishwasher: true, led: false, pv: false, wfh: true, hp: false });
  const [tab, setTab] = useState("benchmark");

  // Date range state. Default: last 30 days.
  const [dateRange, setDateRange] = useState(() => {
    const end = new Date(); end.setHours(0,0,0,0);
    const start = new Date(end); start.setDate(start.getDate() - 29);
    return { mode: "preset", presetId: "30d", start, end, label: "30 days" };
  });

  const toggle = (id) => setScenarios(s => ({ ...s, [id]: !s[id] }));

  // Synthetic simulator summary
  const simDelta = useMemo(() => {
    let kwh = 0, co2 = 0, eur = 0;
    if (scenarios.dishwasher) { kwh -= 22; co2 -= 4.1; eur -= 6.6; }
    if (scenarios.led) { kwh -= 48; co2 -= 9.0; eur -= 14.4; }
    if (scenarios.pv) { kwh -= 180; co2 -= 34; eur -= 54; }
    if (scenarios.wfh) { kwh += 12; co2 -= 18; eur += 3.6; } // transport offset
    if (scenarios.hp) { kwh += 160; co2 -= 92; eur += 48; }
    return { kwh, co2, eur };
  }, [scenarios]);

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa" }}>
      <Header view={view} setView={setView} />

      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "32px" }}>

        {/* Hero: three domains */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: "Montserrat", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600, marginBottom: 6 }}>Your carbon budget · April</div>
            <h1 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 600, fontSize: 28, letterSpacing: "0.06em", textTransform: "uppercase", color: "#171717" }}>
              128 <span style={{ fontFamily: "Hind Madurai", fontSize: 16, color: "#7a7a7a", letterSpacing: 0, textTransform: "none", fontWeight: 400 }}>kgCO₂ · 42% of Vienna avg</span>
            </h1>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Button variant="minimal" icon="activity" size="sm">Compare</Button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
          <DomainTile domain="electricity" value="284" unit="kWh" delta="−12% vs Mar" deltaTone="good"
                      active={domain === "electricity"} onClick={() => setDomain("electricity")} />
          <DomainTile domain="transport" value="86" unit="kgCO₂" delta="−24% vs Mar" deltaTone="good"
                      active={domain === "transport"} onClick={() => setDomain("transport")} />
          <DomainTile domain="heating" value="42" unit="kgCO₂" delta="+8% vs Mar" deltaTone="bad"
                      active={domain === "heating"} onClick={() => setDomain("heating")} />
        </div>

        {/* Grid signal */}
        <div style={{ marginBottom: 24 }}>
          <GridSignal state="green" carbon={87} price={42} hint="Austrian grid ≥80% renewable until 16:00. Good time to run heavy loads." />
        </div>

        {/* Chart card */}
        <Card
          eyebrow={domain === "electricity" ? "Electricity · measured" : domain === "transport" ? "Transport · estimated" : "Heating · estimated"}
          title="Consumption"
          actions={<>
            <Segmented value={gran} onChange={setGran} options={[
              { value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" },
            ]} />
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "Hind Madurai", fontSize: 12, color: "#525252" }}>
              <input type="checkbox" checked={showCO2} onChange={e => setShowCO2(e.target.checked)} style={{ accentColor: "#ff5c00" }} />
              CO₂
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "Hind Madurai", fontSize: 12, color: "#525252" }}>
              <input type="checkbox" checked={showEUR} onChange={e => setShowEUR(e.target.checked)} style={{ accentColor: "#245170" }} />
              €
            </label>
            {domain === "electricity" && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "Hind Madurai", fontSize: 12, color: "#525252" }}>
                <input type="checkbox" checked={showPV} onChange={e => setShowPV(e.target.checked)} style={{ accentColor: "#3d8283" }} />
                PV
              </label>
            )}
          </>}
          style={{ marginBottom: 24 }}
        >
          <ConsumptionChart granularity={gran} domain={domain} showPV={showPV} showCO2={showCO2} showEUR={showEUR}
                            rangeDays={dateRange.start && dateRange.end ? daysBetween(dateRange.start, dateRange.end) : 30} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 20, paddingTop: 20, borderTop: "1px solid #f5f5f5" }}>
            <BigStatCell label="Today" value="8.4" unit="kWh" note="−0.9 vs Mon avg" highlight />
            <BigStatCell label="Peak" value="2.1" unit="kW @19:30" />
            <BigStatCell label="Overnight base" value="148" unit="W" note="fridge + router + standby" />
            <BigStatCell label="This month" value="284" unit="kWh" note="On track for 295" />
          </div>
        </Card>

        {/* Two-column row */}
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, marginBottom: 24 }}>

          {/* Benchmark / what-if tabs */}
          <Card
            eyebrow="Context"
            title={tab === "benchmark" ? "Benchmark" : "What-if simulator"}
            actions={
              <Segmented value={tab} onChange={setTab} options={[
                { value: "benchmark", label: "Benchmark" }, { value: "simulator", label: "Simulator" },
              ]} />
            }>

            {tab === "benchmark" ? (
              <>
                <p style={{ fontFamily: "Hind Madurai", fontSize: 14, color: "#525252", margin: "0 0 18px" }}>
                  You used <b style={{ color: "#2e5758" }}>42% less</b> than a Vienna 2-person household this month. Median heating spike driven by April cold snap.
                </p>
                <BenchBar label="You"                width={42} value="284 kWh"      color="#3d8283" />
                <BenchBar label="Similar 2p"         width={72} value="484 kWh"      color="#c3b9c8" />
                <BenchBar label="Vienna median"      width={100} value="672 kWh"     color="#c3b9c8" />
                <BenchBar label="EU goal 2030"       width={55} value="372 kWh"      color="#245170" />
                <div style={{ marginTop: 18, padding: 14, background: "#f2fdfd", borderRadius: 8, display: "flex", alignItems: "center", gap: 12 }}>
                  <Icon name="leaf" size={18} stroke="#3d8283" />
                  <div style={{ fontFamily: "Hind Madurai", fontSize: 13, color: "#2e5758", flex: 1 }}>
                    At this trajectory, you're aligned with Vienna's 2040 climate neutrality target.
                  </div>
                  <Button variant="minimal" size="sm" iconRight="arrowRight">Read more</Button>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontFamily: "Hind Madurai", fontSize: 14, color: "#525252", margin: "0 0 18px" }}>
                  Pick changes you're considering. We'll project savings over the next 12 months.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <ScenarioRow id="dishwasher" checked={scenarios.dishwasher} onToggle={toggle}
                               name="Shift dishwasher to night" desc="Run after 22:00 on green-grid hours" />
                  <ScenarioRow id="led" checked={scenarios.led} onToggle={toggle}
                               name="Replace 12 halogens with LED" desc="Living room + kitchen" />
                  <ScenarioRow id="pv" checked={scenarios.pv} onToggle={toggle}
                               name="Install 5.2 kWp PV" desc="South roof, est. install Sep 2026" />
                  <ScenarioRow id="wfh" checked={scenarios.wfh} onToggle={toggle}
                               name="WFH 3 days/week" desc="Skip Westbahn commute Tue/Thu/Fri" />
                  <ScenarioRow id="hp" checked={scenarios.hp} onToggle={toggle}
                               name="Swap gas for heat pump" desc="Adds ~160 kWh/mo electricity" />
                </div>
                <div style={{ marginTop: 20, padding: "18px 20px", background: "#1a3738", borderRadius: 10, color: "#fff", display: "flex", gap: 24, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9bbcbc", fontWeight: 500, marginBottom: 4 }}>Annual electricity</div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 22, fontWeight: 600 }}>{simDelta.kwh > 0 ? "+" : ""}{simDelta.kwh} <span style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#9bbcbc" }}>kWh</span></div>
                  </div>
                  <div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9bbcbc", fontWeight: 500, marginBottom: 4 }}>Annual CO₂</div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 22, fontWeight: 600, color: simDelta.co2 <= 0 ? "#87e9ea" : "#ffac8a" }}>{simDelta.co2 > 0 ? "+" : ""}{simDelta.co2} <span style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#9bbcbc" }}>kg</span></div>
                  </div>
                  <div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9bbcbc", fontWeight: 500, marginBottom: 4 }}>Monthly bill</div>
                    <div style={{ fontFamily: "Montserrat", fontSize: 22, fontWeight: 600 }}>{simDelta.eur > 0 ? "+" : ""}{simDelta.eur.toFixed(1)} <span style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#9bbcbc" }}>€</span></div>
                  </div>
                  <div style={{ marginLeft: "auto", alignSelf: "center" }}>
                    <Button variant="primary" iconRight="arrowRight">Apply to plan</Button>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* Life events */}
          <Card eyebrow="Your story"
                title="Life events"
                actions={<Button variant="minimal" icon="plus" size="sm">Log event</Button>}>
            <div>
              <EventRow date="12 APR" domain="heating" title="Heating · season end" desc="Auto-detected from consumption drop. −38% gas estimate this week." />
              <EventRow date="02 APR" domain="electricity" title="PV installed · 5.2 kWp" desc="Generation overlay now active. 42° tilt, SSW azimuth." />
              <EventRow date="21 MAR" domain="life" title="WFH → 3 days/week" desc="Transport −18 kgCO₂/month projected." />
              <EventRow date="15 FEB" domain="electricity" title="New dishwasher · A+++" desc="Segmented before/after active." />
              <EventRow date="04 FEB" domain="provider" title="Provider · Wien Energie Optima" desc="Variable tariff. €0.28/kWh peak · €0.19/kWh off-peak." />
            </div>
          </Card>
        </div>

        {/* Provider + footer row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Card eyebrow="Provider" title="Wien Energie · Optima Float"
                actions={<Button variant="secondary" size="sm" iconRight="arrowRight">Change</Button>}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
              <Stat label="This month" value="€64.20" />
              <Stat label="vs last" value="−€11.40" tone="success" />
              <Stat label="Next bill" value="02 May" />
            </div>
            <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Badge tone="info" dot>Variable tariff</Badge>
              <Badge tone="success" dot>100% hydro mix</Badge>
              <Badge tone="brand">Grid-signal enabled</Badge>
            </div>
          </Card>

          <Card eyebrow="Smart meter" title="Wien Netze · Smart Meter"
                actions={<Badge tone="success" dot>Live · 15 min</Badge>}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
              <Stat label="Last reading" value="08:45" unit="just now" />
              <Stat label="Resolution" value="15 min" />
              <Stat label="Since" value="Jan 2025" />
            </div>
            <div style={{ marginTop: 14, fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a" }}>
              Data via Wien Netze consumer portal. Consented 12 Jan 2025.
            </div>
          </Card>
        </div>

      </main>
    </div>
  );
}

// Mount
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<Dashboard />);

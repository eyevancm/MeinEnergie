import { useState, useEffect, useRef } from "react";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, Filler,
} from "chart.js";
import { Chart } from "react-chartjs-2";
import { Card, Segmented, Select, Button } from "../components/primitives.jsx";
import { GridSignalBanner } from "../components/composites.jsx";
import { useConsumptionData } from "../hooks/useConsumptionData.js";

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, Filler
);

// ── Colours ──────────────────────────────────────────────────────
const C_KWH       = "rgba(148,163,184,0.65)";
const C_KWH_E     = "rgba(100,116,139,0.9)";
const C_KWH_NEG   = "rgba(68,157,158,0.25)";  // teal tint for days with negative-price hours
const C_MATCHED   = "rgba(16,185,129,0.65)";
const C_MATCHED_E = "rgba(5,150,105,0.9)";
const C_CO2       = "#e67e22";
const C_COST      = "#2563eb";
const C_PRICE     = "#9333ea";  // purple — day-ahead price (v2)

const RANGE_OPTIONS = {
  daily:   [{ days: 14, label: "14d" }, { days: 30, label: "30d" }, { days: 90, label: "90d" }],
  weekly:  [{ days: 56, label: "8w"  }, { days: 91, label: "13w" }, { days: 182, label: "26w" }],
  monthly: [{ days: 91, label: "3m"  }, { days: 182, label: "6m" }, { days: 365, label: "12m" }],
};

function fmtLabel(dateStr, gran) {
  if (gran === "weekly") return dateStr;
  if (gran === "monthly") {
    const [y, m] = dateStr.split("-");
    const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${names[parseInt(m) - 1]} '${y.slice(2)}`;
  }
  return new Date(dateStr).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// ── Consumption + Price chart ─────────────────────────────────────
function ConsumptionChart({ data, ceiling, cfe, prices, granularity }) {
  if (!data || data.length === 0) return (
    <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center", color: "#7a7a7a" }}>
      No consumption data
    </div>
  );

  const labels = data.map(d => fmtLabel(d.date, granularity));

  // Map actual CO₂ from ceiling (daily only)
  const co2ByDate = {};
  if (ceiling?.daily && granularity === "daily") {
    ceiling.daily.forEach(d => { co2ByDate[d.date] = d.actual_kg_co2; });
  }

  // CFE-matched kWh (rendered downward)
  const matchedByDate = {};
  if (cfe?.bucketed) cfe.bucketed.forEach(b => { matchedByDate[b.date] = b.matched_kwh; });

  // Aggregate day-ahead prices to daily avg EUR/MWh
  const avgPriceByDate = {};
  const negHoursByDate = {};
  if (prices?.hours) {
    const buckets = {};
    prices.hours.forEach(h => {
      const day = h.hour_utc.slice(0, 10);
      if (!buckets[day]) buckets[day] = { sum: 0, count: 0, neg: 0 };
      buckets[day].sum += h.eur_per_mwh;
      buckets[day].count += 1;
      if (h.is_negative) buckets[day].neg += 1;
    });
    Object.entries(buckets).forEach(([day, b]) => {
      avgPriceByDate[day] = b.sum / b.count;
      negHoursByDate[day] = b.neg;
    });
  }

  // Bar colour: tint if any negative-price hours that day
  const barColors = data.map(d => negHoursByDate[d.date] > 0 ? C_KWH_NEG : C_KWH);
  const barEdges  = data.map(d => negHoursByDate[d.date] > 0 ? "#449d9e" : C_KWH_E);

  const datasets = [
    {
      label: "kWh consumed",
      type: "bar",
      data: data.map(d => d.kwh),
      backgroundColor: barColors,
      borderColor: barEdges,
      borderWidth: 1,
      borderRadius: 3,
      yAxisID: "y",
      order: 4,
    },
    {
      label: cfe ? `kWh matched (grid ≥ ${cfe.cfe_threshold_pct}% renewable)` : "kWh matched",
      type: "bar",
      data: data.map(d => -(matchedByDate[d.date] ?? 0)),
      backgroundColor: C_MATCHED,
      borderColor: C_MATCHED_E,
      borderWidth: 1,
      borderRadius: 3,
      yAxisID: "y",
      order: 3,
    },
    {
      label: Object.keys(co2ByDate).length > 0 ? "kgCO₂ (actual)" : "kgCO₂",
      type: "line",
      data: Object.keys(co2ByDate).length > 0
        ? data.map(d => co2ByDate[d.date] ?? d.kg_co2)
        : data.map(d => d.kg_co2),
      borderColor: C_CO2,
      backgroundColor: C_CO2 + "22",
      borderWidth: 2,
      pointRadius: 2,
      tension: 0.3,
      fill: false,
      yAxisID: "y1",
      order: 2,
    },
    {
      label: "€ (energy)",
      type: "line",
      data: data.map(d => d.eur_arbeitspreis),
      borderColor: C_COST,
      backgroundColor: C_COST + "22",
      borderWidth: 2,
      pointRadius: 2,
      tension: 0.3,
      fill: false,
      yAxisID: "y1",
      order: 1,
    },
    ...(Object.keys(avgPriceByDate).length > 0 && granularity === "daily" ? [{
      label: "Avg day-ahead €/MWh",
      type: "line",
      data: data.map(d => avgPriceByDate[d.date] ?? null),
      borderColor: C_PRICE,
      backgroundColor: C_PRICE + "22",
      borderWidth: 1.5,
      borderDash: [4, 3],
      pointRadius: 0,
      tension: 0.3,
      fill: false,
      yAxisID: "y2",
      order: 0,
    }] : []),
  ];

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: true, position: "top", labels: { usePointStyle: true, padding: 14, font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: ctx => {
            const v = ctx.parsed.y;
            const lbl = ctx.dataset.label;
            if (lbl.startsWith("kWh consumed"))   return ` ${v.toFixed(2)} kWh`;
            if (lbl.startsWith("kWh matched"))     return ` ${Math.abs(v).toFixed(2)} kWh matched`;
            if (lbl.startsWith("kgCO₂"))           return ` ${v.toFixed(3)} kgCO₂`;
            if (lbl.startsWith("Avg day-ahead"))   return ` ${v.toFixed(1)} €/MWh`;
            return ` €${v?.toFixed(3) ?? "—"}`;
          },
          afterBody: (items) => {
            const date = items[0]?.label;
            const neg = data.find(d => fmtLabel(d.date, granularity) === date);
            if (neg && negHoursByDate[neg.date] > 0) {
              return [`⚡ ${negHoursByDate[neg.date]} negative-price hours`];
            }
            return [];
          },
        },
      },
    },
    scales: {
      x: { stacked: true },
      y: {
        stacked: true,
        position: "left",
        title: { display: true, text: "kWh (↑ consumed · ↓ matched)", font: { size: 11 } },
        ticks: { callback: v => Math.abs(v) },
      },
      y1: {
        beginAtZero: true,
        position: "right",
        title: { display: true, text: "kgCO₂ / €", font: { size: 11 } },
        grid: { drawOnChartArea: false },
      },
      ...(Object.keys(avgPriceByDate).length > 0 && granularity === "daily" ? {
        y2: {
          position: "right",
          title: { display: true, text: "€/MWh", font: { size: 11 }, color: C_PRICE },
          ticks: { color: C_PRICE },
          grid: { drawOnChartArea: false },
          offset: true,
        },
      } : {}),
    },
  };

  return (
    <div style={{ height: 300, position: "relative" }}>
      <Chart type="bar" data={{ labels, datasets }} options={options} />
    </div>
  );
}

// ── Summary stats row ─────────────────────────────────────────────
function SummaryStats({ data, ceiling, cfe, days }) {
  if (!data || data.length === 0) return null;

  const totalKwh = data.reduce((s, d) => s + d.kwh, 0);
  const dailyAvg = totalKwh / days;
  const hasCeiling = ceiling?.total_actual_kg_co2 != null;
  const actualCo2 = hasCeiling ? ceiling.total_actual_kg_co2 : data.reduce((s, d) => s + d.kg_co2, 0);

  const stats = [
    { label: `Total (${data.length} ${data.length === 1 ? "day" : "periods"})`, value: totalKwh.toFixed(1), unit: "kWh" },
    { label: "Daily average", value: dailyAvg.toFixed(2), unit: "kWh/day" },
    { label: "Annualised", value: Math.round(dailyAvg * 365).toLocaleString(), unit: "kWh/year" },
    { label: hasCeiling ? "CO₂ (actual)" : "CO₂ (est.)", value: actualCo2.toFixed ? actualCo2.toFixed(2) : actualCo2, unit: "kgCO₂" },
    ...(cfe ? [{ label: `CFE score (≥${cfe.cfe_threshold_pct}%)`, value: `${cfe.cfe_score}%`, unit: null }] : []),
    ...(hasCeiling ? [{
      label: "vs 152 g/kWh avg",
      value: `${ceiling.savings_vs_ceiling_kg >= 0 ? "−" : "+"}${Math.abs(ceiling.savings_vs_ceiling_kg)}`,
      unit: "kgCO₂",
      tone: ceiling.savings_vs_ceiling_kg >= 0 ? "success" : "danger",
    }] : []),
  ];

  return (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", padding: "16px 0 4px" }}>
      {stats.map(s => (
        <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 100 }}>
          <span style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", fontWeight: 600 }}>{s.label}</span>
          <span style={{
            fontFamily: "Montserrat", fontWeight: 600, fontSize: 20, fontVariantNumeric: "tabular-nums",
            color: s.tone === "success" ? "#2e5758" : s.tone === "danger" ? "#6c1e2d" : "#171717",
          }}>
            {s.value}
            {s.unit && <span style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", fontWeight: 400, marginLeft: 4 }}>{s.unit}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Benchmark card ────────────────────────────────────────────────
function BenchmarkCard({ benchmarks, days, granularity }) {
  if (!benchmarks) return null;
  const bm = benchmarks;
  const maxVal = Math.max(bm.actual_annual_kwh, bm.vienna_avg_kwh, bm.vienna_2040_target_kwh);
  const pct = v => Math.min(100, Math.round(v / maxVal * 100));

  const rows = [
    { label: "You", value: Math.round(bm.actual_annual_kwh), color: "#3d8283" },
    { label: "Vienna avg", value: bm.vienna_avg_kwh, color: "#a1a1a1" },
    { label: "2040 target", value: bm.vienna_2040_target_kwh, color: "#ed4200" },
  ];

  return (
    <Card title="How does your household compare?">
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        {[
          { label: `Your household`, value: Math.round(bm.actual_annual_kwh), note: `${bm.household_persons}-person, annualised`, highlight: true },
          { label: "Vienna average",  value: bm.vienna_avg_kwh.toLocaleString(), note: `${bm.household_persons}-person household` },
          { label: "2040 target",     value: bm.vienna_2040_target_kwh.toLocaleString(), note: "Smart City Wien estimate" },
        ].map(c => (
          <div key={c.label} style={{
            flex: "1 1 140px", padding: "12px 16px", borderRadius: 8,
            background: c.highlight ? "#f2fdfd" : "#fafafa",
            border: `1px solid ${c.highlight ? "#87e9ea" : "transparent"}`,
          }}>
            <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", marginBottom: 6 }}>{c.label}</div>
            <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 22, color: "#171717" }}>
              {c.value} <span style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", fontWeight: 400 }}>kWh/year</span>
            </div>
            <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 3 }}>{c.note}</div>
          </div>
        ))}
      </div>

      {rows.map(r => (
        <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <span style={{ width: 80, fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.10em", textTransform: "uppercase", color: "#525252", fontWeight: 500 }}>{r.label}</span>
          <div style={{ flex: 1, height: 8, background: "#e5e5e5", borderRadius: 4, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct(r.value)}%`, background: r.color, borderRadius: 4, transition: "width 400ms ease" }} />
          </div>
          <span style={{ width: 90, textAlign: "right", fontFamily: "ui-monospace, Menlo, monospace", color: "#525252", fontSize: 11 }}>{r.value.toLocaleString()} kWh</span>
        </div>
      ))}

      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        {[
          { label: `vs Vienna avg: ${bm.vs_avg_pct > 0 ? "+" : ""}${bm.vs_avg_pct}%`, good: bm.vs_avg_pct <= 0 },
          { label: `vs 2040 target: ${bm.vs_target_pct > 0 ? "+" : ""}${bm.vs_target_pct}%`, good: bm.vs_target_pct <= 0 },
        ].map(d => (
          <span key={d.label} style={{
            fontFamily: "Montserrat", fontWeight: 600, fontSize: 10, letterSpacing: "0.10em",
            padding: "4px 10px", borderRadius: 4,
            background: d.good ? "#d9f9f9" : "#f8e3e5",
            color: d.good ? "#2e5758" : "#6c1e2d",
          }}>{d.label}</span>
        ))}
      </div>

      <p style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 12, lineHeight: 1.5 }}>
        Vienna average based on E-Control Austria reference values, adjusted −15% for Vienna apartment density and district heating.
        2040 target estimated from Smart City Wien climate neutrality strategy.
      </p>
    </Card>
  );
}

// ── Cost card ─────────────────────────────────────────────────────
function CostCard({ cost, providers, providerId, onProviderChange }) {
  if (!cost) return null;
  const apPct = Math.round(cost.arbeitspreis_eur / cost.provider_bill_eur * 100);

  return (
    <Card
      title="Provider bill estimate"
      actions={providers?.length > 0 && (
        <Select
          value={providerId ?? ""}
          onChange={onProviderChange}
          options={providers.map(p => ({ value: p.id, label: p.name }))}
        />
      )}
    >
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
        {[
          { label: `${cost.provider_name || "Default"} (${cost.days} days)`, value: `€${cost.provider_bill_eur.toFixed(2)}`, note: "Arbeitspreis + Grundpreis", highlight: true },
          { label: "Arbeitspreis", value: `€${cost.arbeitspreis_eur.toFixed(2)}`, note: `${cost.tariff_cent_per_kwh} ct/kWh × ${cost.total_kwh.toFixed(1)} kWh` },
          { label: "Grundpreis (pro-rated)", value: `€${cost.grundpreis_eur.toFixed(2)}`, note: `€${cost.grundpreis_eur_per_year}/year` },
        ].map(c => (
          <div key={c.label} style={{
            flex: "1 1 140px", padding: "12px 16px", borderRadius: 8,
            background: c.highlight ? "#f2fdfd" : "#fafafa",
            border: `1px solid ${c.highlight ? "#87e9ea" : "transparent"}`,
          }}>
            <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", marginBottom: 6 }}>{c.label}</div>
            <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 22, color: "#171717" }}>{c.value}</div>
            <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 3 }}>{c.note}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
        <span style={{ width: 50, fontFamily: "Montserrat", fontSize: 10, letterSpacing: "0.10em", textTransform: "uppercase", color: "#525252" }}>Split</span>
        <div style={{ flex: 1, height: 8, background: "#e5e5e5", borderRadius: 4, overflow: "hidden", display: "flex" }}>
          <div style={{ width: `${apPct}%`, background: "#3d8283", borderRadius: "4px 0 0 4px" }} />
          <div style={{ flex: 1, background: "#a1a1a1", borderRadius: "0 4px 4px 0" }} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginBottom: 12 }}>
        <span>Arbeitspreis {apPct}%</span>
        <span>Grundpreis {100 - apPct}%</span>
      </div>

      <p style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", lineHeight: 1.5 }}>
        Gross amounts (incl. 6% Gebrauchsabgabe + 20% USt.) as per contract.
        Excludes Netzentgelt and electricity tax (1.5 ct/kWh).
      </p>
    </Card>
  );
}

// ── What-if simulator ─────────────────────────────────────────────
function SimulatorCard({ days }) {
  const [scenarios, setScenarios] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetch("/api/simulator/scenarios").then(r => r.json()).then(setScenarios).catch(() => {});
  }, []);

  const toggle = id => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const run = async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/simulator/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, scenario_ids: [...selected] }),
      });
      setResult(await res.json());
    } finally {
      setRunning(false);
    }
  };

  if (!scenarios) return null;

  return (
    <Card title="What-if simulator">
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
        {scenarios.map(s => (
          <label key={s.id} style={{
            display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
            background: selected.has(s.id) ? "#f2fdfd" : "#fafafa",
            border: `1px solid ${selected.has(s.id) ? "#87e9ea" : "transparent"}`,
            borderRadius: 8, cursor: "pointer",
          }}>
            <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)}
              style={{ accentColor: "#3d8283", margin: 0 }} />
            <div>
              <div style={{ fontFamily: "Hind Madurai", fontSize: 14, fontWeight: 600, color: "#171717" }}>{s.name}</div>
              <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 1 }}>{s.description}</div>
            </div>
          </label>
        ))}
      </div>

      <Button onClick={run} disabled={selected.size === 0 || running} size="sm">
        {running ? "Running…" : "Run simulation"}
      </Button>

      {result && (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
            {[
              { label: "Total reduction", value: `${result.reduction_pct}%`, note: `${result.saved_kwh} kWh over ${result.days} days`, highlight: true },
              { label: "Annual savings", value: `${result.annual_saved_kwh} kWh`, note: `${result.annual_saved_kg_co2} kgCO₂ · €${result.annual_saved_eur}` },
              { label: "Projected", value: `${result.projected_kwh} kWh`, note: `vs ${result.actual_kwh} kWh actual` },
            ].map(c => (
              <div key={c.label} style={{
                flex: "1 1 130px", padding: "10px 14px", borderRadius: 8,
                background: c.highlight ? "#f2fdfd" : "#fafafa",
                border: `1px solid ${c.highlight ? "#87e9ea" : "transparent"}`,
              }}>
                <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a", marginBottom: 4 }}>{c.label}</div>
                <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 18, color: "#171717" }}>{c.value}</div>
                <div style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 2 }}>{c.note}</div>
              </div>
            ))}
          </div>
          {result.scenarios_applied?.map(s => (
            <div key={s.name} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0",
              borderBottom: "1px solid #f0f0f0", fontFamily: "Hind Madurai", fontSize: 13 }}>
              <span style={{ color: "#525252" }}>{s.name}</span>
              <span style={{ color: "#2e5758", fontWeight: 600 }}>
                {s.kwh_saved.toFixed(1)} kWh
                <span style={{ color: "#7a7a7a", fontWeight: 400, marginLeft: 6 }}>
                  ({s.kg_co2_saved} kgCO₂ · €{s.eur_saved})
                </span>
              </span>
            </div>
          ))}
          <p style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 10, lineHeight: 1.5 }}>
            Savings are modelled estimates. Annual figures are extrapolated from the {result.days}-day period.
          </p>
        </div>
      )}
    </Card>
  );
}

// ── Negative-price stat ───────────────────────────────────────────
function NegativePriceStat({ prices }) {
  if (!prices?.summary) return null;
  const s = prices.summary;
  return (
    <Card eyebrow="Day-ahead prices · selected period">
      <div data-testid="negative-hours-stat" style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
        {[
          { label: "Negative-price hours", value: s.negative_hours_count },
          { label: "% of hours", value: `${s.negative_hours_pct}%` },
          { label: "Avg €/MWh", value: s.avg_eur_per_mwh?.toFixed(1) ?? "—" },
          { label: "Min €/MWh", value: s.min_eur_per_mwh?.toFixed(1) ?? "—" },
        ].map(st => (
          <div key={st.label}>
            <div style={{ fontFamily: "Montserrat", fontWeight: 600, fontSize: 24, color: st.value < 0 ? "#449d9e" : "#171717" }}>
              {st.value}
            </div>
            <div style={{ fontFamily: "Montserrat", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a7a7a" }}>
              {st.label}
            </div>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 10, lineHeight: 1.5 }}>
        Teal-tinted bars show days with negative wholesale prices — hours when excess renewable generation
        causes the AT bidding zone price to drop below zero.
      </p>
    </Card>
  );
}

// ── Main Dashboard view ───────────────────────────────────────────
export default function Dashboard() {
  const [granularity, setGranularity] = useState("daily");
  const [days, setDays] = useState(14);
  const [cfeThreshold, setCfeThreshold] = useState(80);
  const [providerId, setProviderId] = useState(null);
  const [providers, setProviders] = useState([]);
  const [signal, setSignal] = useState(null);

  const { data, ceiling, cfe, benchmarks, cost, prices, loading } =
    useConsumptionData({ days, granularity, cfeThreshold, providerId });

  // Load providers and grid signal once
  useEffect(() => {
    fetch("/api/providers").then(r => r.json()).then(ps => {
      setProviders(ps);
      const def = ps.find(p => p.is_default) || ps[0];
      if (def) setProviderId(def.id);
    }).catch(() => {});
    fetch("/api/grid-signal?days=1").then(r => r.json()).then(setSignal).catch(() => {});
  }, []);

  const rangeOptions = RANGE_OPTIONS[granularity];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <h1 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 700, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase", color: "#171717" }}>
        Dashboard
      </h1>

      {signal?.current && (
        <GridSignalBanner
          signal={signal.current.signal}
          carbon={signal.current.gco2_per_kwh != null ? Math.round(signal.current.gco2_per_kwh) : undefined}
          price={signal.current.eur_per_mwh != null ? Math.round(signal.current.eur_per_mwh) : undefined}
          hint={{
            green: "Clean energy window — good time to run appliances",
            amber: "Mixed grid — moderate carbon and price",
            red:   "Peak fossil hours — consider deferring high loads",
          }[signal.current.signal]}
        />
      )}

      <Card
        title="Consumption & clean energy match"
        actions={
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <Segmented
              options={[{ value: "daily", label: "Day" }, { value: "weekly", label: "Week" }, { value: "monthly", label: "Month" }]}
              value={granularity}
              onChange={g => { setGranularity(g); setDays(RANGE_OPTIONS[g][0].days); }}
            />
            <div style={{ display: "inline-flex", gap: 4 }}>
              {rangeOptions.map(o => (
                <button key={o.days} onClick={() => setDays(o.days)} style={{
                  fontFamily: "Montserrat", fontWeight: 600, fontSize: 11, letterSpacing: "0.08em",
                  textTransform: "uppercase", padding: "6px 10px", borderRadius: 5,
                  border: "1px solid #d4d4d4", cursor: "pointer",
                  background: days === o.days ? "#3d8283" : "#fff",
                  color: days === o.days ? "#fff" : "#525252",
                }}>{o.label}</button>
              ))}
            </div>
            <Select
              label="CFE ≥"
              value={String(cfeThreshold)}
              onChange={v => setCfeThreshold(parseInt(v))}
              options={[50, 60, 70, 80, 90].map(v => ({ value: String(v), label: `${v}%` }))}
            />
          </div>
        }
      >
        {loading
          ? <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "#7a7a7a" }}>Loading…</div>
          : <ConsumptionChart data={data} ceiling={ceiling} cfe={cfe} prices={prices} granularity={granularity} />
        }
        <SummaryStats data={data} ceiling={ceiling} cfe={cfe} days={days} />
        {cfe && (
          <p style={{ fontFamily: "Hind Madurai", fontSize: 12, color: "#7a7a7a", marginTop: 8, lineHeight: 1.5 }}>
            Down-bars show kWh consumed during hours when the Austrian grid was ≥{cfe.cfe_threshold_pct}% renewable.
            24/7 Carbon-Free Energy matching evaluates physical alignment between consumption and renewable generation,
            hour by hour — unlike Guarantees of Origin, which can be traded across time and borders.
          </p>
        )}
      </Card>

      <NegativePriceStat prices={prices} />
      <BenchmarkCard benchmarks={benchmarks} days={days} granularity={granularity} />
      <CostCard cost={cost} providers={providers} providerId={providerId} onProviderChange={setProviderId} />
      <SimulatorCard days={days} />
    </div>
  );
}

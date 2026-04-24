import { useEffect, useState } from "react";
import { Card } from "../components/primitives.jsx";
import { DomainTile, BenchBar } from "../components/composites.jsx";

export default function CarbonBudget() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/emissions/total")
      .then(r => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return <p style={{ color: "#7a7a7a" }}>Loading…</p>;

  const viennaPct = Math.min(100, (data.total_kg_co2 / 2100) * 100);
  const targetPct = Math.min(100, (data.total_kg_co2 / 4000) * 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <h1 style={{ margin: 0, fontFamily: "Montserrat", fontWeight: 700, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase", color: "#171717" }}>
        Carbon Budget
      </h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <DomainTile domain="electricity" value={Math.round(data.electricity.kg_co2)} unit="kgCO₂" source={data.electricity.source} />
        <DomainTile domain="transport"   value={Math.round(data.transport.kg_co2)}   unit="kgCO₂" source={data.transport.source} />
        <DomainTile domain="heating"     value={Math.round(data.heating.kg_co2)}     unit="kgCO₂" source={data.heating.source} />
      </div>

      <Card title="Benchmarks" eyebrow={`Total: ${Math.round(data.total_kg_co2).toLocaleString()} kgCO₂/year`}>
        <BenchBar
          label="vienna"
          width={viennaPct}
          value={`${Math.abs(Math.round(data.benchmarks.vs_vienna_pct))}% ${data.benchmarks.vs_vienna_pct < 0 ? "below avg" : "above avg"}`}
          color="#3d8283"
        />
        <BenchBar
          label="2040"
          width={targetPct}
          value={`${Math.round(data.benchmarks.vs_2040_pct)}% above target`}
          color="#ed4200"
        />
      </Card>
    </div>
  );
}

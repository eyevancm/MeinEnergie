// MeinEnergie — main dashboard logic

// Range presets per granularity
const RANGE_OPTIONS = {
  daily:   [{ days: 14, label: "14d" }, { days: 30, label: "30d" }, { days: 90, label: "90d" }],
  weekly:  [{ days: 56, label: "8w" }, { days: 91, label: "13w" }, { days: 182, label: "26w" }],
  monthly: [{ days: 91, label: "3m" }, { days: 182, label: "6m" }, { days: 365, label: "12m" }],
};

let chart = null;
let simChart = null;
let activeGranularity = "daily";
let activeDays = 14;
let cachedData = null;
let cachedCFE = null;

// Palette (kept here so it's easy to tweak later)
const COLOR_BAR_KWH       = "rgba(148,163,184,0.65)"; // neutral grey (consumption)
const COLOR_BAR_KWH_EDGE  = "rgba(100,116,139,0.9)";
const COLOR_BAR_MATCHED   = "rgba(16,185,129,0.65)"; // cold green (CFE-matched)
const COLOR_BAR_MATCHED_E = "rgba(5,150,105,0.9)";
const COLOR_LINE_CO2      = "#e67e22";               // warm orange
const COLOR_LINE_COST     = "#2563eb";               // cold blue


// ── Data fetching ────────────────────────────────────────────────

async function apiFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) el.innerHTML = `<div class="card-error">${message}</div>`;
}

function showLoading(elementId) {
  const el = document.getElementById(elementId);
  if (el) el.innerHTML = `<div class="benchmark-loading">Loading…</div>`;
}

async function fetchConsumption(days, granularity) {
  return apiFetch(`/api/consumption?days=${days}&granularity=${granularity}`);
}

async function fetchBenchmarks(days) {
  return apiFetch(`/api/benchmarks?days=${days}`);
}

async function fetchCost(days, providerId) {
  const qs = providerId ? `&provider_id=${encodeURIComponent(providerId)}` : "";
  return apiFetch(`/api/cost?days=${days}${qs}`);
}

async function fetchProviders() {
  return apiFetch("/api/providers");
}

let cachedProviders = null;
let activeProviderId = null;
let defaultProvider = null;

async function fetchCeiling(days) {
  return apiFetch(`/api/carbon/ceiling?days=${days}`);
}

async function fetchCFE(days, threshold, granularity) {
  return apiFetch(`/api/carbon/cfe-score?days=${days}&threshold=${threshold}&granularity=${granularity}`);
}


// ── Chart ────────────────────────────────────────────────────────

function formatLabel(dateStr, granularity) {
  if (granularity === "weekly") {
    return dateStr;  // "2026-W11"
  }
  if (granularity === "monthly") {
    const [y, m] = dateStr.split("-");
    const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${names[parseInt(m) - 1]} ${y.slice(2)}`;
  }
  // daily
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function buildChart(data, ceiling, cfe) {
  const labels = data.map(d => formatLabel(d.date, activeGranularity));

  // Build actual CO₂ data from ceiling (daily only), keyed by date
  const actualCo2ByDate = {};
  if (ceiling && activeGranularity === "daily") {
    ceiling.daily.forEach(d => { actualCo2ByDate[d.date] = d.actual_kg_co2; });
  }
  const hasActualCo2 = Object.keys(actualCo2ByDate).length > 0;

  // CFE-matched kWh per bucket, aligned to data.date
  const matchedByDate = {};
  if (cfe && cfe.bucketed) {
    cfe.bucketed.forEach(b => { matchedByDate[b.date] = b.matched_kwh; });
  }
  const matchedData = data.map(d => -(matchedByDate[d.date] ?? 0));
  const thresholdPct = cfe ? cfe.cfe_threshold_pct : null;

  const datasets = [
    {
      label: "kWh consumed",
      data: data.map(d => d.kwh),
      backgroundColor: COLOR_BAR_KWH,
      borderColor: COLOR_BAR_KWH_EDGE,
      borderWidth: 1,
      borderRadius: 3,
      yAxisID: "y",
      order: 3,
    },
    {
      label: thresholdPct != null ? `kWh matched (grid ≥ ${thresholdPct}% renewable)` : "kWh matched",
      data: matchedData,
      backgroundColor: COLOR_BAR_MATCHED,
      borderColor: COLOR_BAR_MATCHED_E,
      borderWidth: 1,
      borderRadius: 3,
      yAxisID: "y",
      order: 2,
    },
    {
      label: hasActualCo2 ? "kgCO₂ (actual)" : "kgCO₂",
      data: hasActualCo2
        ? data.map(d => actualCo2ByDate[d.date] ?? d.kg_co2)
        : data.map(d => d.kg_co2),
      type: "line",
      borderColor: COLOR_LINE_CO2,
      backgroundColor: COLOR_LINE_CO2 + "22",
      borderWidth: 2,
      pointRadius: 2,
      tension: 0.3,
      fill: false,
      yAxisID: "y1",
      order: 1,
    },
    {
      label: "€ (energy)",
      data: data.map(d => d.eur_arbeitspreis),
      type: "line",
      borderColor: COLOR_LINE_COST,
      backgroundColor: COLOR_LINE_COST + "22",
      borderWidth: 2,
      pointRadius: 2,
      tension: 0.3,
      fill: false,
      yAxisID: "y1",
      order: 0,
    },
  ];


  const ctx = document.getElementById("consumptionChart").getContext("2d");
  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "bar",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: { usePointStyle: true, padding: 16, font: { size: 12 } },
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.parsed.y;
              const lbl = ctx.dataset.label;
              if (lbl.startsWith("kWh consumed")) return ` ${v.toFixed(2)} kWh`;
              if (lbl.startsWith("kWh matched")) return ` ${Math.abs(v).toFixed(2)} kWh matched`;
              if (lbl.startsWith("kgCO₂")) return ` ${v.toFixed(3)} kgCO₂`;
              return ` €${v.toFixed(3)}`;
            }
          }
        }
      },
      scales: {
        x: { stacked: true },
        y: {
          stacked: true,
          position: "left",
          title: { display: true, text: "kWh (↑ consumed · ↓ matched)" },
          ticks: { callback: v => Math.abs(v) },
        },
        y1: {
          beginAtZero: true,
          position: "right",
          title: { display: true, text: "kgCO₂ / €" },
          grid: { drawOnChartArea: false },
        },
      }
    }
  });
}


// ── Summary stats ────────────────────────────────────────────────

function buildSummary(data, ceiling, cfe) {
  const totalKwh = data.reduce((s, d) => s + d.kwh, 0);
  const periods  = data.length;
  const periodLabel = activeGranularity === "weekly" ? "weeks"
                    : activeGranularity === "monthly" ? "months"
                    : "days";

  const daySpan = activeDays;
  const dailyAvg = totalKwh / daySpan;

  // Use actual CO₂ from ceiling when available, else static
  const hasCeiling = ceiling && ceiling.total_actual_kg_co2 != null;
  const actualCo2 = hasCeiling ? ceiling.total_actual_kg_co2 : data.reduce((s, d) => s + d.kg_co2, 0);
  const co2Label = hasCeiling ? "CO₂ (actual)" : "CO₂ (est.)";

  let co2CompareHtml = "";
  if (hasCeiling) {
    const saved = ceiling.savings_vs_ceiling_kg;
    const cls = saved >= 0 ? "good" : "bad";
    co2CompareHtml = `
    <div class="stat">
      <span class="stat-label">vs 152 g/kWh avg</span>
      <span class="stat-value"><span class="bm-delta ${cls}" style="font-size:0.85rem;margin:0;padding:0.2rem 0.5rem">${saved >= 0 ? "−" : "+"}${Math.abs(saved)} <span class="stat-unit">kgCO₂</span></span></span>
    </div>`;
  }

  let cfeHtml = "";
  let cfeCleanestHtml = "";
  if (cfe) {
    const scoreClass = cfe.cfe_score >= 80 ? "good" : cfe.cfe_score >= 50 ? "" : "bad";
    cfeHtml = `
    <div class="stat">
      <span class="stat-label">CFE score (≥${cfe.cfe_threshold_pct}%)</span>
      <span class="stat-value"><span class="bm-delta ${scoreClass}" style="font-size:0.85rem;margin:0;padding:0.2rem 0.5rem">${cfe.cfe_score}%</span></span>
    </div>`;
    cfeCleanestHtml = `
    <div class="stat">
      <span class="stat-label">Cleanest · dirtiest hour</span>
      <span class="stat-value">${cfe.cleanest_hour} <span class="stat-unit">· ${cfe.dirtiest_hour}</span></span>
    </div>`;
  }

  document.getElementById("summary").innerHTML = `
    <div class="stat">
      <span class="stat-label">Total (${periods} ${periodLabel})</span>
      <span class="stat-value">${totalKwh.toFixed(1)} <span class="stat-unit">kWh</span></span>
    </div>
    <div class="stat">
      <span class="stat-label">Daily average</span>
      <span class="stat-value">${dailyAvg.toFixed(2)} <span class="stat-unit">kWh/day</span></span>
    </div>
    <div class="stat">
      <span class="stat-label">Annualised</span>
      <span class="stat-value">${Math.round(dailyAvg * 365)} <span class="stat-unit">kWh/year</span></span>
    </div>
    <div class="stat">
      <span class="stat-label">${co2Label}</span>
      <span class="stat-value">${actualCo2.toFixed ? actualCo2.toFixed(2) : actualCo2} <span class="stat-unit">kgCO₂</span></span>
    </div>
    ${co2CompareHtml}
    ${cfeHtml}
    ${cfeCleanestHtml}
  `;

  const disclaimer = document.getElementById("cfeDisclaimer");
  if (disclaimer) {
    if (cfe) {
      disclaimer.textContent =
        `Down-bars show kWh consumed during hours when the Austrian grid was ≥${cfe.cfe_threshold_pct}% renewable. ` +
        `24/7 Carbon-Free Energy matching evaluates physical alignment between consumption and renewable generation, ` +
        `hour by hour — unlike Guarantees of Origin, which can be traded across time and borders.`;
    } else {
      disclaimer.textContent = "";
    }
  }
}


// ── Cost breakdown panel ──────────────────────────────────────────

function buildCostPanel(cost, compareWith) {
  const apPct = Math.round(cost.arbeitspreis_eur / cost.provider_bill_eur * 100);
  const gpPct = 100 - apPct;

  let deltaHtml = "";
  if (compareWith && compareWith.provider_bill_eur != null && compareWith.provider_id !== cost.provider_id) {
    const diff = cost.provider_bill_eur - compareWith.provider_bill_eur;
    const cls = diff <= 0 ? "good" : "bad";
    const sign = diff <= 0 ? "−" : "+";
    const annual = diff / Math.max(cost.days, 1) * 365;
    deltaHtml = `<div class="bm-cell-note" style="margin-top:0.4rem">
      <span class="bm-delta ${cls}" style="font-size:0.82rem">${sign}&euro;${Math.abs(diff).toFixed(2)} vs ${compareWith.provider_name || "default"} (${sign}&euro;${Math.abs(annual).toFixed(0)}/year)</span>
    </div>`;
  }

  const providerLabel = cost.provider_name || "Default tariff";

  document.getElementById("costContent").innerHTML = `
    <div class="benchmark-grid">
      <div class="bm-cell highlight">
        <div class="bm-cell-label">${providerLabel} (${cost.days} days)</div>
        <div class="bm-cell-value">&euro;${cost.provider_bill_eur.toFixed(2)}</div>
        <div class="bm-cell-note">Arbeitspreis + Grundpreis</div>
        ${deltaHtml}
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Arbeitspreis</div>
        <div class="bm-cell-value">&euro;${cost.arbeitspreis_eur.toFixed(2)}</div>
        <div class="bm-cell-note">${cost.tariff_cent_per_kwh} ct/kWh &times; ${cost.total_kwh.toFixed(1)} kWh</div>
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Grundpreis (pro-rated)</div>
        <div class="bm-cell-value">&euro;${cost.grundpreis_eur.toFixed(2)}</div>
        <div class="bm-cell-note">&euro;${cost.grundpreis_eur_per_year}/year &divide; ${cost.days} days</div>
      </div>
    </div>
    <div class="bm-bar-wrap">
      <div class="bm-bar-row">
        <span class="bm-bar-label">Split</span>
        <div class="bm-bar-track">
          <div class="bm-bar-fill you" style="width:${apPct}%; border-radius:4px 0 0 4px"></div>
          <div class="bm-bar-fill avg" style="width:${gpPct}%; border-radius:0 4px 4px 0"></div>
        </div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.82rem; color:#666; margin-top:0.25rem">
        <span>Arbeitspreis ${apPct}%</span>
        <span>Grundpreis ${gpPct}%</span>
      </div>
    </div>
    <p class="bm-disclaimer">
      Gross amounts (inkl. 6% Gebrauchsabgabe + 20% USt.) as per contract.
      Excludes Netzentgelt (Wiener Netze) and electricity tax (1.5 ct/kWh).
      Annualised Grundpreis: &euro;${cost.grundpreis_eur_per_year}/year.
    </p>
  `;
}


// ── Benchmark panel ───────────────────────────────────────────────

function buildBenchmarks(bm) {
  const maxVal = Math.max(bm.actual_annual_kwh, bm.vienna_avg_kwh, bm.vienna_2040_target_kwh);
  const pct = v => Math.round(v / maxVal * 100);

  const deltaAvg    = bm.vs_avg_pct;
  const deltaTarget = bm.vs_target_pct;
  const avgClass    = deltaAvg    <= 0 ? "good" : "bad";
  const targetClass = deltaTarget <= 0 ? "good" : "bad";
  const avgSign     = deltaAvg    > 0 ? "+" : "";
  const targetSign  = deltaTarget > 0 ? "+" : "";

  const periodNote = activeGranularity === "weekly"
    ? `based on last ${Math.round(activeDays / 7)} weeks`
    : activeGranularity === "monthly"
      ? `based on last ${Math.round(activeDays / 30)} months`
      : `based on last ${activeDays} days`;

  document.getElementById("benchmarkContent").innerHTML = `
    <div class="benchmark-grid">
      <div class="bm-cell highlight">
        <div class="bm-cell-label">Your household — ${periodNote}</div>
        <div class="bm-cell-value">${Math.round(bm.actual_annual_kwh)} <span class="bm-cell-unit">kWh/year</span></div>
        <div class="bm-cell-note">${bm.household_persons}-person household, annualised</div>
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Vienna average</div>
        <div class="bm-cell-value">${bm.vienna_avg_kwh.toLocaleString()} <span class="bm-cell-unit">kWh/year</span></div>
        <div class="bm-cell-note">${bm.household_persons}-person household</div>
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Vienna 2040 target</div>
        <div class="bm-cell-value">${bm.vienna_2040_target_kwh.toLocaleString()} <span class="bm-cell-unit">kWh/year</span></div>
        <div class="bm-cell-note">Estimated, see note below</div>
      </div>
    </div>

    <div class="bm-bar-wrap">
      <div class="bm-bar-row">
        <span class="bm-bar-label">You</span>
        <div class="bm-bar-track"><div class="bm-bar-fill you" style="width:${pct(bm.actual_annual_kwh)}%"></div></div>
        <span class="bm-bar-val">${Math.round(bm.actual_annual_kwh)} kWh</span>
      </div>
      <div class="bm-bar-row">
        <span class="bm-bar-label">Vienna avg</span>
        <div class="bm-bar-track"><div class="bm-bar-fill avg" style="width:${pct(bm.vienna_avg_kwh)}%"></div></div>
        <span class="bm-bar-val">${bm.vienna_avg_kwh} kWh</span>
      </div>
      <div class="bm-bar-row">
        <span class="bm-bar-label">2040 target</span>
        <div class="bm-bar-track"><div class="bm-bar-fill target" style="width:${pct(bm.vienna_2040_target_kwh)}%"></div></div>
        <span class="bm-bar-val">${bm.vienna_2040_target_kwh} kWh</span>
      </div>
    </div>

    <div>
      <span class="bm-delta ${avgClass}">vs Vienna average: ${avgSign}${deltaAvg}%</span>
      <span class="bm-delta ${targetClass}" style="margin-left:0.5rem">vs 2040 target: ${targetSign}${deltaTarget}%</span>
    </div>

    <p class="bm-disclaimer">
      Vienna average: E-Control Austria reference values, adjusted &minus;15% for Vienna (apartment density, district heating).
      2040 target: estimated based on Smart City Wien climate neutrality strategy &mdash; not an officially published per-household figure.
      CO&#8322; factor: 152 gCO&#8322;eq/kWh (Umweltbundesamt, 2023, location-based).
      Cost: Arbeitspreis only (energy component, excl. network fees &amp; taxes).
    </p>
  `;
}


// ── What-if simulator ────────────────────────────────────────────

async function loadScenarios() {
  try {
    const scenarios = await apiFetch("/api/simulator/scenarios");
    const container = document.getElementById("scenarioList");

    container.innerHTML = scenarios.map(s => `
      <label class="scenario-item" data-id="${s.id}">
        <input type="checkbox" value="${s.id}">
        <div>
          <div class="scenario-name">${s.name}</div>
          <div class="scenario-desc">${s.description}</div>
        </div>
      </label>
    `).join("") + `<button class="sim-run-btn" id="simRunBtn" disabled>Run simulation</button>`;

    container.querySelectorAll("input[type=checkbox]").forEach(cb => {
      cb.addEventListener("change", () => {
        const any = container.querySelector("input:checked");
        document.getElementById("simRunBtn").disabled = !any;
        container.querySelectorAll(".scenario-item").forEach(item => {
          const checked = item.querySelector("input").checked;
          item.classList.toggle("selected", checked);
        });
      });
    });

    document.getElementById("simRunBtn").addEventListener("click", runSimulation);
  } catch (e) {
    showError("scenarioList", "Failed to load scenarios.");
    console.error("Scenarios fetch failed:", e);
  }
}

async function runSimulation() {
  const checkboxes = document.querySelectorAll("#scenarioList input:checked");
  const ids = Array.from(checkboxes).map(cb => cb.value);
  if (ids.length === 0) return;

  const btn = document.getElementById("simRunBtn");
  btn.disabled = true;
  btn.textContent = "Running…";

  try {
    const res = await fetch("/api/simulator/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days: activeDays, scenario_ids: ids }),
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const result = await res.json();

    buildSimChart(result);
    buildSimPanel(result);
    document.getElementById("simResults").style.display = "block";
  } catch (e) {
    showError("simContent", "Simulation failed.");
    document.getElementById("simResults").style.display = "block";
    console.error("Simulation failed:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Run simulation";
  }
}

function buildSimChart(sim) {
  const labels = sim.daily_comparison.map(d => {
    const date = new Date(d.date);
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  });

  const ctx = document.getElementById("simChart").getContext("2d");
  if (simChart) simChart.destroy();

  simChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Actual kWh",
          data: sim.daily_comparison.map(d => d.actual_kwh),
          borderColor: "#1e3a8a",
          backgroundColor: "#1e3a8a",
          borderWidth: 2.5,
          cubicInterpolationMode: "monotone",
          tension: 0.4,
          pointRadius: 2,
          pointHoverRadius: 4,
          fill: false,
        },
        {
          label: "Projected kWh",
          data: sim.daily_comparison.map(d => d.projected_kwh),
          borderColor: "#047857",
          backgroundColor: "#047857",
          borderWidth: 2.5,
          cubicInterpolationMode: "monotone",
          tension: 0.4,
          pointRadius: 2,
          pointHoverRadius: 4,
          fill: false,
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: { usePointStyle: true, padding: 16, font: { size: 12 } },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: "kWh" },
        },
      }
    }
  });
}

function buildSimPanel(sim) {
  const scenarioRows = sim.scenarios_applied.map(s => `
    <div class="sim-savings-row">
      <span class="sim-savings-label">${s.name}</span>
      <span class="sim-savings-val">${s.kwh_saved.toFixed(1)} kWh</span>
      <span style="color:#888;margin-left:0.3rem">(${s.kg_co2_saved} kgCO₂ · &euro;${s.eur_saved})</span>
    </div>
  `).join("");

  document.getElementById("simContent").innerHTML = `
    <div class="benchmark-grid" style="margin-top:1rem">
      <div class="bm-cell highlight">
        <div class="bm-cell-label">Total reduction</div>
        <div class="bm-cell-value">${sim.reduction_pct}%</div>
        <div class="bm-cell-note">${sim.saved_kwh} kWh over ${sim.days} days</div>
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Annual savings</div>
        <div class="bm-cell-value">${sim.annual_saved_kwh} <span class="bm-cell-unit">kWh/year</span></div>
        <div class="bm-cell-note">${sim.annual_saved_kg_co2} kgCO₂ · &euro;${sim.annual_saved_eur}</div>
      </div>
      <div class="bm-cell">
        <div class="bm-cell-label">Projected consumption</div>
        <div class="bm-cell-value">${sim.projected_kwh} <span class="bm-cell-unit">kWh</span></div>
        <div class="bm-cell-note">vs ${sim.actual_kwh} kWh actual</div>
      </div>
    </div>
    <div style="margin-top:0.75rem">${scenarioRows}</div>
    <p class="bm-disclaimer">
      Savings are modelled estimates based on published energy-saving benchmarks.
      Actual results depend on household behaviour, appliance age, and usage patterns.
      Annual projections are extrapolated from the selected ${sim.days}-day period.
    </p>
  `;
}


// ── Range button rendering ────────────────────────────────────────

function renderRangeButtons() {
  const container = document.getElementById("rangeButtons");
  const options = RANGE_OPTIONS[activeGranularity];
  container.innerHTML = options.map((opt, i) =>
    `<button class="btn${i === 0 ? ' active' : ''}" data-days="${opt.days}">${opt.label}</button>`
  ).join("");

  // Set activeDays to first option
  activeDays = options[0].days;

  // Bind click events
  container.querySelectorAll(".btn").forEach(btn => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeDays = parseInt(btn.dataset.days);
      loadData(activeDays, activeGranularity);
    });
  });
}


// ── Load & render ─────────────────────────────────────────────────

function getCFEThreshold() {
  return parseInt(document.getElementById("cfeThreshold").value);
}

async function loadData(days, granularity) {
  const threshold = getCFEThreshold();

  // Primary data — consumption chart
  try {
    cachedData = await fetchConsumption(days, granularity);
  } catch (e) {
    showError("summary", "Failed to load consumption data.");
    console.error("Consumption fetch failed:", e);
    return; // nothing else works without consumption
  }

  // Secondary data — load in parallel, each can fail independently
  const results = await Promise.allSettled([
    fetchBenchmarks(days),
    fetchCost(days, activeProviderId),
    fetchCeiling(days),
    fetchCFE(days, threshold, granularity),
    // Always also fetch default-provider cost for delta comparison
    activeProviderId && defaultProvider && activeProviderId !== defaultProvider.id
      ? fetchCost(days, defaultProvider.id)
      : Promise.resolve(null),
  ]);

  const [bmResult, costResult, ceilingResult, cfeResult, defaultCostResult] = results;

  const ceiling = ceilingResult.status === "fulfilled" ? ceilingResult.value : null;
  cachedCFE = cfeResult.status === "fulfilled" ? cfeResult.value : null;
  buildChart(cachedData, ceiling, cachedCFE);
  buildSummary(cachedData, ceiling, cachedCFE);

  if (costResult.status === "fulfilled") {
    const compareWith = defaultCostResult && defaultCostResult.status === "fulfilled" ? defaultCostResult.value : null;
    buildCostPanel(costResult.value, compareWith);
  } else {
    showError("costContent", "Failed to load cost data.");
  }

  if (bmResult.status === "fulfilled") {
    buildBenchmarks(bmResult.value);
  } else {
    showError("benchmarkContent", "Failed to load benchmark data.");
  }
}


// ── Event listeners ───────────────────────────────────────────────

// Granularity toggle (Day / Week / Month)
document.querySelectorAll(".gran").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".gran").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeGranularity = btn.dataset.gran;
    renderRangeButtons();
    loadData(activeDays, activeGranularity);
  });
});

// CFE threshold change — reload the merged card
document.getElementById("cfeThreshold").addEventListener("change", () => {
  loadData(activeDays, activeGranularity);
});

// Provider dropdown
async function initProviders() {
  try {
    cachedProviders = await fetchProviders();
  } catch (e) {
    console.error("Failed to load providers:", e);
    return;
  }
  defaultProvider = cachedProviders.find(p => p.is_default) || cachedProviders[0];
  activeProviderId = defaultProvider ? defaultProvider.id : null;

  const sel = document.getElementById("providerSelect");
  sel.innerHTML = cachedProviders.map(p => {
    const ready = p.arbeitspreis_cent_per_kwh != null && p.grundpreis_eur_per_year != null;
    const label = ready ? p.name : `${p.name} — TODO`;
    const selected = p.id === activeProviderId ? " selected" : "";
    return `<option value="${p.id}"${selected}>${label}</option>`;
  }).join("");

  sel.addEventListener("change", () => {
    activeProviderId = sel.value || null;
    loadData(activeDays, activeGranularity);
  });
}

// Initial load
renderRangeButtons();
initProviders().then(() => loadData(activeDays, activeGranularity));
loadScenarios();

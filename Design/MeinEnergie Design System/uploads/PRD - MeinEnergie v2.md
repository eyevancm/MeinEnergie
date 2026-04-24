# MeinEnergie v2 — Product Requirements Document

**Status:** Draft
**Date:** 2026-04-02
**Author:** Ivan Monteiro

---

## 1. Product vision

MeinEnergie is a personal energy lifestyle tracker for Vienna residents. It makes household energy consumption visible, understandable, and actionable across three domains — electricity, transport, and heating — and connects personal behavior to Vienna's 2040 climate neutrality target.

The v1 prototype (course deliverable) proves the core premise: 15-minute smart meter data, rendered as a dashboard with carbon context, benchmarks, and a what-if simulator. v2 evolves the product from an electricity meter dashboard into a lifestyle-aware energy tool that answers not just "how much" but "why" and "what now."

### What makes this different

Utilities track kWh. Dashboards track cost. Nobody tracks *why* consumption changes. MeinEnergie adds a life event layer — linking consumption patterns to the things that actually drive them (working from home, new appliances, seasonal shifts, getting an EV) — and surfaces what the user can do about it at both the personal and civic level.

---

## 2. User goals

| # | Goal | Question the user asks | Domains |
|---|------|----------------------|---------|
| 1 | **Visibility** | How much electricity am I consuming? How much emissions does that create? | Electricity (measured), transport (estimated), heating (estimated) |
| 2 | **Behavior change** | What behaviors should I change? When should I run appliances? | Time-of-use optimization, mode shift, WFH patterns |
| 3 | **Investment decisions** | Should I install solar panels? Switch providers? Get an EV? | PV simulation, provider comparison, EV what-if |
| 4 | **Benchmarking** | How do I compare to other Vienna households, my district, the 2040 target? | Cross-domain benchmarks from public datasets |
| 5 | **Civic accountability** | What's within the city's power to change? How can I use my voice? | Curtailment costs, grid policy, consultation links |

---

## 3. User profile

Single-user personal tool. No multi-user infrastructure planned for v2. The user is a Vienna resident with a smart meter, motivated to understand and reduce their energy footprint.

### Household profile (configured in settings)

The dashboard adapts its content based on the user's household description. No formal "role" system — just settings toggles that control which cards and modules are visible.

| Setting | Type | Effect |
|---------|------|--------|
| Persons | Number | Benchmark selection, per-capita calculations |
| Apartment size (m²) | Number | Heating estimate, benchmark selection |
| Heating type | Select (district heating / gas / heat pump / electric / other) | Heating estimate method, relevant investment suggestions |
| Has PV | Boolean + params (kWp, tilt, azimuth) | Enables PV-related views: generation overlay, self-consumption, grid signal, feed-in analysis |
| Has battery | Boolean + capacity (kWh) | Enables battery dispatch comparison (self-optimized vs. grid-aware) |
| Commute profile | Mode, distance (km), frequency (days/week), vehicle type if car | Transport emissions estimate, WFH comparison |
| WFH days | Number (days/week) | WFH vs. office comparison |

---

## 4. Three energy domains

### 4.1 Electricity (instrumented)

Primary domain. Data from Wiener Netze Smart Meter API (15-minute intervals). Enriched with ENTSO-E grid data (carbon intensity, generation mix, day-ahead prices).

**v1 (built):**
- Consumption chart (daily/weekly/monthly)
- CO2 overlay (Austrian grid average: 152 gCO2/kWh)
- Cost breakdown (Arbeitspreis + Grundpreis)
- 24/7 CFE score (hourly renewable matching)
- What-if simulator (standby, LED, heating, appliance scenarios)
- Vienna benchmark comparison

**v2 additions:**
- Day-ahead wholesale prices on consumption chart
- Negative-price hour identification (curtailment proxy)
- Grid signal indicator (green/amber/red composite of carbon intensity + price)
- PV simulation: generation vs. consumption overlay, self-consumption ratio, feed-in timing
- Provider comparison with dynamic vs. fixed tariff modeling
- Battery dispatch comparison (self-optimized vs. grid-aware, delta in EUR and kgCO2)
- Peak shaving tracker (against ElWG 1% statutory limit, for PV owners)
- Hidden redispatch cost estimate (APG aggregate data / household count)

### 4.2 Transport (estimated)

Based on user-entered commute profile. No API integration required initially.

**Data model:**
- Commute: mode (car/public transit/bike/walk), distance, frequency
- Vehicle: type (ICE/hybrid/EV), fuel consumption or efficiency
- WFH: days per week at home

**Features:**
- Transport emissions estimate (kgCO2/week, /month, /year)
- WFH vs. office day comparison (home electricity delta vs. commute emissions avoided)
- EV what-if: "What if I replaced my car with an EV? What would charging add to my electricity bill?"
- Mode shift what-if: "What if I took public transit 2 days/week instead of driving?"
- Vienna modal split benchmark (how does my commute compare to Vienna average?)

**Emission factors:** Published data from Umweltbundesamt (UBA), Wiener Linien (gCO2/passenger-km for public transit), EU vehicle standards.

**Future instrumentation:** If user gets an EV, charging load may be detectable in smart meter data as a distinct pattern. District-specific public transit data from Wiener Linien if it becomes available.

### 4.3 Heating (estimated, upgradeable)

Based on heating type + apartment size + published benchmarks. Not instrumented until Wien Energie Fernwarme API access materializes.

**Data model:**
- Heating type (district heating / gas / heat pump / electric / other)
- Apartment size (m²)
- Building age / insulation quality (optional, improves estimate)

**Features:**
- Heating energy estimate (kWh/year, based on published benchmarks per m² per heating type)
- Heating emissions estimate (using fuel-specific emission factors)
- Seasonal pattern overlay (heating season vs. non-heating season)
- Investment what-if: "What if I switched from gas to heat pump?" (emission factor change + electricity consumption increase)

**Future instrumentation:** Wien Energie district heating API (when available) replaces estimate with measured data.

---

## 5. Life event layer

### Concept

A simple event log that anchors consumption changes to real-life causes. Users log events; the dashboard segments analysis around them.

### Event log

| Field | Type | Description |
|-------|------|-------------|
| date | Date | When the event occurred |
| event_type | Enum | Category (see taxonomy below) |
| description | Text | Free-form user note |
| params | JSON | Structured parameters per event type |

### Initial event taxonomy

| Event type | Example params | Dashboard effect |
|------------|---------------|-----------------|
| **WFH change** | days_per_week: 3 | Recalculates transport emissions, segments home electricity before/after |
| **New appliance** | type: "dishwasher", rating: "A+++" | Segments consumption before/after, compares to what-if projection |
| **Appliance removed** | type: "old fridge" | Same as above |
| **Household change** | persons_delta: +1 | Updates benchmark comparison, segments before/after |
| **Heating change** | from: "gas", to: "heat pump" | Updates heating estimate, recalculates total emissions |
| **PV installed** | kWp, tilt, azimuth | Enables PV views with actual installation date as reference |
| **EV acquired** | vehicle_model, efficiency_kwh_per_100km | Updates transport model, enables EV charging analysis |
| **Provider switch** | new_provider, tariff_type | Updates cost calculations from event date forward |
| **Renovation** | type: "window insulation" | Segments heating estimate before/after |
| **Seasonal** | type: "heating_season_start" | Auto-suggested based on consumption pattern change |
| **Custom** | (freeform) | User-defined, no automated analysis |

### Attribution logic

For each logged event, the dashboard can:

1. **Compare periods** — average daily consumption in the 30 days before vs. 30 days after the event
2. **Compare to projection** — what the what-if simulator predicted vs. what actually happened
3. **Isolate effect** — if multiple events overlap, show combined effect with a note that individual attribution is approximate

This reuses the existing simulator modeling logic in reverse: the simulator projects forward from hypothetical changes; the life event layer looks backward at actual changes.

---

## 6. Curtailment and civic accountability

### Personal cost layer (Goals 1-2)

- **Day-ahead prices** on the consumption chart. ENTSO-E Transparency Platform, Article 12.1.d (AT bidding zone, hourly EUR/MWh). Negative-price hours shaded as "curtailment risk" periods.
- **Grid signal indicator** (green/amber/red). Composite of carbon intensity + wholesale price. Visible to all users; actionable framing varies by household profile (PV owners see feed-in advice, others see consumption timing advice).
- **Summary stat:** "X hours this period had negative wholesale prices, indicating renewable oversupply and likely curtailment."

### Investment layer (Goal 3)

- **Provider tariff comparison** decomposes grid fees to show hidden redispatch cost component.
- **Dynamic vs. fixed tariff modeling** using actual hourly consumption — shows how negative-price hours would have affected the bill.
- **PV feed-in timing analysis** — hours when feed-in displaces fossil generation (valuable) vs. hours when grid is already saturated (wasted).
- **Battery dispatch comparison** — self-optimized vs. grid-aware strategy, delta in EUR and kgCO2.

### Civic layer (Goal 5)

- **Hidden costs card:** "Austrian households collectively pay an estimated EUR X/year in redispatch costs embedded in grid tariffs. Your estimated share: EUR Y." Source: APG annual redispatch costs / Austrian household count.
- **Curtailment trend:** is it growing or shrinking as renewables expand? (APG annual data)
- **Who is responsible:** APG (grid operations), E-Control (tariff regulation), BMK (federal climate policy). Static content, periodically updated.
- **What you can do:** Links to active E-Control consultations, APG grid plan proceedings, relevant political contacts and templates.

### Regulatory context

The ElWG (passed December 2025) introduces peer-to-peer contracts, "active customer" status, and peak shaving provisions. Secondary regulation is still pending. P2P features are deferred behind a feature flag until implementation details are finalized. The dashboard should indicate when P2P would be advantageous without implying it's currently operational.

Full regulatory analysis: see `curtailment-module-spec.md`.

---

## 7. Total emissions dashboard

The cross-domain view that ties everything together. Answers Goal 1 holistically.

```
Total personal carbon budget (kgCO2/year)
├── Electricity: 487 kgCO2  (measured — smart meter × grid carbon intensity)
├── Transport:   312 kgCO2  (estimated — commute profile × emission factors)
├── Heating:     890 kgCO2  (estimated — heating type × m² × benchmark)
└── Total:     1,689 kgCO2
    vs. Vienna average: 2,100 kgCO2
    vs. 2040 target:      800 kgCO2
```

### Benchmarks

| Domain | Source | Comparison |
|--------|--------|-----------|
| Electricity | Statistik Austria, energiedaten.at | Vienna average by household size |
| Transport | VCO (Verkehrsclub Osterreich), Stadt Wien modal split data | Vienna average commute emissions |
| Heating | Statistik Austria, Wien Energie published benchmarks | Vienna average by heating type and m² |
| Total | Aggregate of above | Per-capita carbon budget vs. 2040 neutrality trajectory |

### Trend

- Year-over-year comparison (when sufficient data accumulates)
- Vienna decarbonization trajectory overlay (are you converging toward 2040 target?)
- Life event markers on the timeline (visual anchors for "what changed and why")

---

## 8. Technical architecture

### Current state (v1)

| Layer | Technology |
|-------|-----------|
| Backend | Python + FastAPI |
| Frontend | HTML + vanilla JS + Chart.js |
| Data | SQLite |
| API client | httpx (async) |

### v2 migration

| Layer | Change | Rationale |
|-------|--------|-----------|
| Frontend | Migrate to a component framework (React, Svelte, or SolidJS — TBD) | Vanilla JS won't scale to conditional rendering, multi-domain views, settings UI |
| Backend | Stays Python + FastAPI | Works well, extends naturally with new services |
| Data | Stays SQLite, new tables | Sufficient for single-user; schema designed with `user_id` column for future-proofing |
| Charts | Evaluate alternatives (Recharts, Visx, or keep Chart.js) | Depends on frontend framework choice |

### New backend services

| Service | Purpose | Data source |
|---------|---------|-------------|
| `services/entsoe_prices.py` | Day-ahead price fetching and caching | ENTSO-E Transparency Platform (Article 12.1.d) |
| `services/grid_signal.py` | Composite green/amber/red signal from carbon intensity + price | Internal (combines existing carbon intensity + new price data) |
| `services/pv_simulation.py` | PV generation modeling from user params | pvlib (ported from Hex notebook), PVGIS weather data |
| `services/transport.py` | Commute emissions calculation | User profile + published emission factors |
| `services/heating.py` | Heating energy/emissions estimate | User profile + published benchmarks |
| `services/life_events.py` | Event log + before/after segmented analysis | Internal (consumption data + event log) |
| `services/providers.py` | Tariff database + comparison modeling | E-Control tariff publications, manual data entry |

### New database tables

| Table | Key columns | Purpose |
|-------|-------------|---------|
| `user_preferences` | user_id, household_persons, household_m2, heating_type, has_pv, pv_params, has_battery, battery_kwh, commute_profile | Replaces .env config, enables settings UI |
| `day_ahead_prices` | hour_utc, zone, eur_per_mwh | ENTSO-E day-ahead prices for AT bidding zone |
| `life_events` | id, user_id, date, event_type, description, params_json | Life event log |
| `pv_simulation_results` | user_id, hour_utc, generation_wh, params_hash | Cached PV simulation outputs (keyed by input params) |
| `provider_tariffs` | provider, tariff_name, type (fixed/dynamic/indexed), components_json | Tariff database for comparison |

### PV simulation pipeline

Ported from the Hex notebook (`Rooftop Solar Model - Ivan Monteiro.yaml`). Core components:

1. **Inputs:** latitude/longitude (default: Vienna), system size (kWp), tilt, azimuth, panel model (default: Canadian Solar CS6X-300M), optional battery capacity
2. **Weather data:** PVGIS typical meteorological year via `pvlib.iotools.get_pvgis_tmy()`
3. **Simulation:** pvlib procedural chain — solar position, total irradiance, effective irradiance, cell temperature, SAPM DC output, Sandia inverter AC output
4. **Scaling:** Single-panel simulation scaled to target system size
5. **Output:** Hourly AC generation time series (Wh), stored in SQLite alongside consumption data
6. **Caching:** Results cached by input parameter hash. Common configurations (3/5/8/10 kWp at standard Vienna tilt/azimuth) can be pre-computed.

Users can also upload a CSV of actual or simulated generation data (hourly kWh) as an alternative to the built-in simulation.

---

## 9. Data sources

| Source | Data | Phase | Status |
|--------|------|-------|--------|
| Wiener Netze Smart Meter API | 15-min household consumption | v1 | Approved, pending final access |
| ENTSO-E Transparency Platform | Generation mix, carbon intensity | v1 | Integrated |
| ENTSO-E Transparency Platform | Day-ahead prices (AT bidding zone) | Stage 1 | New query, same API |
| Umweltbundesamt (UBA) | Grid emission factors, transport emission factors | v1 + Stage 2 | Public |
| Statistik Austria | Household energy averages, heating benchmarks | Stage 2 | Public |
| energiedaten.at | Vienna/district-level energy statistics | Stage 2-4 | Public |
| E-Control | Grid tariff components, provider tariffs | Stage 3 | Public (annual Systemnutzungsentgelte-Verordnung) |
| APG | Redispatch volumes and costs | Stage 4 | Public (annual reports) |
| PVGIS (via pvlib) | Typical meteorological year solar weather | Stage 3 | Public API |
| VCO / Stadt Wien | Modal split data, transport benchmarks | Stage 2 | Public reports |
| Wien Energie (Fernwarme API) | District heating consumption | Stage 5 | Not yet available |
| Wiener Linien | Public transit emission factors | Stage 2 | Published data |

---

## 10. Implementation stages

### Stage 1: Migration + foundations

**Goal:** Modern frontend, settings UI, time-of-use intelligence.

| Deliverable | Description |
|-------------|-------------|
| Frontend migration | Component framework (TBD), replicate all v1 views |
| Settings page | Household profile, commute profile (moves config from .env to UI) |
| Life event log | Simple form: date, type, description. Display on timeline. |
| Day-ahead prices | New ENTSO-E query, `day_ahead_prices` table, price line on consumption chart |
| Grid signal | Green/amber/red indicator compositing carbon intensity + price |
| Negative-price flagging | Shaded hours on chart + summary stat |

**Depends on:** v1 course deliverable complete, Wiener Netze API access finalized.

### Stage 2: Total carbon picture

**Goal:** The dashboard covers all three energy domains and shows a total carbon budget.

| Deliverable | Description |
|-------------|-------------|
| Transport emissions | Commute profile → kgCO2 using published factors |
| WFH comparison | Home electricity delta vs. commute emissions avoided |
| Heating estimate | Heating type + m² + published benchmarks → kgCO2 |
| Total emissions view | Electricity + transport + heating = personal carbon budget |
| Cross-domain benchmarks | All three domains vs. Vienna averages |
| 2040 trajectory | Per-capita target line across total emissions |

**Depends on:** Stage 1 (settings infrastructure for commute/heating profile).

### Stage 3: Investment decisions

**Goal:** Actionable modeling for the biggest personal energy decisions.

| Deliverable | Description |
|-------------|-------------|
| PV simulation | pvlib pipeline as backend service, parameter input form, generation/consumption overlay |
| Provider comparison | Tariff database, actual consumption modeled against multiple tariffs |
| Dynamic tariff value | Show savings from negative-price hours on dynamic vs. fixed tariff |
| EV what-if | Replace car with EV: charging cost, emissions change, optimal charging times (grid signal) |
| Compound scenarios | Cross-domain what-if: WFH + PV + dynamic tariff + EV combined |
| Battery dispatch | Self-optimized vs. grid-aware, EUR + kgCO2 delta |

**Depends on:** Stage 1 (prices), Stage 2 (transport model for EV comparison).

### Stage 4: Accountability + context

**Goal:** Connect personal consumption to system-level policy and costs.

| Deliverable | Description |
|-------------|-------------|
| Hidden cost card | Estimated per-household redispatch cost (APG aggregate / household count) |
| Curtailment framing | Negative-price hours labeled with curtailment context on charts |
| Curtailment trend | Growing or shrinking over time? (APG annual data) |
| Who's responsible | APG, E-Control, BMK — roles and contact info |
| Active consultations | Links to E-Control proceedings, APG grid plans, submission deadlines |
| District benchmarks | Aggregate data from energiedaten.at / Statistik Austria |

**Depends on:** Stages 1-2 (price data, benchmarking infrastructure).

### Stage 5: Instrumented domains

**Goal:** Replace estimates with real data as access arrives.

| Deliverable | Description |
|-------------|-------------|
| District heating integration | Wien Energie API → measured heating data replaces estimate |
| EV charging detection | Pattern recognition in smart meter data for EV charging loads |
| Life event attribution | Before/after analysis anchored to logged events, comparison to what-if projections |

**Depends on:** External data access (Wien Energie), accumulated life event + consumption history.

### Stage F: Civic monitoring (speculative)

**Goal:** Transition from personal tool to public advocacy platform.

| Deliverable | Description |
|-------------|-------------|
| Redispatch trend tracker | APG volumes/costs over time, benchmarked against renewable capacity |
| Cross-country comparison | Austria vs. Germany, Italy, Czech Republic (ACER data) |
| Grid bottleneck map | Congestion corridors from APG Netzentwicklungsplan |
| Consultation tracker | Active regulatory proceedings with deadlines |
| Action templates | Draft responses for regulatory consultations |
| Multi-user (if warranted) | Auth, user management, aggregated bottom-up data, privacy constraints |

**Depends on:** Product-market validation from earlier stages. May become a separate public-facing tool.

---

## 11. Open decisions

| Decision | Options | Notes |
|----------|---------|-------|
| Frontend framework | React, Svelte, SolidJS | Evaluate based on component ecosystem, chart library compatibility, learning curve |
| PV simulation: server vs. client | Server-side pvlib with caching / pre-computed lookup tables / hybrid | Server-side is natural (Python); needs caching for interactive parameter editing |
| Life event taxonomy | Start minimal (5-6 types) vs. comprehensive (full list above) | Start minimal, expand based on what's actually useful |
| Transport emission factors | UBA, VCO, EU averages — which source, which year | Need Vienna-specific public transit factors from Wiener Linien |
| Chart library | Keep Chart.js, switch to Recharts/Visx/D3 | Depends on frontend framework choice |
| P2P feature flag | When to enable | Blocked on ElWG secondary regulation (E-Control ordinances) |

---

## 12. Related documents

| Document | Location | Contents |
|----------|----------|----------|
| Project plan (v1) | `Documentation/Mein Energie - Project Plan.md` | Course deliverable scope, architecture, milestones |
| Curtailment module spec | `Documentation/curtailment-module-spec.md` | Full regulatory context (ElWG), governance, phase-by-phase curtailment features, user role model, PV grid collaboration |
| PV simulation notebook | `Documentation/Rooftop Solar Model - Ivan Monteiro.yaml` | Hex/pvlib pipeline: panel models, weather data, parametric simulation |
| Course presentation | `Documentation/Ivan Monteiro - MeinEnergie.pdf` | Slide deck for course deliverable |

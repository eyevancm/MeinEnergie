## Vision

A personal energy dashboard for Vienna residents that makes household electricity consumption visible, understandable, and actionable — bridging the gap between yearly utility bills and real-time awareness of energy use and its climate impact.

Built as a prototype scoped to one household (your own), designed to demonstrate value that could justify expanded access from city authorities.

## Problem Statement

Austrian utility billing is structured around yearly estimates and annual reconciliation. Residents have:
- **No visibility** into how their consumption changes over time (daily, weekly, seasonal)
- **No confidence** in evaluating whether specific actions (turning off standby, installing solar) have measurable impact
- **No connection** between personal energy use and Vienna's 2040 climate neutrality target

Smart meters are being deployed across Vienna and expose 15-minute interval data via the Wiener Netze API — but this data is not presented in a way that answers resident questions.

## Scope

### In Scope (4-week course deliverable)
- **Personal electricity dashboard** pulling real data from the Wiener Netze Smart Meter API
- **Time-of-use visualization** — daily, weekly, monthly consumption charts
- **CO2 footprint estimation** — convert kWh to estimated carbon using Austrian grid emission factors
- **Benchmarking** — compare your household against published Vienna averages by household type
- **"What if" simulator** — model impact of specific actions on consumption and carbon
- **Vienna 2040 context** — show how your household tracks relative to per-capita targets

### Out of Scope (future roadmap)
- District heating (Fernwarme) — no API access currently
- Transport/mobility tracking — different data domain entirely
- Provider comparison tool — requires tariff data collection from multiple providers
- Multi-user / neighborhood aggregation — requires broader API access from Wiener Netze
- Real-time grid carbon intensity (hourly emission factors from ENTSO-E) — stretch goal, not core

### Open Questions
- [ ] Confirm smart meter is installed at your building (hard blocker for real data)
- [ ] Investigate availability of hourly/sub-annual grid emission factors for Austria
- [ ] Identify relevant datasets on data.gv.at for benchmarking and enrichment

---

## Architecture

### Tech Stack
| Layer      | Technology                   | Why                                                            |
| ---------- | ---------------------------- | -------------------------------------------------------------- |
| Backend    | Python + FastAPI             | Fast to build, good for APIs, teaches modern Python patterns   |
| Frontend   | HTML + vanilla JS + Chart.js | No build tools, easy to understand, good charts out of the box |
| Data       | SQLite                       | Zero-config, file-based, sufficient for single-user prototype  |
| API Client | httpx                        | Async HTTP client for calling Wiener Netze API                 |
| Auth       | OAuth2 (WSTW portal)         | Required by the Smart Meter API                                |

### Project Structure
```
MeinEnergie/
├── PROJECT_PLAN.md          # This file
├── CLAUDE.md                # Project-specific instructions for Claude Code
├── README.md                # User-facing project overview (created at end)
├── requirements.txt         # Python dependencies
├── .env.example             # Template for API credentials (never commit real .env)
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Settings, env vars
│   ├── api_client.py        # Wiener Netze Smart Meter API client
│   ├── auth.py              # OAuth2 token management
│   ├── models.py            # Data models (Pydantic)
│   ├── db.py                # SQLite setup and queries
│   ├── routers/
│   │   ├── dashboard.py     # Dashboard data endpoints
│   │   ├── simulator.py     # "What if" scenario endpoints
│   │   └── benchmarks.py    # Comparison/benchmark endpoints
│   └── services/
│       ├── consumption.py   # Consumption data processing
│       ├── carbon.py        # CO2 calculation logic
│       ├── benchmarks.py    # Benchmark comparison logic
│       └── simulator.py     # "What if" scenario engine
├── frontend/
│   ├── index.html           # Main dashboard page
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── app.js           # Main application logic
│       ├── charts.js        # Chart rendering (Chart.js)
│       └── simulator.js     # "What if" UI logic
├── data/
│   ├── emission_factors.json    # Austrian grid CO2 factors
│   ├── vienna_averages.json     # Benchmark data (household averages)
│   └── mock_consumption.json    # Fallback sample data
└── tests/
    ├── test_api_client.py
    ├── test_carbon.py
    └── test_simulator.py
```

### Data Flow
```
Wiener Netze API  →  api_client.py  →  SQLite (cache)  →  FastAPI endpoints  →  Frontend charts
                                              ↑
                                     emission_factors.json
                                     vienna_averages.json
```

Key design decisions:
- **Cache API data in SQLite** — avoids hammering the API on every page load; enables offline development and historical analysis
- **Static frontend served by FastAPI** — no separate frontend build process; keeps it simple
- **Mock data fallback** — if the smart meter isn't available, the app works with sample data so development isn't blocked

---

## Milestones

### Week 1: Foundation (March 12–18)

**Goal:** Fetch real (or mock) consumption data and display it in a browser.

| Task | Details | Learning |
|------|---------|----------|
| Set up project skeleton | FastAPI app, folder structure, virtual env, .gitignore | Python project setup, virtual environments |
| Build API client | OAuth2 auth flow, fetch Zählpunkte, fetch Messwerte | HTTP clients, OAuth2, working with APIs |
| Create mock data | Realistic 15-min interval data for 30 days | JSON data structures |
| SQLite storage | Store fetched/mock consumption data locally | SQL basics, database design |
| Basic frontend | Single page with a line chart showing daily consumption | HTML, JS, Chart.js basics |
| Wire it up | FastAPI serves frontend + provides JSON API for chart data | How frontend/backend communicate |

**Deliverable:** A running local web app that shows your electricity consumption over time.

**Blocker check:** If no smart meter → proceed with mock data; real API integration becomes Week 2/3.

---

### Week 2: Dashboard Core (March 19–25)

**Goal:** A useful, multi-view dashboard with carbon context.

| Task | Details | Learning |
|------|---------|----------|
| Time granularity views | Toggle between day/week/month views | Data aggregation, UI state management |
| CO2 overlay | Apply Austrian emission factor (gCO2/kWh) to consumption | Data transformation, dual-axis charts |
| Benchmark comparison | Show Vienna average for your household type alongside your data | Working with reference datasets |
| data.gv.at integration | Pull relevant Vienna energy/building datasets | Working with open data, CSV parsing |
| Cost estimation | Apply your tariff rate to show estimated cost alongside kWh | Business logic layering |
| UI polish | Navigation, responsive layout, clear labeling | CSS, UX basics |

**Deliverable:** A dashboard with consumption, carbon, cost, and benchmark views.

---

### Week 3: Intelligence Layer (March 26 – April 1)

**Goal:** Make the dashboard actionable with the "what if" simulator.

| Task | Details | Learning |
|------|---------|----------|
| Scenario definitions | Define 5-8 common actions with impact estimates | Research, data modeling |
| Simulator backend | Apply scenario modifiers to actual consumption profile | Algorithm design, API design |
| Simulator UI | Interactive panel: select actions, see projected impact | JS interactivity, form handling |
| Vienna 2040 context | Show per-capita target line on dashboard | Working with policy data |
| Stretch: hourly emissions | If data available, show carbon intensity by time of day | Advanced data integration |

**Simulator scenarios (initial set):**
1. Eliminate standby power (estimated ~10% of base load)
2. Switch to LED lighting (if not already)
3. Reduce heating by 1°C (estimated ~6% heating energy reduction)
4. Install 3kWp rooftop solar (modeled against your consumption profile)
5. Switch to green electricity tariff (changes emission factor, not consumption)
6. Use appliances during off-peak hours (shifts load, may reduce cost)
7. Replace old fridge/freezer with A+++ rated (estimated kWh savings from EU energy labels)

**Deliverable:** A working "what if" tool that shows projected savings in kWh, EUR, and kgCO2.

---

### Week 4: Polish & Present (April 2–8)

**Goal:** Course-ready deliverable.

| Task | Details |
|------|---------|
| Bug fixes | Address anything broken or confusing |
| UX improvements | Loading states, error handling, mobile responsiveness |
| README | Clear project overview, setup instructions, screenshots |
| Demo preparation | Either live demo or recorded walkthrough |
| Future roadmap | Document Concepts 2 & 3 as next phases |
| Code cleanup | Comments on non-obvious logic, remove dead code |

**Deliverable:** A presentable prototype with documentation.

---

## Post-Course Roadmap

Once the course deliverable is complete, the project can expand at its own pace:

**Phase 2 — Provider Comparison**
- Collect tariff structures from Vienna energy providers
- Compare cost and carbon impact of switching providers/plans
- Requires: tariff data (manual collection or scraping)

**Phase 3 — District Heating Integration**
- If Wien Energie provides API access or data exports for Fernwarme
- Heating is typically the largest energy cost in Vienna apartments

**Phase 4 — Multi-User / Community**
- Anonymized neighborhood comparisons
- Requires: partnership with Wiener Netze for aggregated data access
- This is where the "discuss with city authorities" angle becomes relevant

**Phase 5 — Transport**
- Wiener Linien trip data, EV charging integration
- Different data domain, potentially a separate module

---

## Reference Data Sources

| Source                                        | Data                                         | Status                                        |
| --------------------------------------------- | -------------------------------------------- | --------------------------------------------- |
| Wiener Netze Smart Meter API                  | Personal consumption (15-min intervals)      | API access confirmed                          |
| Austrian Environment Agency (Umweltbundesamt) | Grid emission factors (gCO2/kWh)             | Public, need to locate exact dataset          |
| data.gv.at                                    | Vienna energy statistics, building data      | Available, need to identify specific datasets |
| Statistik Austria                             | Household energy consumption averages        | Published reports                             |
| Austrian Energy Agency (AEA)                  | Savings estimates per action type            | Published guides                              |
| Vienna Smart City strategy docs               | 2040 neutrality targets, per-capita goals    | Public                                        |
| EU Energy Labels                              | Appliance efficiency ratings and consumption | Public                                        |

## Key API Details

**Base URL:** `https://api.wstw.at/gateway/WN_SMART_METER_API/1.0`

**Auth:** OAuth2 token + API key (both required)

**Endpoints:**
- `GET /zaehlpunkte` — List metering points and facility data
- `GET /zaehlpunkte/{zaehlpunkt}/messwerte` — Measurements for a specific meter (requires: datumVon, datumBis, wertetyp)
- `GET /zaehlpunkte/messwerte` — Measurements across meters (requires: datumVon, datumBis, wertetyp)

**Credential storage:** `.env` file, never committed to git.

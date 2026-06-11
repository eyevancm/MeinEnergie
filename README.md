# MeinEnergie

A personal energy lifestyle tracker for Vienna households. MeinEnergie turns 15-minute smart meter data into a dashboard that connects daily electricity use, transport, and heating to cost, carbon emissions, and Vienna's 2040 climate neutrality target.

Utilities track kWh. Bills arrive once a year. MeinEnergie answers the question nobody else does: *why* did consumption change, and *what* should you do about it — today, this week, or as a longer-term investment.

## What it does

- **Electricity dashboard** — daily/weekly/monthly consumption, cost breakdown (Arbeitspreis + Grundpreis), CO₂ overlay against Austria's grid intensity
- **Grid signal** — combines day-ahead electricity prices with hourly grid carbon intensity into a green/amber/red signal, so you know when to shift usage
- **Carbon budget** — total footprint across electricity (measured), transport, and heating (estimated from your household profile), benchmarked against Vienna averages and the 2040 target
- **Life events** — log things like "started WFH" or "got an EV" and see a before/after consumption comparison
- **Household settings** — persons, apartment size, heating type, and commute profile drive all estimates and benchmarks

## Stack

- **Backend:** Python + FastAPI, SQLite
- **Frontend:** React 18 + Vite, Chart.js
- **Data sources:** Wiener Netze Smart Meter API (electricity), ENTSO-E Transparency Platform (day-ahead prices + grid carbon intensity)

Both external APIs can be replaced with bundled mock data generators, so the app runs fully standalone without any credentials.

## Getting started

### Backend

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # defaults to mock data — no API keys needed

python data/generate_mock.py
python data/generate_mock_grid.py
python data/generate_mock_prices.py

uvicorn backend.main:app --reload
```

API runs at http://localhost:8000.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:5173 and proxies `/api/*` to the backend.

### Tests

```bash
pytest                      # backend (88 tests)
cd frontend && npm test      # frontend unit tests
npx playwright test          # end-to-end tests
```

### Docker

```bash
docker compose up --build
```

## Connecting real data

By default the app runs entirely on synthetic data (`USE_MOCK_DATA=true`, `USE_MOCK_GRID_DATA=true` in `.env`). To use live data:

- **Wiener Netze Smart Meter API** — request access via [smartmeter-web.wienernetze.at](https://smartmeter-web.wienernetze.at), then fill in `WN_*` credentials in `.env`
- **ENTSO-E Transparency Platform** — request a free API token at [transparency.entsoe.eu](https://transparency.entsoe.eu), then set `ENTSOE_API_TOKEN`

See `.env.example` for all configuration options, including household profile and tariff settings used for cost/benchmark calculations.

## Project status

Built as a course prototype scoped to a single household, with a v2 extension underway: multi-domain carbon tracking (electricity, transport, heating), day-ahead price and grid signal integration, and a life event log.

Planned next: PV simulation and electricity provider/tariff comparison.

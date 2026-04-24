# MeinEnergie Dashboard — UI Kit

High-fidelity React/JSX recreation of the MeinEnergie v1 dashboard, harmonized to the v2 palette & type system. Built from `frontend_v1/` (vanilla JS + Chart.js) and extended with v2 concepts from the PRD (grid signal, life events, three-domain layout).

## Files

- `index.html` — interactive dashboard page (click-thru prototype)
- `components.jsx` — all components (Header, Card, Stat, BenchBar, Button, Badge, GridSignal, EventRow, DomainTile, BigChart)
- `Dashboard.jsx` — page-level layout composing the above

## Coverage

- App header with logo, nav, user avatar
- Total carbon budget hero (three-domain breakdown)
- Consumption chart (fake-rendered SVG, not Chart.js)
- Benchmark card with bars + deltas
- What-if simulator (scenario picker + summary)
- Grid signal banner
- Life event log
- Provider bill card

Interactions wired:
- Granularity toggle (Day/Week/Month)
- Range buttons (14d/30d/90d)
- Scenario checkboxes + Run
- Domain tile switcher

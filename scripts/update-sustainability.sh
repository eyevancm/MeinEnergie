#!/usr/bin/env bash
# Run EcoIndex + Greenframe measurements and update project files.
# Expects: app running on localhost:8000, Docker running, npm deps installed.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== EcoIndex ==="
node scripts/measure-ecoindex.mjs

echo ""
echo "=== Greenframe ==="
GF_OUTPUT=$(greenframe analyze 2>&1) || { echo "Greenframe failed"; exit 1; }
echo "$GF_OUTPUT"

# Parse Greenframe CO₂ values from output
DASH_CO2=$(echo "$GF_OUTPUT" | grep -A1 "Dashboard full load" | grep -oE '[0-9]+\.[0-9]+' | head -1)
SIM_CO2=$(echo "$GF_OUTPUT" | grep -A1 "Simulator interaction" | grep -oE '[0-9]+\.[0-9]+' | head -1)

echo ""
echo "Greenframe: dashboard=${DASH_CO2} mg CO₂, simulator=${SIM_CO2} mg CO₂"

# Patch greenframe values into today's sustainability.json entry
TODAY=$(date +%Y-%m-%d)
node -e "
const fs = require('fs');
const path = 'data/sustainability.json';
const data = JSON.parse(fs.readFileSync(path, 'utf8'));
const entry = data.measurements.find(m => m.date === '${TODAY}');
if (entry) {
  entry.greenframe = { dashboard_co2_mg: ${DASH_CO2}, simulator_co2_mg: ${SIM_CO2} };
  fs.writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
  console.log('Updated greenframe values in ' + path);
} else {
  console.error('No entry for ${TODAY} — run ecoindex first');
  process.exit(1);
}
"

echo ""
echo "=== Done ==="

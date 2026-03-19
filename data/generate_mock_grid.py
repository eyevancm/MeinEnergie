"""
Generates realistic mock hourly grid carbon intensity data for Austria.

Austria's grid is ~60-70% hydro, with gas peaking plants, growing wind/solar.
Typical range: 30-250 gCO2/kWh depending on hour and season.

Run once to produce mock_grid_intensity.json:
    python3 data/generate_mock_grid.py
"""

import json
import random
import math
from datetime import datetime, timedelta

ZONE = "10YAT-APG------L"
DAYS = 365
START_DATE = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=DAYS)

# Austria generation mix baseline (approximate MW capacities)
# Hydro dominates (~60-70% of generation)
BASELINE_MIX = {
    "hydro": 5500,        # Run-of-river + reservoir (relatively stable)
    "gas": 800,           # Gas peakers (higher in evening, winter)
    "wind_onshore": 1200, # Variable, higher in winter
    "solar": 600,         # Variable, zero at night, peaks midday
    "biomass": 400,       # Stable baseload
    "coal": 50,           # Minimal, almost phased out
}

# IPCC lifecycle emission factors (must match emission_factors.json)
EMISSION_FACTORS = {
    "hydro": 4,
    "wind_onshore": 11,
    "solar": 45,
    "gas": 490,
    "biomass": 230,
    "coal": 820,
}

RENEWABLE_SOURCES = {"hydro", "wind_onshore", "solar"}


def solar_factor(hour: int, month: int) -> float:
    """Solar generation profile: zero at night, bell curve during day."""
    # Sunrise/sunset varies by month (Vienna ~48°N)
    sunrise = 8 - (month - 6) * 0.3 if month <= 6 else 8 - (6 - (month - 6)) * 0.3
    sunset = 16 + (month - 6) * 0.3 if month <= 6 else 16 + (6 - (month - 6)) * 0.3
    sunrise = max(5, min(8, sunrise))
    sunset = max(16, min(21, sunset))

    if hour < sunrise or hour >= sunset:
        return 0.0

    # Bell curve peaking at solar noon (~13:00)
    mid = (sunrise + sunset) / 2
    spread = (sunset - sunrise) / 2
    return max(0, math.cos((hour - mid) / spread * math.pi / 2) ** 2)


def wind_factor(hour: int, month: int) -> float:
    """Wind is higher in winter, slightly higher at night."""
    seasonal = 1.3 if month in (11, 12, 1, 2, 3) else 0.7 if month in (6, 7, 8) else 1.0
    diurnal = 1.1 if hour < 6 or hour >= 20 else 0.9
    return seasonal * diurnal


def gas_factor(hour: int, month: int) -> float:
    """Gas peakers ramp up for evening peak and winter demand."""
    seasonal = 1.5 if month in (12, 1, 2) else 0.6 if month in (6, 7, 8) else 1.0
    # Evening peak 17-21
    if 17 <= hour <= 21:
        diurnal = 2.0
    elif 7 <= hour <= 9:
        diurnal = 1.3
    elif 0 <= hour <= 5:
        diurnal = 0.3
    else:
        diurnal = 0.8
    return seasonal * diurnal


def generate_hourly_intensity():
    records = []

    for day_offset in range(DAYS):
        date = START_DATE + timedelta(days=day_offset)
        month = date.month

        for hour in range(24):
            # Calculate generation per source with variation
            mix = {}
            mix["hydro"] = BASELINE_MIX["hydro"] * random.uniform(0.85, 1.15)
            mix["gas"] = BASELINE_MIX["gas"] * gas_factor(hour, month) * random.uniform(0.7, 1.3)
            mix["wind_onshore"] = BASELINE_MIX["wind_onshore"] * wind_factor(hour, month) * random.uniform(0.3, 1.7)
            mix["solar"] = BASELINE_MIX["solar"] * solar_factor(hour, month) * random.uniform(0.6, 1.4)
            mix["biomass"] = BASELINE_MIX["biomass"] * random.uniform(0.9, 1.1)
            mix["coal"] = BASELINE_MIX["coal"] * random.uniform(0.5, 1.5)

            total_mw = sum(mix.values())
            if total_mw <= 0:
                total_mw = 1

            # Weighted carbon intensity
            weighted = sum(mw * EMISSION_FACTORS[src] for src, mw in mix.items())
            gco2_per_kwh = round(weighted / total_mw, 1)

            # Renewable percentage
            renewable_mw = sum(mw for src, mw in mix.items() if src in RENEWABLE_SOURCES)
            renewable_pct = round(renewable_mw / total_mw * 100, 1)

            hour_utc = date.replace(hour=hour)
            records.append({
                "hour_utc": hour_utc.strftime("%Y-%m-%dT%H:00:00"),
                "zone": ZONE,
                "gco2_per_kwh": gco2_per_kwh,
                "renewable_pct": renewable_pct,
                "source": "mock",
            })

    return records


def main():
    records = generate_hourly_intensity()

    output_path = "data/mock_grid_intensity.json"
    with open(output_path, "w") as f:
        json.dump(records, f, indent=2)

    intensities = [r["gco2_per_kwh"] for r in records]
    avg = sum(intensities) / len(intensities)
    print(f"Generated {len(records)} hourly records over {DAYS} days")
    print(f"Intensity range: {min(intensities):.1f} – {max(intensities):.1f} gCO2/kWh")
    print(f"Average: {avg:.1f} gCO2/kWh")
    print(f"Saved to {output_path}")


if __name__ == "__main__":
    main()

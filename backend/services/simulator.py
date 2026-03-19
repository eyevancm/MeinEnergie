"""
What-if simulator: applies energy-saving scenarios to actual consumption profiles.
Each scenario defines a modifier that transforms the consumption time-series.
"""

from backend.config import TARIFF_CENT_PER_KWH
from backend.services.carbon import GRID_GCO2_PER_KWH

TARIFF_EUR_PER_KWH = TARIFF_CENT_PER_KWH / 100

# Scenario definitions
SCENARIOS = [
    {
        "id": "standby",
        "name": "Eliminate standby power",
        "description": "Smart power strips to cut standby consumption (~10% of overnight base load).",
        "type": "base_load_reduction",
        "params": {"reduction_pct": 10},
    },
    {
        "id": "led",
        "name": "Switch to LED lighting",
        "description": "Replace all remaining non-LED bulbs. Saves ~200 kWh/year for a typical household.",
        "type": "fixed_kwh_reduction",
        "params": {"annual_kwh_saved": 200},
    },
    {
        "id": "heating_1c",
        "name": "Reduce heating by 1°C",
        "description": "Lower thermostat setpoint by 1°C. Saves ~6% of heating-related electricity (winter months).",
        "type": "seasonal_reduction",
        "params": {"reduction_pct": 6, "months": [1, 2, 3, 10, 11, 12]},
    },
    {
        "id": "fridge",
        "name": "Upgrade fridge/freezer to A+++",
        "description": "Replace old fridge with A+++ rated model. Saves ~150 kWh/year (EU energy label estimate).",
        "type": "fixed_kwh_reduction",
        "params": {"annual_kwh_saved": 150},
    },
    {
        "id": "washing_cold",
        "name": "Wash at 30°C instead of 60°C",
        "description": "Lower washing machine temperature. Saves ~40% of washing energy (~100 kWh/year).",
        "type": "fixed_kwh_reduction",
        "params": {"annual_kwh_saved": 100},
    },
]


def get_scenarios() -> list[dict]:
    """Return available scenario definitions."""
    return SCENARIOS


def _apply_base_load_reduction(daily_data: list[dict], reduction_pct: float) -> list[dict]:
    """Reduce base load (overnight minimum) by a percentage."""
    if not daily_data:
        return daily_data
    min_kwh = min(d["kwh"] for d in daily_data)
    reduction_kwh = min_kwh * reduction_pct / 100
    return [{"date": d["date"], "kwh": max(0, d["kwh"] - reduction_kwh)} for d in daily_data]


def _apply_fixed_reduction(daily_data: list[dict], annual_kwh: float) -> list[dict]:
    """Apply a fixed annual kWh reduction spread evenly across days."""
    daily_reduction = annual_kwh / 365
    return [{"date": d["date"], "kwh": max(0, d["kwh"] - daily_reduction)} for d in daily_data]


def _apply_seasonal_reduction(daily_data: list[dict], reduction_pct: float, months: list[int]) -> list[dict]:
    """Reduce consumption by a percentage in specified months only."""
    result = []
    for d in daily_data:
        month = int(d["date"][5:7])
        if month in months:
            result.append({"date": d["date"], "kwh": d["kwh"] * (1 - reduction_pct / 100)})
        else:
            result.append({"date": d["date"], "kwh": d["kwh"]})
    return result


def run_simulation(daily_data: list[dict], scenario_ids: list[str]) -> dict:
    """
    Apply selected scenarios to daily consumption data.
    Returns projected vs actual totals with savings breakdown.
    """
    scenarios_by_id = {s["id"]: s for s in SCENARIOS}
    actual_days = len(daily_data)
    if actual_days == 0:
        return {"error": "No consumption data"}

    actual_total_kwh = sum(d["kwh"] for d in daily_data)
    projected = [{"date": d["date"], "kwh": d["kwh"]} for d in daily_data]

    applied = []
    for sid in scenario_ids:
        scenario = scenarios_by_id.get(sid)
        if not scenario:
            continue

        before_kwh = sum(d["kwh"] for d in projected)

        if scenario["type"] == "base_load_reduction":
            projected = _apply_base_load_reduction(projected, scenario["params"]["reduction_pct"])
        elif scenario["type"] == "fixed_kwh_reduction":
            projected = _apply_fixed_reduction(projected, scenario["params"]["annual_kwh_saved"])
        elif scenario["type"] == "seasonal_reduction":
            projected = _apply_seasonal_reduction(
                projected, scenario["params"]["reduction_pct"], scenario["params"]["months"]
            )

        after_kwh = sum(d["kwh"] for d in projected)
        saved = before_kwh - after_kwh

        applied.append({
            "id": scenario["id"],
            "name": scenario["name"],
            "kwh_saved": round(saved, 2),
            "kg_co2_saved": round(saved * GRID_GCO2_PER_KWH / 1000, 2),
            "eur_saved": round(saved * TARIFF_EUR_PER_KWH, 2),
        })

    projected_total_kwh = sum(d["kwh"] for d in projected)
    total_saved_kwh = actual_total_kwh - projected_total_kwh

    # Annualise
    annualisation_factor = 365 / actual_days

    return {
        "days": actual_days,
        "actual_kwh": round(actual_total_kwh, 2),
        "projected_kwh": round(projected_total_kwh, 2),
        "saved_kwh": round(total_saved_kwh, 2),
        "saved_kg_co2": round(total_saved_kwh * GRID_GCO2_PER_KWH / 1000, 2),
        "saved_eur": round(total_saved_kwh * TARIFF_EUR_PER_KWH, 2),
        "annual_saved_kwh": round(total_saved_kwh * annualisation_factor, 0),
        "annual_saved_kg_co2": round(total_saved_kwh * annualisation_factor * GRID_GCO2_PER_KWH / 1000, 1),
        "annual_saved_eur": round(total_saved_kwh * annualisation_factor * TARIFF_EUR_PER_KWH, 2),
        "reduction_pct": round(total_saved_kwh / actual_total_kwh * 100, 1) if actual_total_kwh else 0,
        "scenarios_applied": applied,
        "daily_comparison": [
            {
                "date": daily_data[i]["date"],
                "actual_kwh": round(daily_data[i]["kwh"], 3),
                "projected_kwh": round(projected[i]["kwh"], 3),
            }
            for i in range(len(daily_data))
        ],
    }

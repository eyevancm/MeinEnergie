"""
Benchmark comparisons against Vienna household averages and 2040 targets.
Source: E-Control Austria reference values + Smart City Wien strategy.
"""

import json
from pathlib import Path
from backend.config import HOUSEHOLD_PERSONS

_data = json.loads((Path(__file__).parent.parent.parent / "data" / "vienna_averages.json").read_text())

_persons_key = str(min(HOUSEHOLD_PERSONS, 5))  # cap at 5 for lookup


def get_vienna_annual_benchmark() -> float:
    """Vienna average annual kWh for this household size."""
    return _data["vienna_kwh_per_year_by_persons"][_persons_key]


def get_vienna_2040_target() -> float:
    """Estimated 2040 annual kWh target for this household size."""
    return _data["vienna_2040_target_kwh_per_year_by_persons"][_persons_key]


def get_benchmark_summary(actual_annual_kwh: float) -> dict:
    """
    Compare actual annualised consumption against Vienna average and 2040 target.
    Returns percentage differences and context.
    """
    avg = get_vienna_annual_benchmark()
    target = get_vienna_2040_target()

    vs_avg_pct = round((actual_annual_kwh - avg) / avg * 100, 1)
    vs_target_pct = round((actual_annual_kwh - target) / target * 100, 1)

    return {
        "actual_annual_kwh": round(actual_annual_kwh, 1),
        "vienna_avg_kwh": avg,
        "vienna_2040_target_kwh": target,
        "vs_avg_pct": vs_avg_pct,
        "vs_target_pct": vs_target_pct,
        "household_persons": HOUSEHOLD_PERSONS,
    }

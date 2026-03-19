"""
CO2 calculations based on Austrian grid emission factors.
Source: Umweltbundesamt, 152 gCO2eq/kWh (2023, location-based).
"""

import json
from pathlib import Path

_data = json.loads((Path(__file__).parent.parent.parent / "data" / "emission_factors.json").read_text())
GRID_GCO2_PER_KWH = _data["austria_grid_gco2_per_kwh"]["2023"]


def kwh_to_kg_co2(kwh: float) -> float:
    """Convert kWh to kg CO2 equivalent using Austrian grid emission factor."""
    return round(kwh * GRID_GCO2_PER_KWH / 1000, 4)


def annotate_with_co2(daily_data: list[dict]) -> list[dict]:
    """Add kg_co2 field to each daily record."""
    for d in daily_data:
        d["kg_co2"] = kwh_to_kg_co2(d["kwh"])
    return daily_data

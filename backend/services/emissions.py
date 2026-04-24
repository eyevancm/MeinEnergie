# Smart City Wien / Statistik Austria
VIENNA_AVG_KG_CO2 = 2100
TARGET_2040_KG_CO2 = 800


def aggregate(electricity_kg: float, transport_kg: float, heating_kg: float) -> dict:
    total = electricity_kg + transport_kg + heating_kg

    if total > 0:
        breakdown_pct = {
            "electricity": round(electricity_kg / total * 100, 1),
            "transport":   round(transport_kg / total * 100, 1),
            "heating":     round(heating_kg / total * 100, 1),
        }
        # Fix rounding so it sums to exactly 100
        diff = 100.0 - sum(breakdown_pct.values())
        breakdown_pct["electricity"] = round(breakdown_pct["electricity"] + diff, 1)
    else:
        breakdown_pct = {"electricity": 0.0, "transport": 0.0, "heating": 0.0}

    return {
        "total_kg_co2": round(total, 2),
        "breakdown_pct": breakdown_pct,
        "benchmarks": {
            "vs_vienna_pct": round((total - VIENNA_AVG_KG_CO2) / VIENNA_AVG_KG_CO2 * 100, 1),
            "vs_2040_pct":   round((total - TARGET_2040_KG_CO2) / TARGET_2040_KG_CO2 * 100, 1),
        },
    }

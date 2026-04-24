# kWh of delivered heat per m² per year (Statistik Austria)
DEMAND_KWH_PER_M2 = {
    "district_heat": 100,
    "gas":           120,
    "heat_pump":     80,   # delivered heat; electricity = demand / COP
    "electric":      100,
}

# kg CO2 per kWh of delivered/consumed energy
EMISSION_FACTORS = {
    "district_heat": 0.120,  # Wien Energie district heat
    "gas":           0.204,  # natural gas (UBA Austria)
    "heat_pump":     0.152,  # Austrian grid average (electricity)
    "electric":      0.152,
}

COP_HEAT_PUMP = 3


def calculate(profile: dict) -> dict:
    htype = profile["heating_type"]
    m2 = float(profile["apartment_m2"])

    demand_kwh = DEMAND_KWH_PER_M2[htype] * m2

    if htype == "heat_pump":
        consumed_kwh = demand_kwh / COP_HEAT_PUMP
    else:
        consumed_kwh = demand_kwh

    factor = EMISSION_FACTORS[htype]
    annual_kg = round(consumed_kwh * factor, 2)

    # Investment delta: show savings vs heat pump unless already using it
    if htype == "heat_pump":
        investment_delta = None
    else:
        hp_consumed = DEMAND_KWH_PER_M2["heat_pump"] * m2 / COP_HEAT_PUMP
        hp_kg = round(hp_consumed * EMISSION_FACTORS["heat_pump"], 2)
        saving = round(annual_kg - hp_kg, 2)
        saving_pct = round(saving / annual_kg * 100, 1) if annual_kg else 0.0
        investment_delta = {
            "saving_kg_co2": saving,
            "saving_pct": saving_pct,
            "heat_pump_annual_kg_co2": hp_kg,
        }

    return {
        "annual_kg_co2": annual_kg,
        "demand_kwh_per_year": round(demand_kwh, 1),
        "investment_delta": investment_delta,
        "sources": ["Statistik Austria", "Wien Energie", "UBA Austria"],
    }

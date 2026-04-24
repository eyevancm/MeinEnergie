# Emission factors in kg CO2 per km (UBA Austria / Wiener Linien)
FACTORS_KG_PER_KM = {
    ("car", "ice"):    0.180,
    ("car", "hybrid"): 0.110,
    ("car", "ev"):     0.050,
    ("transit", None): 0.030,
    ("bike", None):    0.0,
    ("walk", None):    0.0,
}

WEEKS_PER_YEAR = 52


def calculate(profile: dict) -> dict:
    mode = profile["commute_mode"]
    vehicle_type = profile.get("vehicle_type")
    km = float(profile["commute_km_per_day"])
    days = int(profile["commute_days_per_week"])
    wfh = int(profile["wfh_days_per_week"])

    if wfh > days:
        raise ValueError("wfh_days_per_week cannot exceed commute_days_per_week")
    if mode == "car" and not vehicle_type:
        raise ValueError("vehicle_type is required when commute_mode is 'car'")

    factor_key = (mode, vehicle_type) if mode == "car" else (mode, None)
    factor = FACTORS_KG_PER_KM.get(factor_key, 0.0)

    annual_km = km * 2 * (days - wfh) * WEEKS_PER_YEAR
    annual_kg = round(annual_km * factor, 2)

    if mode in ("bike", "walk"):
        return {
            "annual_kg_co2": 0.0,
            "weekly_kg_co2": 0.0,
            "monthly_kg_co2": 0.0,
            "office_days_per_week": days - wfh,
            "wfh_comparison": None,
            "sources": ["UBA Austria", "Wiener Linien"],
        }

    wfh_comparison = None
    if wfh > 0:
        no_wfh_km = km * 2 * days * WEEKS_PER_YEAR
        no_wfh_kg = round(no_wfh_km * factor, 2)
        wfh_comparison = {
            "saving_annual_kg_co2": round(no_wfh_kg - annual_kg, 2),
            "no_wfh_annual_kg_co2": no_wfh_kg,
        }

    return {
        "annual_kg_co2": annual_kg,
        "weekly_kg_co2": round(annual_kg / 52, 2),
        "monthly_kg_co2": round(annual_kg / 12, 2),
        "office_days_per_week": days - wfh,
        "wfh_comparison": wfh_comparison,
        "sources": ["UBA Austria", "Wiener Linien"],
    }

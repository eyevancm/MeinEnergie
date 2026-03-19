"""
Cost estimation based on tariff components.

Wien Energie bill = Arbeitspreis (per kWh) + Grundpreis (fixed annual charge)
Both figures are gross (inkl. 6% Gebrauchsabgabe + 20% USt.) as stated on the contract.

Note: Netzentgelt (Wiener Netze network fee) and electricity tax are NOT included here.
"""

from backend.config import TARIFF_CENT_PER_KWH, GRUNDPREIS_EUR_PER_YEAR

TARIFF_EUR_PER_KWH = TARIFF_CENT_PER_KWH / 100
GRUNDPREIS_EUR_PER_DAY = GRUNDPREIS_EUR_PER_YEAR / 365


def kwh_to_eur(kwh: float) -> float:
    """Arbeitspreis cost for a given kWh amount (gross)."""
    return round(kwh * TARIFF_EUR_PER_KWH, 4)


def grundpreis_for_days(days: int) -> float:
    """Pro-rated Grundpreis for a given number of days (gross)."""
    return round(GRUNDPREIS_EUR_PER_DAY * days, 4)


def annotate_with_cost(daily_data: list[dict]) -> list[dict]:
    """Add eur_arbeitspreis and eur_grundpreis fields to each daily record."""
    for d in daily_data:
        d["eur_arbeitspreis"] = kwh_to_eur(d["kwh"])
        d["eur_grundpreis"] = round(GRUNDPREIS_EUR_PER_DAY, 4)
    return daily_data


def get_period_cost_summary(daily_data: list[dict]) -> dict:
    """
    Full cost breakdown for a period.
    Returns Arbeitspreis total, Grundpreis total, and combined provider bill.
    """
    days = len(daily_data)
    total_kwh = sum(d["kwh"] for d in daily_data)
    arbeitspreis_total = kwh_to_eur(total_kwh)
    grundpreis_total = grundpreis_for_days(days)

    return {
        "days": days,
        "total_kwh": round(total_kwh, 3),
        "arbeitspreis_eur": arbeitspreis_total,
        "grundpreis_eur": grundpreis_total,
        "provider_bill_eur": round(arbeitspreis_total + grundpreis_total, 2),
        "tariff_cent_per_kwh": TARIFF_CENT_PER_KWH,
        "grundpreis_eur_per_year": GRUNDPREIS_EUR_PER_YEAR,
        "note": "Gross amounts (inkl. 6% Gebrauchsabgabe + 20% USt.). Excludes Netzentgelt and electricity tax.",
    }

"""
Cost estimation based on tariff components.

Bill = Arbeitspreis (per kWh) + Grundpreis (fixed annual charge)
Both figures are gross (inkl. 6% Gebrauchsabgabe + 20% USt.) as stated on the contract.

Note: Netzentgelt (network fee) and electricity tax are NOT included here.
"""

import json
from pathlib import Path

from backend.config import TARIFF_CENT_PER_KWH, GRUNDPREIS_EUR_PER_YEAR

PROVIDERS_PATH = Path(__file__).parent.parent.parent / "data" / "providers.json"


def load_providers() -> list[dict]:
    """Return all providers from data/providers.json."""
    with open(PROVIDERS_PATH) as f:
        return json.load(f)


def resolve_rates(provider_id: str | None) -> tuple[float, float, str | None]:
    """
    Return (arbeitspreis_cent_per_kwh, grundpreis_eur_per_year, provider_name)
    for the given provider id. Falls back to the env defaults when the id is
    unknown, missing, or has null rates (e.g. TODO placeholders).
    """
    default_rates = (TARIFF_CENT_PER_KWH, GRUNDPREIS_EUR_PER_YEAR, None)
    if not provider_id:
        return default_rates
    for p in load_providers():
        if p["id"] == provider_id:
            ap = p.get("arbeitspreis_cent_per_kwh")
            gp = p.get("grundpreis_eur_per_year")
            if ap is None or gp is None:
                return default_rates
            return float(ap), float(gp), p["name"]
    return default_rates


def kwh_to_eur(kwh: float, tariff_cent_per_kwh: float = TARIFF_CENT_PER_KWH) -> float:
    """Arbeitspreis cost for a given kWh amount (gross)."""
    return round(kwh * tariff_cent_per_kwh / 100, 4)


def grundpreis_for_days(days: int, grundpreis_eur_per_year: float = GRUNDPREIS_EUR_PER_YEAR) -> float:
    """Pro-rated Grundpreis for a given number of days (gross)."""
    return round(grundpreis_eur_per_year / 365 * days, 4)


def annotate_with_cost(
    daily_data: list[dict],
    tariff_cent_per_kwh: float = TARIFF_CENT_PER_KWH,
    grundpreis_eur_per_year: float = GRUNDPREIS_EUR_PER_YEAR,
) -> list[dict]:
    """Add eur_arbeitspreis and eur_grundpreis fields to each daily record."""
    daily_gp = grundpreis_eur_per_year / 365
    for d in daily_data:
        d["eur_arbeitspreis"] = kwh_to_eur(d["kwh"], tariff_cent_per_kwh)
        d["eur_grundpreis"] = round(daily_gp, 4)
    return daily_data


def get_period_cost_summary(
    daily_data: list[dict],
    tariff_cent_per_kwh: float = TARIFF_CENT_PER_KWH,
    grundpreis_eur_per_year: float = GRUNDPREIS_EUR_PER_YEAR,
    provider_id: str | None = None,
    provider_name: str | None = None,
) -> dict:
    """
    Full cost breakdown for a period.
    Returns Arbeitspreis total, Grundpreis total, and combined provider bill.
    """
    days = len(daily_data)
    total_kwh = sum(d["kwh"] for d in daily_data)
    arbeitspreis_total = kwh_to_eur(total_kwh, tariff_cent_per_kwh)
    grundpreis_total = grundpreis_for_days(days, grundpreis_eur_per_year)

    return {
        "days": days,
        "total_kwh": round(total_kwh, 3),
        "arbeitspreis_eur": arbeitspreis_total,
        "grundpreis_eur": grundpreis_total,
        "provider_bill_eur": round(arbeitspreis_total + grundpreis_total, 2),
        "tariff_cent_per_kwh": tariff_cent_per_kwh,
        "grundpreis_eur_per_year": grundpreis_eur_per_year,
        "provider_id": provider_id,
        "provider_name": provider_name,
        "note": "Gross amounts (inkl. 6% Gebrauchsabgabe + 20% USt.). Excludes Netzentgelt and electricity tax.",
    }

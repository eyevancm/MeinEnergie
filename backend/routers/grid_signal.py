from datetime import datetime, timedelta

from fastapi import APIRouter, Query

import backend.db as db
from backend.config import ENTSOE_ZONE
from backend.services.grid_signal import (
    compute_signal,
    GREEN_MAX_GCO2, GREEN_MAX_PRICE, RED_MIN_GCO2, RED_MIN_PRICE,
)

router = APIRouter(prefix="/api/grid-signal", tags=["grid-signal"])


def _latest_grid_midnight(zone: str) -> datetime:
    with db.get_conn() as conn:
        row = conn.execute(
            "SELECT MAX(hour_utc) as latest FROM grid_carbon_intensity WHERE zone = ?", (zone,)
        ).fetchone()
    if row and row["latest"]:
        latest = datetime.fromisoformat(row["latest"])
        return latest.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
    return datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)


@router.get("")
def get_grid_signal(days: int = Query(default=7, ge=1, le=365)):
    zone = ENTSOE_ZONE
    date_to = _latest_grid_midnight(zone)
    date_from = date_to - timedelta(days=days)

    grid_rows = db.get_grid_intensity(
        zone,
        date_from.strftime("%Y-%m-%dT%H:%M:%S"),
        date_to.strftime("%Y-%m-%dT%H:%M:%S"),
    )
    price_rows = db.get_day_ahead_prices(
        zone,
        date_from.strftime("%Y-%m-%dT%H:%M:%S"),
        date_to.strftime("%Y-%m-%dT%H:%M:%S"),
    )

    price_by_hour = {r["hour_utc"]: r["eur_per_mwh"] for r in price_rows}

    hours = []
    for g in grid_rows:
        hour = g["hour_utc"]
        price = price_by_hour.get(hour, 0.0)
        signal = compute_signal(gco2=g["gco2_per_kwh"], price=price)
        hours.append({
            "hour_utc": hour,
            "gco2_per_kwh": g["gco2_per_kwh"],
            "eur_per_mwh": price,
            "signal": signal,
        })

    total = len(hours)
    if total == 0:
        summary = {"green_pct": 0.0, "amber_pct": 0.0, "red_pct": 0.0}
        current = {"hour_utc": None, "gco2_per_kwh": None, "eur_per_mwh": None, "signal": "amber"}
    else:
        green = sum(1 for h in hours if h["signal"] == "green")
        red = sum(1 for h in hours if h["signal"] == "red")
        amber = total - green - red
        summary = {
            "green_pct": round(green / total * 100, 1),
            "amber_pct": round(amber / total * 100, 1),
            "red_pct": round(red / total * 100, 1),
        }
        current = hours[-1]

    return {
        "hours": hours,
        "summary": summary,
        "current": current,
        "thresholds": {
            "green_max_gco2": GREEN_MAX_GCO2,
            "green_max_price": GREEN_MAX_PRICE,
            "red_min_gco2": RED_MIN_GCO2,
            "red_min_price": RED_MIN_PRICE,
        },
    }

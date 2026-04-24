from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query

import backend.db as db
from backend.config import ENTSOE_ZONE

router = APIRouter(prefix="/api/prices", tags=["prices"])


def _latest_price_midnight(zone: str) -> datetime:
    """Return midnight of the day after the last available price hour."""
    with db.get_conn() as conn:
        row = conn.execute(
            "SELECT MAX(hour_utc) as latest FROM day_ahead_prices WHERE zone = ?", (zone,)
        ).fetchone()
    if row and row["latest"]:
        latest = datetime.fromisoformat(row["latest"])
        return latest.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
    return datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)


@router.get("")
def get_prices(days: int = Query(default=30, ge=1, le=365)):
    zone = ENTSOE_ZONE
    date_to = _latest_price_midnight(zone)
    date_from = date_to - timedelta(days=days)

    rows = db.get_day_ahead_prices(
        zone,
        date_from.strftime("%Y-%m-%dT%H:%M:%S"),
        date_to.strftime("%Y-%m-%dT%H:%M:%S"),
    )

    if not rows:
        return {"hours": [], "summary": {
            "avg_eur_per_mwh": None, "min_eur_per_mwh": None,
            "max_eur_per_mwh": None, "negative_hours_count": 0, "negative_hours_pct": 0.0,
        }}

    prices = [r["eur_per_mwh"] for r in rows]
    neg_count = sum(1 for r in rows if r["is_negative"])
    total = len(rows)

    return {
        "hours": rows,
        "summary": {
            "avg_eur_per_mwh": round(sum(prices) / total, 2),
            "min_eur_per_mwh": min(prices),
            "max_eur_per_mwh": max(prices),
            "negative_hours_count": neg_count,
            "negative_hours_pct": round(neg_count / total * 100, 2),
        },
    }


@router.get("/negative-hours")
def get_negative_hours(months: int = Query(default=12, ge=1, le=24)):
    zone = ENTSOE_ZONE
    rows = db.get_negative_price_monthly_counts(zone, months)
    return rows

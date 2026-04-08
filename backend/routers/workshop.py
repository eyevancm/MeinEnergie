"""
Workshop-only endpoints for the Dynatrace PM workshop.
These trigger live external API calls on demand, producing spans
visible in Smartscape. Safe to remove after the workshop.
"""

import logging
import time
from datetime import datetime, timedelta

from fastapi import APIRouter, Query

from backend.config import ENTSOE_API_TOKEN, ENTSOE_ZONE
from backend.services.entsoe import fetch_and_calculate

log = logging.getLogger("meinenergie")

router = APIRouter(prefix="/api")


@router.get("/grid-intensity/live")
def get_live_grid_intensity(
    hours: int = Query(default=24, ge=1, le=168, description="Hours of data to fetch"),
):
    """
    Fetch grid carbon intensity directly from ENTSO-E (live, not cached).
    Each call produces an outbound HTTP span to the ENTSO-E API,
    visible in Dynatrace Smartscape.
    """
    if not ENTSOE_API_TOKEN:
        log.warning("GET /grid-intensity/live hours=%d error=missing_token", hours)
        return {"error": "ENTSOE_API_TOKEN not configured", "hint": "Set it in .env"}

    date_to = datetime.utcnow().replace(minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(hours=hours)

    t0 = time.perf_counter()
    try:
        records = fetch_and_calculate(date_from, date_to)
    except Exception:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        log.error("GET /grid-intensity/live hours=%d error=entsoe_fetch_failed %dms", hours, ms)
        raise
    ms = round((time.perf_counter() - t0) * 1000, 1)

    log.info("GET /grid-intensity/live hours=%d zone=%s records=%d %dms",
             hours, ENTSOE_ZONE, len(records), ms)

    return {
        "source": "entsoe_live",
        "zone": ENTSOE_ZONE,
        "from": date_from.isoformat(),
        "to": date_to.isoformat(),
        "hours_requested": hours,
        "records_returned": len(records),
        "data": records,
    }

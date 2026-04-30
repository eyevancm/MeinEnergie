"""
Workshop-only endpoints for the Dynatrace PM workshop.
These trigger live external API calls on demand, producing spans
visible in Smartscape. Safe to remove after the workshop.
"""

import logging
import time
from datetime import datetime, timedelta

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse

from backend.config import ENTSOE_API_TOKEN, ENTSOE_ZONE
from backend.services.entsoe import fetch_and_calculate

log = logging.getLogger("meinenergie")

router = APIRouter(prefix="/api")

# Maps bidding zone shortcodes to ENTSO-E area EIC codes.
ZONE_MAP = {
    "AT":    "10YAT-APG------L",
    "DE-LU": "10Y1001A1001A83F",
    "FR":    "10YFR-RTE------C",
    "NO":    "10YNO-0--------C",
    "PL":    "10YPL-AREA-----S",
    "ES":    "10YES-REE------0",
    "CH":    "10YCH-SWISSGR--E",
    "CZ":    "10YCZ-CEPS-----N",
}


@router.get("/grid-intensity/live")
def get_live_grid_intensity(
    hours: int = Query(default=24, ge=1, le=168, description="Hours of data to fetch"),
    zone: str = Query(default="AT", description="Bidding zone shortcode (AT, DE-LU, FR, NO, PL, ES, CH, CZ)"),
):
    """
    Fetch grid carbon intensity directly from ENTSO-E (live, not cached).
    Each call produces an outbound HTTP span to the ENTSO-E API,
    visible in Dynatrace Smartscape.
    """
    if zone not in ZONE_MAP:
        return JSONResponse(
            status_code=400,
            content={"error": f"Unknown zone '{zone}'", "valid_zones": list(ZONE_MAP)},
        )

    if not ENTSOE_API_TOKEN:
        log.warning("GET /grid-intensity/live hours=%d zone=%s error=missing_token", hours, zone)
        return {"error": "ENTSOE_API_TOKEN not configured", "hint": "Set it in .env"}

    date_to = datetime.utcnow().replace(minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(hours=hours)

    t0 = time.perf_counter()
    try:
        records = fetch_and_calculate(date_from, date_to, zone=ZONE_MAP[zone])
    except Exception:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        log.error("GET /grid-intensity/live hours=%d zone=%s error=entsoe_fetch_failed %dms", hours, zone, ms)
        raise
    ms = round((time.perf_counter() - t0) * 1000, 1)

    log.info("GET /grid-intensity/live hours=%d zone=%s records=%d %dms",
             hours, zone, len(records), ms)

    return {
        "source": "entsoe_live",
        "zone": zone,
        "from": date_from.isoformat(),
        "to": date_to.isoformat(),
        "hours_requested": hours,
        "records_returned": len(records),
        "data": records,
    }

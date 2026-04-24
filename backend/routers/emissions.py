from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query

import backend.db as db
from backend.config import ENTSOE_ZONE
from backend.services.carbon import kwh_to_kg_co2
from backend.services.emissions import aggregate
from backend.services.heating import calculate as heating_calculate
from backend.services.transport import calculate as transport_calculate
from backend.state import state

router = APIRouter(tags=["emissions"])


def _get_profile_or_404():
    profile = db.get_profile()
    if not profile:
        raise HTTPException(status_code=500, detail="profile not initialised")
    return profile


@router.get("/api/transport/emissions")
def get_transport_emissions():
    profile = _get_profile_or_404()
    try:
        result = transport_calculate(profile)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return result


@router.get("/api/heating/estimate")
def get_heating_estimate():
    profile = _get_profile_or_404()
    return heating_calculate(profile)


@router.get("/api/emissions/total")
def get_total_emissions(days: int = Query(default=365, ge=1, le=365)):
    profile = _get_profile_or_404()
    zaehlpunkt = state.get("zaehlpunkt")

    # Electricity CO2 from actual consumption
    date_to = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(days=days)

    electricity_kg = 0.0
    elec_source = "estimated"
    if zaehlpunkt:
        readings = db.get_readings(
            zaehlpunkt,
            date_from.strftime("%Y-%m-%dT%H:%M:%S"),
            date_to.strftime("%Y-%m-%dT%H:%M:%S"),
        )
        if readings:
            total_kwh = sum(r["wh"] for r in readings) / 1000
            electricity_kg = round(kwh_to_kg_co2(total_kwh), 2)
            elec_source = "measured"

    transport_result = transport_calculate(profile)
    transport_kg = transport_result["annual_kg_co2"]

    heating_result = heating_calculate(profile)
    heating_kg = heating_result["annual_kg_co2"]

    totals = aggregate(electricity_kg, transport_kg, heating_kg)

    return {
        "electricity": {
            "kg_co2": electricity_kg,
            "source": elec_source,
            "data_quality": "ok",
        },
        "transport": {
            "kg_co2": transport_kg,
            "source": "estimated",
            "data_quality": "ok",
        },
        "heating": {
            "kg_co2": heating_kg,
            "source": "estimated",
            "data_quality": "ok",
        },
        **totals,
    }

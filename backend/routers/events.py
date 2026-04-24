import json
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, field_validator

import backend.db as db
from backend.state import state

router = APIRouter(prefix="/api/events", tags=["events"])

VALID_EVENT_TYPES = {
    "wfh_change", "new_appliance", "appliance_removed", "household_change",
    "heating_change", "pv_installed", "ev_acquired", "provider_switch",
    "renovation", "seasonal", "custom",
}


class EventCreate(BaseModel):
    date: str
    event_type: str
    description: str = ""
    params: dict | None = None

    @field_validator("date")
    @classmethod
    def validate_date(cls, v):
        try:
            datetime.strptime(v, "%Y-%m-%d")
        except ValueError:
            raise ValueError("date must be in YYYY-MM-DD format")
        return v


@router.get("")
def list_events():
    return db.get_events("default")


@router.post("", status_code=201)
def create_event(body: EventCreate):
    if body.event_type not in VALID_EVENT_TYPES:
        raise HTTPException(
            status_code=422,
            detail=f"invalid event_type; valid types: {sorted(VALID_EVENT_TYPES)}",
        )
    params_json = json.dumps(body.params) if body.params else None
    eid = db.insert_event("default", body.date, body.event_type, body.description, params_json)
    return {"id": eid}


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int):
    if db.get_event(event_id) is None:
        raise HTTPException(status_code=404, detail="event not found")
    db.delete_event(event_id)
    return Response(status_code=204)


@router.get("/{event_id}/analysis")
def get_event_analysis(event_id: int):
    event = db.get_event(event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="event not found")

    event_date = datetime.strptime(event["date"], "%Y-%m-%d")
    zaehlpunkt = state.get("zaehlpunkt")

    def window_stats(date_from: datetime, date_to: datetime) -> dict:
        if not zaehlpunkt:
            return {"avg_daily_kwh": 0.0, "total_kwh": 0.0, "days": 0, "data_quality": "insufficient_data"}
        rows = db.get_readings(
            zaehlpunkt,
            date_from.strftime("%Y-%m-%dT%H:%M:%S"),
            date_to.strftime("%Y-%m-%dT%H:%M:%S"),
        )
        # Group by day
        days: dict[str, float] = {}
        for r in rows:
            day = r["zeit_von"][:10]
            days[day] = days.get(day, 0) + r["wh"] / 1000
        n = len(days)
        if n == 0:
            return {"avg_daily_kwh": 0.0, "total_kwh": 0.0, "days": 0, "data_quality": "insufficient_data"}
        total = sum(days.values())
        quality = "insufficient_data" if n < 5 else "ok"
        return {
            "avg_daily_kwh": round(total / n, 3),
            "total_kwh": round(total, 3),
            "days": n,
            "data_quality": quality,
        }

    before = window_stats(event_date - timedelta(days=30), event_date)
    after = window_stats(event_date, event_date + timedelta(days=30))

    delta_kwh = round(after["avg_daily_kwh"] - before["avg_daily_kwh"], 3)
    delta_pct = None
    if before["avg_daily_kwh"] and before["avg_daily_kwh"] != 0:
        delta_pct = round(delta_kwh / before["avg_daily_kwh"] * 100, 1)

    # Check for nearby events (within 30 days)
    all_events = db.get_events("default")
    note = None
    for e in all_events:
        if e["id"] == event_id:
            continue
        try:
            other_date = datetime.strptime(e["date"], "%Y-%m-%d")
        except ValueError:
            continue
        if abs((other_date - event_date).days) <= 30:
            note = f"Another event ({e['event_type']}) occurred within 30 days — analysis may overlap."
            break

    return {
        "event": event,
        "before": before,
        "after": after,
        "delta": {"avg_daily_kwh": delta_kwh, "avg_daily_kwh_pct": delta_pct},
        "note": note,
    }

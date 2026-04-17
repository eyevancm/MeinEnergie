"""
API endpoints for consumption data.
"""

import logging
import time
from datetime import datetime, timedelta
from enum import Enum

from fastapi import APIRouter, Query
from pydantic import BaseModel

from backend.db import get_readings, get_grid_intensity
from backend.config import ENTSOE_ZONE
from backend.state import state
from backend.services.carbon import annotate_with_co2, GRID_GCO2_PER_KWH
from backend.services.cost import annotate_with_cost, get_period_cost_summary, load_providers, resolve_rates
from backend.services.benchmarks import get_benchmark_summary
from backend.services.simulator import get_scenarios, run_simulation

log = logging.getLogger("meinenergie")
router = APIRouter(prefix="/api")


class Granularity(str, Enum):
    daily = "daily"
    weekly = "weekly"
    monthly = "monthly"


def _fetch_readings(days: int, granularity: Granularity = Granularity.daily) -> list[dict]:
    """Fetch raw 15-min readings for the last N days, aligned to granularity boundaries."""
    zaehlpunkt = state.get("zaehlpunkt")
    date_to = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(days=days)

    # Align start to granularity boundary so bucket count matches expected periods
    if granularity == Granularity.monthly:
        date_from = date_from.replace(day=1) + timedelta(days=32)
        date_from = date_from.replace(day=1)  # snap to 1st of next month
    elif granularity == Granularity.weekly:
        # Snap forward to next Monday
        weekday = date_from.weekday()
        if weekday != 0:
            date_from += timedelta(days=(7 - weekday))

    return get_readings(
        zaehlpunkt,
        date_from.strftime("%Y-%m-%dT%H:%M:%S"),
        date_to.strftime("%Y-%m-%dT%H:%M:%S"),
    )


def _bucket_key(date_str: str, granularity: Granularity) -> str:
    """Map a YYYY-MM-DD date string to a bucket key based on granularity."""
    if granularity == Granularity.daily:
        return date_str  # YYYY-MM-DD
    elif granularity == Granularity.weekly:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        iso = dt.isocalendar()
        return f"{iso.year}-W{iso.week:02d}"
    else:  # monthly
        return date_str[:7]  # YYYY-MM


def _aggregate(readings: list[dict], granularity: Granularity) -> list[dict]:
    """Aggregate 15-min Wh readings into buckets by granularity."""
    buckets: dict[str, float] = {}
    for r in readings:
        date = r["zeit_von"][:10]
        key = _bucket_key(date, granularity)
        buckets[key] = buckets.get(key, 0) + r["wh"]
    return [
        {"date": key, "kwh": round(wh / 1000, 3)}
        for key, wh in sorted(buckets.items())
    ]


@router.get("/consumption")
def get_consumption(
    days: int = Query(default=30, ge=1, le=365),
    granularity: Granularity = Query(default=Granularity.daily),
):
    """
    Consumption data aggregated by day, week, or month, enriched with CO2 and cost.
    """
    t0 = time.perf_counter()
    readings = _fetch_readings(days, granularity)
    aggregated = _aggregate(readings, granularity)
    annotate_with_co2(aggregated)
    annotate_with_cost(aggregated)
    ms = round((time.perf_counter() - t0) * 1000, 1)
    log.info("GET /consumption days=%d granularity=%s readings=%d buckets=%d %dms",
             days, granularity.value, len(readings), len(aggregated), ms)
    return aggregated


@router.get("/consumption/raw")
def get_raw_consumption(date: str = Query(description="Date in YYYY-MM-DD format")):
    """15-minute interval readings for a single day."""
    zaehlpunkt = state.get("zaehlpunkt")
    readings = get_readings(zaehlpunkt, f"{date}T00:00:00", f"{date}T23:59:59")
    log.info("GET /consumption/raw date=%s readings=%d", date, len(readings))
    return [{"time": r["zeit_von"][11:16], "wh": r["wh"]} for r in readings]


@router.get("/cost")
def get_cost_summary(
    days: int = Query(default=30, ge=1, le=365),
    provider_id: str | None = Query(default=None),
):
    """Full cost breakdown: Arbeitspreis + Grundpreis = provider bill."""
    readings = _fetch_readings(days)
    daily = _aggregate(readings, Granularity.daily)
    ap, gp, name = resolve_rates(provider_id)
    result = get_period_cost_summary(
        daily,
        tariff_cent_per_kwh=ap,
        grundpreis_eur_per_year=gp,
        provider_id=provider_id,
        provider_name=name,
    )
    log.info("GET /cost days=%d provider=%s total=%.2f",
             days, provider_id or "default", result["provider_bill_eur"])
    return result


@router.get("/providers")
def get_providers():
    """List available provider tariffs for the cost card dropdown."""
    return load_providers()


@router.get("/grid-intensity")
def get_grid_intensity_data(days: int = Query(default=30, ge=1, le=365)):
    """Hourly grid carbon intensity for the requested period."""
    date_to = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(days=days)
    rows = get_grid_intensity(
        ENTSOE_ZONE,
        date_from.strftime("%Y-%m-%dT%H:%M:%S"),
        date_to.strftime("%Y-%m-%dT%H:%M:%S"),
    )
    log.info("GET /grid-intensity days=%d rows=%d", days, len(rows))
    return rows


@router.get("/carbon/ceiling")
def get_carbon_ceiling(days: int = Query(default=30, ge=1, le=365)):
    """
    Compare actual hourly CO2 intensity against the 152 gCO2/kWh static ceiling.
    Joins 15-min consumption with hourly grid intensity data.
    Returns daily aggregates + summary statistics.
    """
    date_to = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(days=days)
    fmt = "%Y-%m-%dT%H:%M:%S"

    readings = _fetch_readings(days)
    intensity_rows = get_grid_intensity(ENTSOE_ZONE, date_from.strftime(fmt), date_to.strftime(fmt))

    # Build lookup: hour_utc -> gco2_per_kwh
    intensity_by_hour = {r["hour_utc"]: r["gco2_per_kwh"] for r in intensity_rows}

    ceiling = GRID_GCO2_PER_KWH  # 152

    # Join each 15-min reading to its hour's intensity
    daily_actual_co2: dict[str, float] = {}   # date -> sum of actual gCO2
    daily_ceiling_co2: dict[str, float] = {}  # date -> sum using 152
    daily_kwh: dict[str, float] = {}
    hours_above = 0
    hours_total = 0
    kwh_above = 0.0
    kwh_total = 0.0

    for r in readings:
        date = r["zeit_von"][:10]
        hour_key = r["zeit_von"][:13] + ":00:00"  # align to hour
        kwh = r["wh"] / 1000

        actual_gco2 = intensity_by_hour.get(hour_key, ceiling)

        daily_kwh[date] = daily_kwh.get(date, 0) + kwh
        daily_actual_co2[date] = daily_actual_co2.get(date, 0) + kwh * actual_gco2
        daily_ceiling_co2[date] = daily_ceiling_co2.get(date, 0) + kwh * ceiling

        hours_total += 1
        kwh_total += kwh
        if actual_gco2 > ceiling:
            hours_above += 1
            kwh_above += kwh

    # Build daily series
    daily_series = []
    for date in sorted(daily_kwh.keys()):
        kwh_day = daily_kwh[date]
        if kwh_day > 0:
            avg_actual = round(daily_actual_co2[date] / kwh_day, 1)
        else:
            avg_actual = 0
        daily_series.append({
            "date": date,
            "actual_gco2_per_kwh": avg_actual,
            "ceiling_gco2_per_kwh": ceiling,
            "actual_kg_co2": round(daily_actual_co2[date] / 1000, 4),
            "ceiling_kg_co2": round(daily_ceiling_co2[date] / 1000, 4),
        })

    total_actual_kg = sum(d["actual_kg_co2"] for d in daily_series)
    total_ceiling_kg = sum(d["ceiling_kg_co2"] for d in daily_series)

    result = {
        "ceiling_gco2_per_kwh": ceiling,
        "days": len(daily_series),
        "pct_readings_above_ceiling": round(hours_above / hours_total * 100, 1) if hours_total else 0,
        "pct_kwh_above_ceiling": round(kwh_above / kwh_total * 100, 1) if kwh_total else 0,
        "total_actual_kg_co2": round(total_actual_kg, 2),
        "total_ceiling_kg_co2": round(total_ceiling_kg, 2),
        "savings_vs_ceiling_kg": round(total_ceiling_kg - total_actual_kg, 2),
        "daily": daily_series,
    }
    log.info("GET /carbon/ceiling days=%d pct_above=%.1f%% savings=%.2fkg",
             days, result["pct_readings_above_ceiling"], result["savings_vs_ceiling_kg"])
    return result


@router.get("/carbon/cfe-score")
def get_cfe_score(
    days: int = Query(default=30, ge=7, le=365),
    threshold: int = Query(default=80, ge=10, le=100),
    granularity: Granularity = Query(default=Granularity.daily),
):
    """
    24/7 Carbon-Free Energy score.
    Evaluates hourly alignment between consumption and grid renewable generation.
    Returns overall metrics, a 24h-of-day profile, and a per-bucket series
    (matched vs total kWh) aligned to the requested granularity.
    """
    date_to = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    date_from = date_to - timedelta(days=days)
    fmt = "%Y-%m-%dT%H:%M:%S"

    readings = _fetch_readings(days, granularity)
    intensity_rows = get_grid_intensity(ENTSOE_ZONE, date_from.strftime(fmt), date_to.strftime(fmt))

    # Build lookups: hour_utc -> renewable_pct, gco2_per_kwh
    grid_by_hour = {r["hour_utc"]: r for r in intensity_rows}

    # Aggregate consumption by hour
    hourly_kwh: dict[str, float] = {}
    hour_to_date: dict[str, str] = {}
    for r in readings:
        hour_key = r["zeit_von"][:13] + ":00:00"
        hourly_kwh[hour_key] = hourly_kwh.get(hour_key, 0) + r["wh"] / 1000
        hour_to_date[hour_key] = r["zeit_von"][:10]

    # Calculate CFE metrics + per-bucket series
    cfe_threshold = threshold
    matched_kwh = 0.0
    total_kwh = 0.0
    bucketed: dict[str, dict[str, float]] = {}

    for hour, kwh in hourly_kwh.items():
        grid = grid_by_hour.get(hour)
        if not grid:
            continue
        renewable_pct = grid.get("renewable_pct", 0)
        total_kwh += kwh

        bucket = _bucket_key(hour_to_date[hour], granularity)
        slot = bucketed.setdefault(bucket, {"total_kwh": 0.0, "matched_kwh": 0.0})
        slot["total_kwh"] += kwh

        if renewable_pct >= cfe_threshold:
            matched_kwh += kwh
            slot["matched_kwh"] += kwh

    bucketed_series = [
        {
            "date": key,
            "total_kwh": round(v["total_kwh"], 3),
            "matched_kwh": round(v["matched_kwh"], 3),
        }
        for key, v in sorted(bucketed.items())
    ]

    cfe_score = round(matched_kwh / total_kwh * 100, 1) if total_kwh > 0 else 0

    # Aggregate by hour-of-day for load-shift insight
    hour_of_day_kwh: dict[int, float] = {}
    hour_of_day_renewable: dict[int, list] = {}
    for hour, kwh in hourly_kwh.items():
        h = int(hour[11:13])
        hour_of_day_kwh[h] = hour_of_day_kwh.get(h, 0) + kwh
        grid = grid_by_hour.get(hour)
        if grid:
            if h not in hour_of_day_renewable:
                hour_of_day_renewable[h] = []
            hour_of_day_renewable[h].append(grid.get("renewable_pct", 0))

    hourly_profile = []
    for h in range(24):
        kwh = hour_of_day_kwh.get(h, 0)
        rens = hour_of_day_renewable.get(h, [])
        avg_ren = round(sum(rens) / len(rens), 1) if rens else 0
        hourly_profile.append({
            "hour": h,
            "label": f"{h:02d}:00",
            "avg_kwh": round(kwh / max(days, 1), 3),
            "avg_renewable_pct": avg_ren,
        })

    # Find cleanest and dirtiest hours of day
    cleanest = max(hourly_profile, key=lambda x: x["avg_renewable_pct"])
    dirtiest = min(hourly_profile, key=lambda x: x["avg_renewable_pct"])

    result = {
        "cfe_score": cfe_score,
        "cfe_threshold_pct": cfe_threshold,
        "matched_kwh": round(matched_kwh, 2),
        "total_kwh": round(total_kwh, 2),
        "days": days,
        "cleanest_hour": cleanest["label"],
        "cleanest_renewable_pct": cleanest["avg_renewable_pct"],
        "dirtiest_hour": dirtiest["label"],
        "dirtiest_renewable_pct": dirtiest["avg_renewable_pct"],
        "hourly_profile": hourly_profile,
        "bucketed": bucketed_series,
        "granularity": granularity.value,
    }
    log.info("GET /carbon/cfe-score days=%d gran=%s threshold=%d%% score=%.1f%%",
             days, granularity.value, threshold, cfe_score)
    return result


@router.get("/simulator/scenarios")
def list_scenarios():
    """Return available what-if scenarios."""
    return get_scenarios()


class SimulationRequest(BaseModel):
    days: int = 30
    scenario_ids: list[str]


@router.post("/simulator/run")
def run_sim(req: SimulationRequest):
    """Run selected scenarios against actual consumption data."""
    t0 = time.perf_counter()
    readings = _fetch_readings(req.days)
    daily = _aggregate(readings, Granularity.daily)
    result = run_simulation(daily, req.scenario_ids)
    ms = round((time.perf_counter() - t0) * 1000, 1)
    log.info("POST /simulator/run days=%d scenarios=%s reduction=%.1f%% %dms",
             req.days, req.scenario_ids, result.get("reduction_pct", 0), ms)
    return result


@router.get("/benchmarks")
def get_benchmarks(days: int = Query(default=30, ge=7, le=365)):
    """Compare annualised consumption against Vienna averages and 2040 target."""
    readings = _fetch_readings(days)
    total_kwh = sum(r["wh"] for r in readings) / 1000
    actual_days = len({r["zeit_von"][:10] for r in readings})
    annualised = (total_kwh / actual_days) * 365 if actual_days > 0 else 0
    result = get_benchmark_summary(annualised)
    log.info("GET /benchmarks days=%d annualised=%.0fkWh vs_avg=%.1f%%",
             days, annualised, result.get("vs_avg_pct", 0))
    return result

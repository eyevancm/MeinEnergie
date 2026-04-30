"""
ENTSO-E Transparency Platform client.
Fetches hourly generation mix for Austria and calculates weighted carbon intensity.
"""

import json
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from pathlib import Path

import httpx

from backend.config import ENTSOE_API_TOKEN, ENTSOE_ZONE

ENTSOE_BASE_URL = "https://web-api.tp.entsoe.eu/api"

# Load IPCC lifecycle emission factors
_ef_data = json.loads(
    (Path(__file__).parent.parent.parent / "data" / "emission_factors.json").read_text()
)
EMISSION_FACTORS = _ef_data["per_source_lifecycle_gco2_per_kwh"]

# Map ENTSO-E B-codes to our emission factor keys
# See: https://transparency.entsoe.eu/content/static_content/Static%20content/web%20api/Guide.html
PSRTYPE_MAP = {
    "B01": "biomass",
    "B02": "coal",          # Fossil Brown coal / Lignite
    "B04": "gas",           # Fossil Gas
    "B05": "coal",          # Fossil Hard coal
    "B06": "oil",           # Fossil Oil
    "B09": "geothermal",
    "B10": "hydro",         # Hydro Pumped Storage
    "B11": "hydro",         # Hydro Run-of-river and poundage
    "B12": "hydro",         # Hydro Water Reservoir
    "B14": "nuclear",
    "B15": "wind_onshore",  # Other renewable (approximate)
    "B16": "solar",
    "B17": "waste",
    "B18": "wind_offshore",
    "B19": "wind_onshore",
    "B20": "gas",           # Other (approximate as gas)
}

# Sources considered renewable for CFE score
RENEWABLE_SOURCES = {"hydro", "wind_onshore", "wind_offshore", "solar", "geothermal"}


def _entsoe_timestamp(dt: datetime) -> str:
    """Format datetime as ENTSO-E expects: YYYYMMDDHHMM (UTC)."""
    return dt.strftime("%Y%m%d%H%M")


def fetch_generation_mix(date_from: datetime, date_to: datetime, zone: str) -> dict[str, list[dict]]:
    """
    Fetch actual generation per production type from ENTSO-E.
    Returns {psrtype_code: [{hour_utc, mwh}, ...]}.
    """
    params = {
        "securityToken": ENTSOE_API_TOKEN,
        "documentType": "A75",       # Actual generation per type
        "processType": "A16",        # Realised
        "in_Domain": zone,
        "periodStart": _entsoe_timestamp(date_from),
        "periodEnd": _entsoe_timestamp(date_to),
    }

    resp = httpx.get(ENTSOE_BASE_URL, params=params, timeout=60)
    resp.raise_for_status()

    return _parse_generation_xml(resp.text)


def _parse_generation_xml(xml_text: str) -> dict[str, list[dict]]:
    """Parse ENTSO-E A75 XML response into {psrtype: [{hour_utc, mwh}, ...]}."""
    ns = {"ns": "urn:iec62325.351:tc57wg16:451-6:generationloaddocument:3:0"}
    root = ET.fromstring(xml_text)

    result: dict[str, list[dict]] = {}

    for ts in root.findall(".//ns:TimeSeries", ns):
        psr_el = ts.find(".//ns:MktPSRType/ns:psrType", ns)
        if psr_el is None:
            continue
        psr_type = psr_el.text

        for period in ts.findall("ns:Period", ns):
            start_el = period.find("ns:timeInterval/ns:start", ns)
            if start_el is None:
                continue
            # Parse ISO format: 2026-03-18T23:00Z
            start_str = start_el.text.replace("Z", "+00:00")
            period_start = datetime.fromisoformat(start_str).replace(tzinfo=None)

            res_el = period.find("ns:resolution", ns)
            # Resolution is typically PT60M (hourly) or PT15M
            resolution_minutes = 60
            if res_el is not None and "15" in res_el.text:
                resolution_minutes = 15

            if psr_type not in result:
                result[psr_type] = []

            for point in period.findall("ns:Point", ns):
                position = int(point.find("ns:position", ns).text)
                quantity = float(point.find("ns:quantity", ns).text)
                hour_utc = period_start + timedelta(minutes=(position - 1) * resolution_minutes)

                result[psr_type].append({
                    "hour_utc": hour_utc.strftime("%Y-%m-%dT%H:00:00"),
                    "mwh": quantity,
                })

    return result


def calculate_hourly_intensity(generation_mix: dict[str, list[dict]]) -> list[dict]:
    """
    Calculate weighted carbon intensity (gCO2/kWh) per hour from generation mix.
    Also calculates renewable percentage per hour.
    Returns sorted list of {hour_utc, gco2_per_kwh, renewable_pct}.
    """
    # Aggregate by hour: {hour_utc: {source_key: total_mwh}}
    hourly: dict[str, dict[str, float]] = {}

    for psr_type, points in generation_mix.items():
        source_key = PSRTYPE_MAP.get(psr_type)
        if source_key is None:
            continue

        for p in points:
            hour = p["hour_utc"]
            if hour not in hourly:
                hourly[hour] = {}
            hourly[hour][source_key] = hourly[hour].get(source_key, 0) + p["mwh"]

    results = []
    for hour in sorted(hourly.keys()):
        sources = hourly[hour]
        total_mwh = sum(sources.values())
        if total_mwh <= 0:
            continue

        # Weighted average emission intensity
        weighted_co2 = sum(
            mwh * EMISSION_FACTORS.get(src, 200)  # 200 as fallback
            for src, mwh in sources.items()
        )
        gco2_per_kwh = round(weighted_co2 / total_mwh, 1)

        # Renewable share
        renewable_mwh = sum(
            mwh for src, mwh in sources.items() if src in RENEWABLE_SOURCES
        )
        renewable_pct = round(renewable_mwh / total_mwh * 100, 1)

        results.append({
            "hour_utc": hour,
            "gco2_per_kwh": gco2_per_kwh,
            "renewable_pct": renewable_pct,
        })

    return results


def fetch_and_calculate(date_from: datetime, date_to: datetime, zone: str = ENTSOE_ZONE) -> list[dict]:
    """Full pipeline: fetch ENTSO-E data → calculate hourly intensity."""
    mix = fetch_generation_mix(date_from, date_to, zone)
    return calculate_hourly_intensity(mix)

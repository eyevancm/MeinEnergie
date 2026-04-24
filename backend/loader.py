"""
Loads consumption and grid intensity data into SQLite on app startup.
Uses mock data or live APIs depending on config flags.
"""

import json
from datetime import datetime, timedelta
from pathlib import Path

from backend.db import insert_readings, insert_grid_intensity, insert_day_ahead_prices
from backend.config import USE_MOCK_DATA, USE_MOCK_GRID_DATA, USE_MOCK_PRICE_DATA

DATA_DIR = Path(__file__).parent.parent / "data"
MOCK_CONSUMPTION_PATH = DATA_DIR / "mock_consumption.json"
MOCK_GRID_PATH = DATA_DIR / "mock_grid_intensity.json"
MOCK_PRICES_PATH = DATA_DIR / "mock_day_ahead_prices.json"


def load_mock_consumption():
    with open(MOCK_CONSUMPTION_PATH) as f:
        response = json.load(f)

    zaehlpunkt = response["zaehlpunkt"]
    for zaehlwerk in response["zaehlwerke"]:
        insert_readings(zaehlpunkt, zaehlwerk["messwerte"])

    total = sum(len(zw["messwerte"]) for zw in response["zaehlwerke"])
    print(f"[loader] Loaded {total} mock readings for {zaehlpunkt}")
    return zaehlpunkt


def load_mock_grid():
    with open(MOCK_GRID_PATH) as f:
        records = json.load(f)
    insert_grid_intensity(records)
    print(f"[loader] Loaded {len(records)} mock grid intensity records")


def load_live_consumption():
    from backend.services.wiener_netze import get_zaehlpunkte, get_messwerte

    zps = get_zaehlpunkte()
    if not zps:
        raise RuntimeError("No Zählpunkte found for this account")

    zaehlpunkt = zps[0]["zaehlpunkt"]
    now = datetime.now()
    date_to = now.strftime("%Y-%m-%d")
    date_from = (now - timedelta(days=365)).strftime("%Y-%m-%d")

    data = get_messwerte(zaehlpunkt, date_from, date_to)
    for zaehlwerk in data.get("zaehlwerke", []):
        insert_readings(zaehlpunkt, zaehlwerk["messwerte"])

    total = sum(len(zw["messwerte"]) for zw in data.get("zaehlwerke", []))
    print(f"[loader] Loaded {total} live readings for {zaehlpunkt}")
    return zaehlpunkt


def load_live_grid():
    from backend.services.entsoe import fetch_and_calculate
    from backend.config import ENTSOE_ZONE

    # ENTSO-E times out on full-year single queries. Fetch in ~30-day chunks.
    end = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    start = end - timedelta(days=365)

    all_records: list[dict] = []
    chunk_start = start
    while chunk_start < end:
        chunk_end = min(chunk_start + timedelta(days=30), end)
        try:
            all_records.extend(fetch_and_calculate(chunk_start, chunk_end))
        except Exception as e:
            print(f"[loader] ENTSO-E chunk {chunk_start.date()}–{chunk_end.date()} failed: {e}")
        chunk_start = chunk_end

    rows = [
        {"hour_utc": r["hour_utc"], "zone": ENTSOE_ZONE,
         "gco2_per_kwh": r["gco2_per_kwh"],
         "renewable_pct": r["renewable_pct"], "source": "entsoe"}
        for r in all_records
    ]
    if not rows:
        raise RuntimeError("ENTSO-E returned no data across all chunks")
    insert_grid_intensity(rows)
    print(f"[loader] Loaded {len(rows)} ENTSO-E grid intensity records")


def load_data() -> str:
    """Load all data sources. Returns the zaehlpunkt ID."""
    # Consumption data
    if USE_MOCK_DATA:
        zaehlpunkt = load_mock_consumption()
    else:
        try:
            zaehlpunkt = load_live_consumption()
        except Exception as e:
            print(f"[loader] Wiener Netze fetch failed: {e}")
            print("[loader] Falling back to mock consumption data")
            zaehlpunkt = load_mock_consumption()

    # Grid carbon intensity
    if USE_MOCK_GRID_DATA:
        load_mock_grid()
    else:
        try:
            load_live_grid()
        except Exception as e:
            print(f"[loader] ENTSO-E fetch failed: {e}")
            print("[loader] Falling back to mock grid data")
            load_mock_grid()

    # Day-ahead prices
    if USE_MOCK_PRICE_DATA:
        try:
            load_mock_prices()
        except FileNotFoundError:
            print("[loader] mock_day_ahead_prices.json not found — skipping price load")

    return zaehlpunkt


def load_mock_prices():
    with open(MOCK_PRICES_PATH) as f:
        records = json.load(f)
    insert_day_ahead_prices(records)
    print(f"[loader] Loaded {len(records)} mock day-ahead price records")

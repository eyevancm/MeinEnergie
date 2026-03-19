"""
SQLite storage for consumption readings.
Acts as a local cache so we don't hit the Wiener Netze API on every request.
"""

import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "meinenergie.db"


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # rows behave like dicts
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    """Create tables if they don't exist yet. Called once on app startup."""
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS consumption_readings (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                zaehlpunkt  TEXT    NOT NULL,
                zeit_von    TEXT    NOT NULL,
                zeit_bis    TEXT    NOT NULL,
                wh          INTEGER NOT NULL,
                qualitaet   TEXT    NOT NULL,
                UNIQUE (zaehlpunkt, zeit_von)
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_zp_von
            ON consumption_readings (zaehlpunkt, zeit_von)
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS grid_carbon_intensity (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                hour_utc        TEXT    NOT NULL,
                zone            TEXT    NOT NULL,
                gco2_per_kwh    REAL    NOT NULL,
                renewable_pct   REAL,
                source          TEXT    NOT NULL DEFAULT 'mock',
                UNIQUE (zone, hour_utc)
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_grid_hour
            ON grid_carbon_intensity (zone, hour_utc)
        """)


def insert_readings(zaehlpunkt: str, readings: list[dict]):
    """
    Insert a list of readings. Skips duplicates (same meter + timestamp).
    Each reading dict must have: zeitVon, zeitBis, messwert, qualitaet.
    """
    with get_conn() as conn:
        conn.executemany(
            """
            INSERT OR IGNORE INTO consumption_readings
                (zaehlpunkt, zeit_von, zeit_bis, wh, qualitaet)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                (zaehlpunkt, r["zeitVon"], r["zeitBis"], r["messwert"], r["qualitaet"])
                for r in readings
            ],
        )


def get_readings(zaehlpunkt: str, date_from: str, date_to: str) -> list[dict]:
    """
    Return readings for a meter between date_from and date_to (ISO strings).
    Results are ordered by time ascending.
    """
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT zeit_von, zeit_bis, wh, qualitaet
            FROM consumption_readings
            WHERE zaehlpunkt = ?
              AND zeit_von >= ?
              AND zeit_von < ?
            ORDER BY zeit_von ASC
            """,
            (zaehlpunkt, date_from, date_to),
        ).fetchall()
    return [dict(row) for row in rows]


def insert_grid_intensity(rows: list[dict]):
    """
    Insert hourly grid carbon intensity records.
    Each dict must have: hour_utc, zone, gco2_per_kwh, renewable_pct, source.
    """
    with get_conn() as conn:
        conn.executemany(
            """
            INSERT OR IGNORE INTO grid_carbon_intensity
                (hour_utc, zone, gco2_per_kwh, renewable_pct, source)
            VALUES (?, ?, ?, ?, ?)
            """,
            [(r["hour_utc"], r["zone"], r["gco2_per_kwh"],
              r.get("renewable_pct"), r["source"]) for r in rows],
        )


def get_grid_intensity(zone: str, date_from: str, date_to: str) -> list[dict]:
    """Return hourly grid carbon intensity records for a zone and time range."""
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT hour_utc, gco2_per_kwh, renewable_pct, source
            FROM grid_carbon_intensity
            WHERE zone = ?
              AND hour_utc >= ?
              AND hour_utc < ?
            ORDER BY hour_utc ASC
            """,
            (zone, date_from, date_to),
        ).fetchall()
    return [dict(row) for row in rows]


def has_data_for_date(zaehlpunkt: str, date: str) -> bool:
    """
    Check if we already have readings for a given date (YYYY-MM-DD).
    Used to avoid re-fetching data we've already cached.
    """
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) as cnt
            FROM consumption_readings
            WHERE zaehlpunkt = ?
              AND zeit_von >= ?
              AND zeit_von < date(?, '+1 day')
            """,
            (zaehlpunkt, date, date),
        ).fetchone()
    return row["cnt"] > 0

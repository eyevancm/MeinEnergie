"""
SQLite storage for MeinEnergie data.
Acts as a local cache so we don't hit the Wiener Netze API on every request.
"""

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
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
        conn.execute("""
            CREATE TABLE IF NOT EXISTS day_ahead_prices (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                hour_utc    TEXT    NOT NULL,
                zone        TEXT    NOT NULL,
                eur_per_mwh REAL    NOT NULL,
                is_negative INTEGER NOT NULL DEFAULT 0,
                source      TEXT    NOT NULL DEFAULT 'mock',
                UNIQUE (zone, hour_utc)
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_price_hour
            ON day_ahead_prices (zone, hour_utc)
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS life_events (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id     TEXT    NOT NULL DEFAULT 'default',
                date        TEXT    NOT NULL,
                event_type  TEXT    NOT NULL,
                description TEXT    NOT NULL DEFAULT '',
                params_json TEXT,
                created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_events_user_date
            ON life_events (user_id, date)
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS user_preferences (
                user_id                TEXT    PRIMARY KEY DEFAULT 'default',
                persons                INTEGER NOT NULL DEFAULT 4,
                apartment_m2           REAL    NOT NULL DEFAULT 75,
                heating_type           TEXT    NOT NULL DEFAULT 'district_heat',
                commute_mode           TEXT    NOT NULL DEFAULT 'transit',
                commute_km_per_day     REAL    NOT NULL DEFAULT 10.0,
                commute_days_per_week  INTEGER NOT NULL DEFAULT 5,
                vehicle_type           TEXT,
                wfh_days_per_week      INTEGER NOT NULL DEFAULT 0,
                updated_at             TEXT    NOT NULL DEFAULT (datetime('now'))
            )
        """)
        conn.execute("""
            INSERT OR IGNORE INTO user_preferences (user_id) VALUES ('default')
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


# ── Day-ahead prices ──────────────────────────────────────────────────────────

def insert_day_ahead_prices(rows: list[dict]):
    with get_conn() as conn:
        conn.executemany(
            """
            INSERT OR IGNORE INTO day_ahead_prices
                (hour_utc, zone, eur_per_mwh, is_negative, source)
            VALUES (?, ?, ?, ?, ?)
            """,
            [(r["hour_utc"], r["zone"], r["eur_per_mwh"],
              int(r["is_negative"]), r["source"]) for r in rows],
        )


def get_day_ahead_prices(zone: str, date_from: str, date_to: str) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT hour_utc, zone, eur_per_mwh, is_negative, source
            FROM day_ahead_prices
            WHERE zone = ?
              AND hour_utc >= ?
              AND hour_utc < ?
            ORDER BY hour_utc ASC
            """,
            (zone, date_from, date_to),
        ).fetchall()
    return [dict(r) for r in rows]


def get_negative_price_monthly_counts(zone: str, months: int = 12) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT strftime('%Y-%m', hour_utc) AS month,
                   SUM(is_negative)             AS count,
                   COUNT(*)                     AS total_hours
            FROM day_ahead_prices
            WHERE zone = ?
            GROUP BY month
            ORDER BY month DESC
            LIMIT ?
            """,
            (zone, months),
        ).fetchall()
    return sorted([dict(r) for r in rows], key=lambda r: r["month"])


# ── Life events ───────────────────────────────────────────────────────────────

def insert_event(user_id: str, date: str, event_type: str,
                 description: str, params_json: str | None) -> int:
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO life_events (user_id, date, event_type, description, params_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, date, event_type, description or "", params_json),
        )
    return cur.lastrowid


def get_events(user_id: str, event_type: str | None = None) -> list[dict]:
    with get_conn() as conn:
        if event_type:
            rows = conn.execute(
                """
                SELECT id, user_id, date, event_type, description, params_json, created_at
                FROM life_events
                WHERE user_id = ? AND event_type = ?
                ORDER BY date DESC
                """,
                (user_id, event_type),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT id, user_id, date, event_type, description, params_json, created_at
                FROM life_events
                WHERE user_id = ?
                ORDER BY date DESC
                """,
                (user_id,),
            ).fetchall()
    return [dict(r) for r in rows]


def get_event(event_id: int) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, user_id, date, event_type, description, params_json, created_at "
            "FROM life_events WHERE id = ?",
            (event_id,),
        ).fetchone()
    return dict(row) if row else None


def delete_event(event_id: int) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM life_events WHERE id = ?", (event_id,))


# ── User preferences (profile) ────────────────────────────────────────────────

def get_profile(user_id: str = "default") -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM user_preferences WHERE user_id = ?", (user_id,)
        ).fetchone()
    return dict(row) if row else None


def upsert_profile(user_id: str, fields: dict) -> dict:
    if not fields:
        return get_profile(user_id)
    allowed = {
        "persons", "apartment_m2", "heating_type", "commute_mode",
        "commute_km_per_day", "commute_days_per_week", "vehicle_type",
        "wfh_days_per_week",
    }
    safe = {k: v for k, v in fields.items() if k in allowed}
    safe["updated_at"] = datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    set_clause = ", ".join(f"{k} = ?" for k in safe)
    with get_conn() as conn:
        conn.execute(
            f"UPDATE user_preferences SET {set_clause} WHERE user_id = ?",
            (*safe.values(), user_id),
        )
    return get_profile(user_id)


# ── Existing helpers ───────────────────────────────────────────────────────────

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

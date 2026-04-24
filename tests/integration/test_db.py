"""
AC: backend.db exposes CRUD for day_ahead_prices, life_events, and user_preferences.
All three tables are created by init_db(). All functions follow the get_conn() pattern.
"""
import pytest
import backend.db as db


def test_init_db_creates_all_five_tables(tmp_db):
    with db.get_conn() as conn:
        tables = {row[0] for row in conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()}
    assert {"consumption_readings", "grid_carbon_intensity",
            "day_ahead_prices", "life_events", "user_preferences"} <= tables


def test_default_profile_row_exists_after_init(tmp_db):
    profile = db.get_profile()
    assert profile["user_id"] == "default"
    assert profile["persons"] == 4
    assert profile["apartment_m2"] == 75


def test_insert_prices_idempotent(tmp_db):
    """AC: INSERT OR IGNORE — inserting the same hour twice keeps exactly one row."""
    row = {"hour_utc": "2025-01-01T00:00:00", "zone": "10YAT-APG------L",
           "eur_per_mwh": 42.0, "is_negative": False, "source": "mock"}
    db.insert_day_ahead_prices([row])
    db.insert_day_ahead_prices([row])
    result = db.get_day_ahead_prices("10YAT-APG------L", "2025-01-01", "2025-01-02")
    assert len(result) == 1


def test_get_day_ahead_prices_filters_by_date(tmp_db):
    """AC: date filter returns only records within [date_from, date_to)."""
    rows = [
        {"hour_utc": f"2025-01-0{d}T{h:02d}:00:00", "zone": "10YAT-APG------L",
         "eur_per_mwh": 40.0, "is_negative": False, "source": "mock"}
        for d in (1, 2, 3) for h in range(24)
    ]
    db.insert_day_ahead_prices(rows)
    result = db.get_day_ahead_prices("10YAT-APG------L", "2025-01-02", "2025-01-03")
    assert len(result) == 24


def test_negative_monthly_counts(tmp_db):
    """AC: counts negative-price records grouped by calendar month."""
    rows = (
        [{"hour_utc": f"2025-04-01T{h:02d}:00:00", "zone": "10YAT-APG------L",
          "eur_per_mwh": -5.0, "is_negative": True, "source": "mock"} for h in range(5)]
        + [{"hour_utc": f"2025-05-01T{h:02d}:00:00", "zone": "10YAT-APG------L",
            "eur_per_mwh": -3.0, "is_negative": True, "source": "mock"} for h in range(3)]
    )
    db.insert_day_ahead_prices(rows)
    result = db.get_negative_price_monthly_counts("10YAT-APG------L", months=3)
    april = next((r for r in result if r["month"] == "2025-04"), None)
    assert april is not None
    assert april["count"] == 5


def test_insert_and_list_events(tmp_db):
    eid = db.insert_event("default", "2025-11-03", "new_appliance",
                          "Dishwasher", '{"type": "dishwasher"}')
    assert isinstance(eid, int)
    events = db.get_events("default")
    assert len(events) == 1
    assert events[0]["event_type"] == "new_appliance"


def test_get_events_filters_by_type(tmp_db):
    db.insert_event("default", "2025-11-03", "new_appliance", "", None)
    db.insert_event("default", "2025-11-10", "wfh_change", "", None)
    result = db.get_events("default", event_type="wfh_change")
    assert len(result) == 1
    assert result[0]["event_type"] == "wfh_change"


def test_delete_event(tmp_db):
    eid = db.insert_event("default", "2025-11-03", "custom", "", None)
    db.delete_event(eid)
    assert db.get_event(eid) is None


def test_delete_nonexistent_event_does_not_raise(tmp_db):
    db.delete_event(9999)


def test_get_nonexistent_event_returns_none(tmp_db):
    assert db.get_event(9999) is None


def test_upsert_profile_partial_update(tmp_db):
    """AC: only the provided fields are changed; all others keep defaults."""
    db.upsert_profile("default", {"persons": 3})
    profile = db.get_profile()
    assert profile["persons"] == 3
    assert profile["apartment_m2"] == 75


def test_upsert_profile_sets_valid_updated_at(tmp_db):
    """AC: updated_at is set server-side to a valid ISO datetime on every upsert."""
    from datetime import datetime
    db.upsert_profile("default", {"persons": 3})
    updated_at = db.get_profile()["updated_at"]
    datetime.fromisoformat(updated_at)  # raises if not a valid ISO string

"""
AC: data/generate_mock_prices.py produces a valid 365-day hourly AT day-ahead price dataset.

Run the generator before running these tests:
    python data/generate_mock_prices.py
"""
import json
import pytest
from pathlib import Path
from datetime import datetime

PRICES_FILE = Path("data/mock_day_ahead_prices.json")


@pytest.fixture(scope="module")
def records():
    assert PRICES_FILE.exists(), (
        "data/mock_day_ahead_prices.json not found — "
        "run: python data/generate_mock_prices.py"
    )
    return json.loads(PRICES_FILE.read_text())


def test_record_count(records):
    """AC: exactly 8760 records (365 days × 24 hours)."""
    assert len(records) == 8760


def test_no_duplicate_hours(records):
    """AC: each hour_utc is unique."""
    hours = [r["hour_utc"] for r in records]
    assert len(hours) == len(set(hours))


def test_all_same_zone(records):
    """AC: all records belong to the AT bidding zone."""
    assert all(r["zone"] == "10YAT-APG------L" for r in records)


def test_price_bounds(records):
    """AC: all prices within [-40, 120] EUR/MWh."""
    assert all(-40.0 <= r["eur_per_mwh"] <= 120.0 for r in records)


def test_negative_flag_consistent(records):
    """AC: is_negative flag matches eur_per_mwh < 0 with no inconsistencies."""
    for r in records:
        assert r["is_negative"] == (r["eur_per_mwh"] < 0)


def test_negative_price_count_in_range(records):
    """AC: 150–300 negative-price hours per year (~1.7–3.4%)."""
    count = sum(1 for r in records if r["is_negative"])
    assert 150 <= count <= 300, f"Got {count} negative-price hours (expected 150–300)"


def test_negative_price_season_and_hour(records):
    """AC: negative prices only occur 09:00–14:00 in months April–September."""
    for r in records:
        if r["is_negative"]:
            dt = datetime.fromisoformat(r["hour_utc"])
            assert dt.month in {4, 5, 6, 7, 8, 9}, (
                f"Negative price in month {dt.month} (expected Apr–Sep only)"
            )
            assert 9 <= dt.hour <= 14, (
                f"Negative price at hour {dt.hour} (expected 09–14 only)"
            )


def test_date_range_covers_365_days(records):
    """AC: dataset spans at least 364 consecutive days."""
    hours = sorted(r["hour_utc"] for r in records)
    start = datetime.fromisoformat(hours[0])
    end = datetime.fromisoformat(hours[-1])
    assert (end - start).days >= 364

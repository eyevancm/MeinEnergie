"""
AC: GET /api/prices?days=N returns an hourly series with a pre-computed summary.
    GET /api/prices/negative-hours?months=N returns monthly negative-price counts.
    days > 365 returns 422. Summary counts must match the returned series.
"""


def test_prices_returns_200(client):
    r = client.get("/api/prices?days=7")
    assert r.status_code == 200


def test_prices_hour_count(client):
    """AC: response contains exactly days × 24 hourly records."""
    r = client.get("/api/prices?days=7")
    assert len(r.json()["hours"]) == 7 * 24


def test_prices_summary_has_required_fields(client):
    summary = client.get("/api/prices?days=7").json()["summary"]
    for key in ["avg_eur_per_mwh", "min_eur_per_mwh", "max_eur_per_mwh",
                "negative_hours_count", "negative_hours_pct"]:
        assert key in summary


def test_prices_summary_negative_count_matches_series(client):
    """AC: summary.negative_hours_count equals the count of is_negative=True in hours."""
    body = client.get("/api/prices?days=7").json()
    neg_count = sum(1 for h in body["hours"] if h["is_negative"])
    assert body["summary"]["negative_hours_count"] == neg_count


def test_prices_days_above_365_returns_422(client):
    r = client.get("/api/prices?days=366")
    assert r.status_code == 422


def test_negative_hours_monthly_has_required_fields(client):
    r = client.get("/api/prices/negative-hours?months=3")
    assert r.status_code == 200
    for entry in r.json():
        for key in ["month", "count", "total_hours"]:
            assert key in entry


def test_negative_hours_annual_total_in_range(client):
    """AC: total negative-price hours across 12 months is 150–300 (matches generator spec)."""
    r = client.get("/api/prices/negative-hours?months=12")
    total = sum(e["count"] for e in r.json())
    assert 150 <= total <= 300, f"Got {total} total negative-price hours (expected 150–300)"

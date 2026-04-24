"""
AC: GET /api/grid-signal?days=N returns hourly signal series, percentage summary,
    current signal for the most recent hour, and the threshold constants used.
    Summary green+amber+red percentages sum to 100. Each hour's signal is
    derivable from its own gco2 and price values using the returned thresholds.
"""


def test_grid_signal_returns_200(client):
    r = client.get("/api/grid-signal?days=1")
    assert r.status_code == 200


def test_grid_signal_has_required_keys(client):
    body = client.get("/api/grid-signal?days=1").json()
    for key in ["hours", "summary", "current", "thresholds"]:
        assert key in body


def test_summary_percentages_sum_to_100(client):
    s = client.get("/api/grid-signal?days=7").json()["summary"]
    total = s["green_pct"] + s["amber_pct"] + s["red_pct"]
    assert abs(total - 100.0) < 0.1


def test_current_signal_is_valid_enum(client):
    current = client.get("/api/grid-signal?days=1").json()["current"]
    assert current["signal"] in {"green", "amber", "red"}


def test_hour_signals_consistent_with_thresholds(client):
    """AC: each hour's signal is reproducible from its gco2 + price using the returned thresholds."""
    body = client.get("/api/grid-signal?days=1").json()
    t = body["thresholds"]
    for h in body["hours"]:
        if h["gco2_per_kwh"] < t["green_max_gco2"] and h["eur_per_mwh"] < t["green_max_price"]:
            assert h["signal"] == "green"
        elif h["gco2_per_kwh"] > t["red_min_gco2"] or h["eur_per_mwh"] > t["red_min_price"]:
            assert h["signal"] == "red"
        else:
            assert h["signal"] == "amber"

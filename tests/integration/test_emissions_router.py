"""
AC: GET /api/transport/emissions reads the active profile and returns annual CO2.
    GET /api/heating/estimate reads the active profile and returns annual CO2 + investment delta.
    GET /api/emissions/total returns three domain blocks whose kg_co2 values sum exactly
    to total_kg_co2, and breakdown_pct sums to 100.
"""
import pytest


# ── Transport ──────────────────────────────────────────────────────────────

def test_transport_emissions_returns_200(client):
    r = client.get("/api/transport/emissions")
    assert r.status_code == 200


def test_transport_emissions_has_required_fields(client):
    body = client.get("/api/transport/emissions").json()
    for key in ["annual_kg_co2", "weekly_kg_co2", "monthly_kg_co2",
                "office_days_per_week", "wfh_comparison", "sources"]:
        assert key in body


def test_transport_emissions_reflect_profile(client):
    """AC: returned value matches the formula for the current profile settings."""
    client.put("/api/profile", json={
        "commute_mode": "car", "vehicle_type": "ice",
        "commute_km_per_day": 15.0, "commute_days_per_week": 5, "wfh_days_per_week": 0,
    })
    r = client.get("/api/transport/emissions")
    assert r.json()["annual_kg_co2"] == pytest.approx(1404.0, rel=1e-2)


# ── Heating ────────────────────────────────────────────────────────────────

def test_heating_estimate_returns_200(client):
    r = client.get("/api/heating/estimate")
    assert r.status_code == 200


def test_heating_estimate_has_required_fields(client):
    body = client.get("/api/heating/estimate").json()
    for key in ["annual_kg_co2", "demand_kwh_per_year", "investment_delta", "sources"]:
        assert key in body


def test_heating_estimate_reflects_profile(client):
    """AC: returned value matches formula for the current profile settings."""
    client.put("/api/profile", json={"heating_type": "gas", "apartment_m2": 75})
    r = client.get("/api/heating/estimate")
    assert r.json()["annual_kg_co2"] == pytest.approx(1836.0, rel=1e-2)


# ── Total ──────────────────────────────────────────────────────────────────

def test_total_emissions_returns_200(client):
    r = client.get("/api/emissions/total")
    assert r.status_code == 200


def test_total_emissions_has_three_domain_blocks(client):
    body = client.get("/api/emissions/total").json()
    for domain in ["electricity", "transport", "heating"]:
        assert domain in body
        assert "kg_co2" in body[domain]
        assert "source" in body[domain]


def test_total_equals_sum_of_domains(client):
    """AC: total_kg_co2 == electricity + transport + heating (no rounding divergence)."""
    body = client.get("/api/emissions/total").json()
    computed = (body["electricity"]["kg_co2"]
                + body["transport"]["kg_co2"]
                + body["heating"]["kg_co2"])
    assert abs(body["total_kg_co2"] - computed) < 0.01


def test_breakdown_pct_sums_to_100(client):
    pcts = client.get("/api/emissions/total").json()["breakdown_pct"]
    assert abs(sum(pcts.values()) - 100.0) < 0.1

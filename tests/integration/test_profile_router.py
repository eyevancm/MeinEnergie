"""
AC: GET /api/profile returns household settings; never 404.
    PUT /api/profile updates only the provided fields (partial update).
    Validation: commute_mode=car requires vehicle_type; wfh_days ≤ commute_days;
                invalid enum values return 422.
"""
from datetime import datetime


def test_get_profile_returns_200(client):
    r = client.get("/api/profile")
    assert r.status_code == 200


def test_get_profile_has_required_fields(client):
    body = client.get("/api/profile").json()
    for key in ["persons", "apartment_m2", "heating_type", "commute_mode",
                "commute_km_per_day", "commute_days_per_week", "wfh_days_per_week",
                "updated_at"]:
        assert key in body


def test_get_profile_default_values(client):
    body = client.get("/api/profile").json()
    assert body["persons"] == 4
    assert body["apartment_m2"] == 75
    assert body["heating_type"] == "district_heat"


def test_put_profile_partial_update(client):
    """AC: unspecified fields keep their current values."""
    r = client.put("/api/profile", json={"persons": 3})
    assert r.status_code == 200
    assert r.json()["persons"] == 3
    assert r.json()["apartment_m2"] == 75


def test_put_profile_car_without_vehicle_type_returns_422(client):
    r = client.put("/api/profile", json={"commute_mode": "car"})
    assert r.status_code == 422


def test_put_profile_wfh_exceeds_commute_days_returns_422(client):
    r = client.put("/api/profile", json={"commute_days_per_week": 3, "wfh_days_per_week": 5})
    assert r.status_code == 422


def test_put_profile_invalid_heating_type_returns_422(client):
    r = client.put("/api/profile", json={"heating_type": "nuclear"})
    assert r.status_code == 422


def test_put_profile_updated_at_is_recent(client):
    """AC: updated_at is set server-side — value is within 5 seconds of now."""
    r = client.put("/api/profile", json={"persons": 2})
    assert r.status_code == 200
    updated = datetime.fromisoformat(r.json()["updated_at"])
    assert (datetime.now() - updated).seconds < 5

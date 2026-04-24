"""
AC: POST /api/events creates life events with validation.
    GET /api/events lists all events (empty list on fresh DB, not 404).
    DELETE /api/events/{id} returns 204; 404 for unknown ID.
    GET /api/events/{id}/analysis returns 30-day before/after consumption windows.
    Events within ±30 days of each other produce a non-null note on analysis.
"""

VALID_EVENT_TYPES = [
    "wfh_change", "new_appliance", "appliance_removed", "household_change",
    "heating_change", "pv_installed", "ev_acquired", "provider_switch",
    "renovation", "seasonal", "custom",
]


def test_list_events_empty_on_fresh_db(client):
    r = client.get("/api/events")
    assert r.status_code == 200
    assert r.json() == []


def test_create_event_returns_201(client):
    r = client.post("/api/events", json={
        "date": "2025-11-03",
        "event_type": "new_appliance",
        "description": "Dishwasher",
    })
    assert r.status_code == 201
    assert "id" in r.json()


def test_create_event_invalid_type_returns_422(client):
    r = client.post("/api/events", json={
        "date": "2025-11-03",
        "event_type": "rocket_launch",
    })
    assert r.status_code == 422
    assert "valid types" in r.json()["detail"].lower()


def test_create_event_invalid_date_format_returns_422(client):
    r = client.post("/api/events", json={
        "date": "03-11-2025",
        "event_type": "custom",
    })
    assert r.status_code == 422


def test_delete_event_returns_204(client):
    eid = client.post("/api/events", json={
        "date": "2025-11-03", "event_type": "custom",
    }).json()["id"]
    r = client.delete(f"/api/events/{eid}")
    assert r.status_code == 204


def test_delete_nonexistent_event_returns_404(client):
    r = client.delete("/api/events/9999")
    assert r.status_code == 404


def test_analysis_returns_required_sections(client):
    eid = client.post("/api/events", json={
        "date": "2025-06-15", "event_type": "new_appliance",
    }).json()["id"]
    r = client.get(f"/api/events/{eid}/analysis")
    assert r.status_code == 200
    for section in ["event", "before", "after", "delta"]:
        assert section in r.json()


def test_analysis_delta_sign_correct(client):
    """AC: delta is negative when after avg < before avg."""
    eid = client.post("/api/events", json={
        "date": "2025-06-15", "event_type": "new_appliance",
    }).json()["id"]
    body = client.get(f"/api/events/{eid}/analysis").json()
    if body["after"]["avg_daily_kwh"] < body["before"]["avg_daily_kwh"]:
        assert body["delta"]["avg_daily_kwh"] < 0
        assert body["delta"]["avg_daily_kwh_pct"] < 0


def test_analysis_overlap_note_set_for_nearby_events(client):
    """AC: note field is non-null when another event falls within 30 days."""
    for date, etype in [("2025-06-10", "new_appliance"), ("2025-06-20", "wfh_change")]:
        client.post("/api/events", json={"date": date, "event_type": etype})
    events = client.get("/api/events").json()
    body = client.get(f"/api/events/{events[0]['id']}/analysis").json()
    assert body["note"] is not None

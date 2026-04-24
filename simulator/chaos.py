"""
ChaosUser: fires malformed and edge-case requests during the client_chaos phases.

Active only when chaos_state.json contains {"client_chaos": true}.
Tasks no-op silently when chaos is inactive so this user class can always be running.

Covers:
  - Invalid event_type and bad date format (→ 422)
  - Non-existent event ID (→ 404)
  - Invalid profile field values (→ 422)
  - Missing required query param (→ 422)
  - Out-of-range query param (→ 422)
  - Rapid-fire burst (mini DDoS simulation)
"""

import json
import random
from datetime import date, timedelta
from pathlib import Path

from locust import HttpUser, between, task

from config import STATE_FILE


def _chaos_active() -> bool:
    try:
        return bool(json.loads(STATE_FILE.read_text()).get("client_chaos"))
    except Exception:
        return False


def _recent_date() -> str:
    return (date.today() - timedelta(days=random.randint(0, 29))).isoformat()


class ChaosUser(HttpUser):
    weight = 5
    wait_time = between(2, 8)

    @task
    def bad_event_type(self):
        if not _chaos_active():
            return
        self.client.post(
            "/api/events",
            json={"date": _recent_date(), "event_type": "not_a_valid_type", "description": "chaos"},
            name="/api/events [chaos: bad event_type]",
        )

    @task
    def bad_event_date(self):
        if not _chaos_active():
            return
        self.client.post(
            "/api/events",
            json={"date": "not-a-date", "event_type": "custom", "description": "chaos"},
            name="/api/events [chaos: bad date]",
        )

    @task
    def nonexistent_event(self):
        if not _chaos_active():
            return
        self.client.get(
            "/api/events/999999/analysis",
            name="/api/events/{id}/analysis [chaos: 404]",
        )

    @task
    def bad_profile_values(self):
        if not _chaos_active():
            return
        self.client.put(
            "/api/profile",
            json={"heating_type": "nuclear", "persons": -5},
            name="/api/profile [chaos: bad values]",
        )

    @task
    def missing_date_param(self):
        if not _chaos_active():
            return
        self.client.get(
            "/api/consumption/raw",
            name="/api/consumption/raw [chaos: missing date]",
        )

    @task
    def out_of_range_days(self):
        if not _chaos_active():
            return
        self.client.get(
            "/api/consumption?days=99999",
            name="/api/consumption [chaos: days out of range]",
        )

    @task
    def rapid_fire_burst(self):
        if not _chaos_active():
            return
        for _ in range(10):
            self.client.get(
                "/api/consumption?days=7",
                name="/api/consumption [chaos: rapid burst]",
            )

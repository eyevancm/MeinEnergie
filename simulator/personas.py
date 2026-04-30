"""
Three user personas reflecting the MeinEnergie role model:
  PassiveUser  (50%) — short sessions, 1-3 page views, long waits
  ActiveUser   (30%) — medium sessions, 4-8 actions, tariff browsing + events
  PowerUser    (20%) — long sessions, 7-14 actions, full feature coverage

Wait times follow a Poisson arrival process (exponential inter-arrival).
"""

import math
import random
from datetime import date, timedelta

from locust import HttpUser, task

from config import PROVIDER_IDS, SCENARIO_IDS, VALID_EVENT_TYPES


def _poisson(mean_seconds: float):
    """Return a Locust wait_time that draws from Exp(1/mean)."""
    return lambda self: -math.log(random.random()) * mean_seconds


def _recent_date() -> str:
    return (date.today() - timedelta(days=random.randint(0, 29))).isoformat()


class PassiveUser(HttpUser):
    """Checks dashboard, cost summary, maybe benchmarks. 1-3 page views."""
    weight = 50
    wait_time = _poisson(45)

    @task(3)
    def view_dashboard(self):
        self.client.get("/api/consumption?days=7&granularity=daily")

    @task(2)
    def view_grid_signal(self):
        self.client.get("/api/grid-signal?days=1")

    @task(1)
    def view_cost_summary(self):
        self.client.get("/api/cost?days=30")

    @task(1)
    def view_benchmarks(self):
        self.client.get("/api/benchmarks?days=30")

    @task(1)
    def health_ping(self):
        self.client.get("/health")


class ActiveUser(HttpUser):
    """Browses tariffs, checks carbon timeline, adds events. 4-8 actions."""
    weight = 30
    wait_time = _poisson(20)

    @task(3)
    def browse_tariff_comparison(self):
        self.client.get("/api/providers")
        provider = random.choice(PROVIDER_IDS)
        self.client.get(f"/api/cost?days=30&provider_id={provider}")

    @task(2)
    def check_carbon_timeline(self):
        self.client.get("/api/grid-intensity?days=30")
        threshold = random.choice([50, 70, 80, 90])
        self.client.get(f"/api/carbon/cfe-score?days=30&threshold={threshold}")

    @task(2)
    def adjust_date_range(self):
        for days in [7, 30]:
            self.client.get(f"/api/consumption?days={days}&granularity=daily")

    @task(1)
    def add_and_view_event(self):
        event_type = random.choice(VALID_EVENT_TYPES)
        self.client.post(
            "/api/events",
            json={"date": _recent_date(), "event_type": event_type, "description": f"Simulated {event_type}"},
        )
        resp = self.client.get("/api/events")
        if resp.status_code == 200:
            events = resp.json()
            if events:
                eid = random.choice(events)["id"]
                self.client.get(f"/api/events/{eid}/analysis")
                if random.random() < 0.5:
                    self.client.delete(f"/api/events/{eid}")

    @task(1)
    def carbon_ceiling(self):
        self.client.get("/api/carbon/ceiling?days=30")

    @task(1)
    def negative_prices(self):
        self.client.get("/api/prices/negative-hours?months=12")

    @task(2)
    def grid_intensity_by_zone(self):
        zone = random.choice(["AT", "DE-LU", "FR", "NO", "PL", "ES", "CH", "CZ"])
        self.client.get(f"/api/grid-intensity/live?zone={zone}&hours=6")


class PowerUser(HttpUser):
    """Full feature coverage: settings, multiple periods, simulator, emissions. 7-14 actions."""
    weight = 20
    wait_time = _poisson(12)

    @task(3)
    def multiple_periods(self):
        for days in [1, 7, 30, 90, 365]:
            self.client.get(f"/api/consumption?days={days}&granularity=daily")

    @task(3)
    def evaluate_providers(self):
        self.client.get("/api/providers")
        for provider in random.sample(PROVIDER_IDS, 3):
            self.client.get(f"/api/cost?days=30&provider_id={provider}")

    @task(3)
    def change_settings(self):
        self.client.get("/api/profile")
        commute_days = random.randint(3, 5)
        wfh_days = random.randint(0, commute_days)
        self.client.put(
            "/api/profile",
            json={"commute_days_per_week": commute_days, "wfh_days_per_week": wfh_days},
        )

    @task(2)
    def run_what_if_simulator(self):
        self.client.get("/api/simulator/scenarios")
        scenario_subset = random.sample(SCENARIO_IDS, random.randint(1, 3))
        self.client.post("/api/simulator/run", json={"days": 30, "scenario_ids": scenario_subset})

    @task(2)
    def emissions_overview(self):
        self.client.get("/api/emissions/total?days=365")
        self.client.get("/api/transport/emissions")
        self.client.get("/api/heating/estimate")

    @task(2)
    def check_carbon_timeline(self):
        self.client.get("/api/grid-intensity?days=30")
        for threshold in random.sample([50, 70, 80, 90], 2):
            self.client.get(f"/api/carbon/cfe-score?days=30&threshold={threshold}")

    @task(1)
    def raw_consumption(self):
        self.client.get(f"/api/consumption/raw?date={_recent_date()}")

    @task(1)
    def add_and_view_event(self):
        event_type = random.choice(VALID_EVENT_TYPES)
        self.client.post(
            "/api/events",
            json={"date": _recent_date(), "event_type": event_type, "description": f"Simulated {event_type}"},
        )
        resp = self.client.get("/api/events")
        if resp.status_code == 200:
            events = resp.json()
            if events:
                eid = random.choice(events)["id"]
                self.client.get(f"/api/events/{eid}/analysis")
                if random.random() < 0.5:
                    self.client.delete(f"/api/events/{eid}")

    @task(1)
    def carbon_ceiling(self):
        self.client.get("/api/carbon/ceiling?days=30")

    @task(1)
    def negative_prices(self):
        self.client.get("/api/prices/negative-hours?months=12")

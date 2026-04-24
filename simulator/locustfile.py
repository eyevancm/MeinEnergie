"""
MeinEnergie traffic simulator entry point.

Usage (from project root):
  locust -f simulator/locustfile.py --host http://localhost:8001

Usage (headless, 10-day real-time):
  locust -f simulator/locustfile.py --host http://localhost:8001 --headless

Usage (accelerated, 1h = 1 simulated day):
  SIM_DAY_DURATION=3600 locust -f simulator/locustfile.py --host http://localhost:8001 --headless

The LoadTestShape controls user count — do not pass --users or --spawn-rate.
Locust web UI is available at http://localhost:8089 when running without --headless.
"""

from chaos import ChaosUser
from personas import ActiveUser, PassiveUser, PowerUser
from traffic_shape import MeinEnergieLoadShape

__all__ = ["PassiveUser", "ActiveUser", "PowerUser", "ChaosUser", "MeinEnergieLoadShape"]

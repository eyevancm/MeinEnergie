import os
from pathlib import Path

BASE_URL = os.getenv("TARGET_URL", "http://localhost:8001")
BASELINE_USERS = int(os.getenv("BASELINE_USERS", "10"))
SIM_DAY_DURATION = int(os.getenv("SIM_DAY_DURATION", "86400"))
STATE_FILE = Path(os.getenv("STATE_FILE", "chaos_state.json"))

# (start_day, end_day, user_multiplier, chaos_state_dict)
PHASES = [
    (0, 2,  1.0, {}),
    (2, 4,  1.0, {"upstream_failures": True, "error_rate": 0.05}),
    (4, 6,  2.0, {"upstream_failures": True, "client_chaos": True, "error_rate": 0.07}),
    (6, 8,  4.0, {"upstream_failures": True, "client_chaos": True,
                  "slow_degradation": True, "max_delay": 3.0, "error_rate": 0.10}),
    (8, 10, 1.0, {}),
]

PROVIDER_IDS = [
    "wien-energie-optima",
    "pullstrom-pull-futura",
    "unsere-wasserkraft-aqua-flex",
    "montana-eco-s6162",
    "awattar-monthly",
    "auri-one",
    "enstroga-variopower",
    "eon-oekostrom-basis",
]

SCENARIO_IDS = ["standby", "led", "heating_1c", "fridge", "washing_cold"]

VALID_EVENT_TYPES = [
    "wfh_change", "new_appliance", "appliance_removed", "household_change",
    "heating_change", "pv_installed", "ev_acquired", "provider_switch",
    "renovation", "seasonal", "custom",
]

UPSTREAM_PREFIXES = (
    "/api/prices",
    "/api/grid-signal",
    "/api/grid-intensity",
    "/api/consumption",
    "/api/carbon",
)

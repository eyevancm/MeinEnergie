"""
10-day load shape with diurnal, weekly, and phase-based multipliers.

Phase schedule (controlled by SIM_DAY_DURATION env var):
  Days 0-2:  baseline — clean traffic, Dynatrace learns normal patterns
  Days 2-4:  upstream failures introduced (~5% error rate)
  Days 4-6:  2× traffic + client chaos + upstream failures
  Days 6-8:  4× traffic spike + slow degradation + all chaos — alerts should fire here
  Days 8-10: recovery — traffic returns to baseline, no chaos

Writes chaos_state.json on each phase transition so chaos_proxy picks it up within ~1s.
"""

import json
import math
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

from locust import LoadTestShape

from config import BASELINE_USERS, SIM_DAY_DURATION, PHASES, STATE_FILE

# UTC+2 — close enough for demo purposes (CEST, Vienna)
_CET = timezone(timedelta(hours=2))


def _diurnal(hour: float) -> float:
    """
    Two Gaussian peaks at 7:30 and 19:00 CET.
    Trough ~0.2 → 5:1 peak-to-trough ratio.
    """
    morning = math.exp(-((hour - 7.5) ** 2) / 2.5)
    evening = math.exp(-((hour - 19.0) ** 2) / 3.0)
    return 0.2 + 0.8 * max(morning, evening)


def _weekly(weekday: int) -> float:
    """Weekends 0.7× (lower overall volume). Monday=0, Sunday=6."""
    return 0.7 if weekday >= 5 else 1.0


def _write_state(state: dict) -> None:
    try:
        STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
        STATE_FILE.write_text(json.dumps(state))
    except Exception:
        pass


class MeinEnergieLoadShape(LoadTestShape):
    _start: float | None = None
    _last_phase_idx: int = -1

    def tick(self):
        if self._start is None:
            self._start = time.time()
            _write_state({})

        elapsed = time.time() - self._start
        sim_day = elapsed / SIM_DAY_DURATION

        if sim_day >= 10:
            return None

        phase = next((p for p in PHASES if p[0] <= sim_day < p[1]), PHASES[-1])
        phase_idx = PHASES.index(phase)
        phase_multiplier, chaos_state = phase[2], phase[3]

        if phase_idx != self._last_phase_idx:
            _write_state(chaos_state)
            self._last_phase_idx = phase_idx

        now = datetime.now(tz=_CET)
        hour = now.hour + now.minute / 60.0
        total = phase_multiplier * _diurnal(hour) * _weekly(now.weekday())

        user_count = max(1, round(BASELINE_USERS * total))
        spawn_rate = max(1, user_count // 5)
        return user_count, spawn_rate

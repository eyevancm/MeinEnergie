"""
AC: backend.services.grid_signal.compute_signal() classifies each hour as
green / amber / red based on CO2 intensity and day-ahead price.

Thresholds (must be defined as constants in the service, not the router):
  GREEN : gco2 < 80  AND  price < 30
  RED   : gco2 > 150 OR   price > 80
  AMBER : everything else
"""
import pytest
from backend.services.grid_signal import compute_signal


def test_green_low_co2_low_price():
    assert compute_signal(gco2=50, price=20) == "green"


def test_amber_high_co2_low_price():
    assert compute_signal(gco2=120, price=20) == "amber"


def test_amber_low_co2_moderate_price():
    assert compute_signal(gco2=50, price=50) == "amber"


def test_red_co2_above_150():
    assert compute_signal(gco2=160, price=20) == "red"


def test_red_price_above_80():
    assert compute_signal(gco2=50, price=90) == "red"


def test_red_both_thresholds_exceeded():
    assert compute_signal(gco2=200, price=100) == "red"


def test_boundary_gco2_80_is_not_green():
    """AC: GREEN threshold is strictly less than 80 — at exactly 80 it is amber."""
    assert compute_signal(gco2=80, price=20) != "green"


def test_boundary_price_30_is_not_green():
    """AC: GREEN threshold is strictly less than 30 — at exactly 30 it is amber."""
    assert compute_signal(gco2=50, price=30) != "green"


def test_boundary_just_below_green():
    """AC: gco2=79, price=29 qualifies as green."""
    assert compute_signal(gco2=79, price=29) == "green"

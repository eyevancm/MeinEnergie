"""
AC: backend.services.transport.calculate() computes annual transport CO2
from a commute profile using UBA Austria / Wiener Linien emission factors.

Pinned reference values:
  car_ice  15km/day 5d/wk 0WFH  → 1404.0 kgCO2/year  (15×2×5×52 × 0.180 kg/km)
  car_ice  15km/day 5d/wk 2WFH  →  842.4 kgCO2/year  (15×2×3×52 × 0.180 kg/km)
  transit  10km/day 5d/wk 0WFH  →  156.0 kgCO2/year  (10×2×5×52 × 0.030 kg/km)
  bike     any params            →    0.0 kgCO2/year
"""
import pytest
from backend.services.transport import calculate


def _profile(**overrides):
    base = {
        "commute_mode": "car",
        "vehicle_type": "ice",
        "commute_km_per_day": 15.0,
        "commute_days_per_week": 5,
        "wfh_days_per_week": 0,
    }
    return {**base, **overrides}


def test_car_ice_no_wfh():
    result = calculate(_profile())
    assert result["annual_kg_co2"] == pytest.approx(1404.0, rel=1e-3)


def test_car_ice_with_2_wfh_days():
    result = calculate(_profile(wfh_days_per_week=2))
    assert result["annual_kg_co2"] == pytest.approx(842.4, rel=1e-3)


def test_transit_no_wfh():
    result = calculate(_profile(commute_mode="transit", vehicle_type=None, commute_km_per_day=10.0))
    assert result["annual_kg_co2"] == pytest.approx(156.0, rel=1e-3)


def test_bike_is_zero_co2():
    result = calculate(_profile(commute_mode="bike", vehicle_type=None))
    assert result["annual_kg_co2"] == 0.0
    assert result["wfh_comparison"] is None


def test_wfh_saving_is_correct():
    """AC: saving = no-WFH annual CO2 minus with-WFH annual CO2 = 1404 - 842.4 = 561.6."""
    result = calculate(_profile(wfh_days_per_week=2))
    assert result["wfh_comparison"]["saving_annual_kg_co2"] == pytest.approx(561.6, rel=1e-3)


def test_car_without_vehicle_type_raises_value_error():
    with pytest.raises(ValueError, match="vehicle_type"):
        calculate(_profile(vehicle_type=None))


def test_wfh_exceeds_commute_days_raises_value_error():
    with pytest.raises(ValueError, match="wfh_days"):
        calculate(_profile(commute_days_per_week=3, wfh_days_per_week=5))

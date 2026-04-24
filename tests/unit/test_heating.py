"""
AC: backend.services.heating.calculate() estimates annual heating CO2
from apartment profile using Statistik Austria / Wien Energie factors.

Pinned reference values (75 m²):
  district_heat → 900.0 kgCO2  (75 × 100 kWh/m² × 0.120 kg/kWh)
  gas           → 1836.0 kgCO2 (75 × 120 kWh/m² × 0.204 kg/kWh)
  heat_pump     → 304.0 kgCO2  (75 × (80/3) kWh/m² × 0.152 kg/kWh, COP=3)
  electric      → 1140.0 kgCO2 (75 × 100 kWh/m² × 0.152 kg/kWh)
"""
import pytest
from backend.services.heating import calculate


def test_district_heat_75m2():
    result = calculate({"heating_type": "district_heat", "apartment_m2": 75})
    assert result["annual_kg_co2"] == pytest.approx(900.0, rel=1e-3)


def test_gas_75m2():
    result = calculate({"heating_type": "gas", "apartment_m2": 75})
    assert result["annual_kg_co2"] == pytest.approx(1836.0, rel=1e-3)


def test_heat_pump_75m2():
    """AC: heat pump uses COP=3 — electricity consumed = 80/3 kWh/m²."""
    result = calculate({"heating_type": "heat_pump", "apartment_m2": 75})
    assert result["annual_kg_co2"] == pytest.approx(304.0, abs=5.0)


def test_electric_75m2():
    result = calculate({"heating_type": "electric", "apartment_m2": 75})
    assert result["annual_kg_co2"] == pytest.approx(1140.0, rel=1e-3)


def test_heat_pump_is_lowest_co2():
    """AC: heat_pump < district_heat < gas (sanity ordering check)."""
    hp = calculate({"heating_type": "heat_pump", "apartment_m2": 75})["annual_kg_co2"]
    dh = calculate({"heating_type": "district_heat", "apartment_m2": 75})["annual_kg_co2"]
    gas = calculate({"heating_type": "gas", "apartment_m2": 75})["annual_kg_co2"]
    assert hp < dh < gas


def test_investment_delta_district_heat_to_heat_pump():
    """AC: switching district_heat → heat_pump saves ~596 kgCO2/year."""
    result = calculate({"heating_type": "district_heat", "apartment_m2": 75})
    assert result["investment_delta"]["saving_kg_co2"] == pytest.approx(596.0, abs=10.0)


def test_investment_delta_is_none_when_already_heat_pump():
    result = calculate({"heating_type": "heat_pump", "apartment_m2": 75})
    assert result["investment_delta"] is None


def test_co2_scales_linearly_with_apartment_size():
    r50 = calculate({"heating_type": "gas", "apartment_m2": 50})
    r100 = calculate({"heating_type": "gas", "apartment_m2": 100})
    assert r100["annual_kg_co2"] == pytest.approx(r50["annual_kg_co2"] * 2, rel=1e-3)

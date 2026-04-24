"""
AC: backend.services.emissions.aggregate() combines electricity, transport,
and heating CO2 into a total with benchmarks and percentage breakdown.

Constants: VIENNA_AVG_KG_CO2 = 2100, TARGET_2040_KG_CO2 = 800
"""
import pytest
from backend.services.emissions import aggregate, VIENNA_AVG_KG_CO2, TARGET_2040_KG_CO2


def test_total_is_exact_sum():
    result = aggregate(electricity_kg=636.0, transport_kg=842.4, heating_kg=900.0)
    assert result["total_kg_co2"] == pytest.approx(2378.4, rel=1e-4)


def test_breakdown_pct_sums_to_100():
    result = aggregate(electricity_kg=636.0, transport_kg=842.4, heating_kg=900.0)
    total_pct = sum(result["breakdown_pct"].values())
    assert abs(total_pct - 100.0) < 0.1


def test_below_vienna_avg_gives_negative_pct():
    """AC: household below 2100 kgCO2 → vs_vienna_pct is negative."""
    result = aggregate(electricity_kg=300.0, transport_kg=200.0, heating_kg=100.0)
    assert result["benchmarks"]["vs_vienna_pct"] < 0


def test_above_2040_target_gives_positive_pct():
    """AC: household above 800 kgCO2 → vs_2040_pct is positive."""
    result = aggregate(electricity_kg=300.0, transport_kg=200.0, heating_kg=400.0)
    assert result["benchmarks"]["vs_2040_pct"] > 0


def test_benchmark_constants():
    """AC: Vienna avg = 2100, 2040 target = 800 (per Smart City Wien / Statistik Austria)."""
    assert VIENNA_AVG_KG_CO2 == 2100
    assert TARGET_2040_KG_CO2 == 800

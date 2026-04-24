"""
Generates realistic mock hourly day-ahead wholesale electricity prices for Austria.

AT market (10YAT-APG------L) characteristics:
- Base prices follow a daily profile: off-peak night, morning ramp, solar
  suppression midday, evening peak, late-night ramp-down
- Seasonal multiplier: winter ~1.4×, summer ~0.7× (high solar output)
- Negative prices (~2% of hours) cluster during solar-heavy midday hours
  (09:00–14:00) in April–September, matching real AT curtailment patterns

Run once to produce mock_day_ahead_prices.json:
    python3 data/generate_mock_prices.py
"""

import json
import math
import random
from datetime import datetime, timedelta

ZONE = "10YAT-APG------L"
DAYS = 365
START_DATE = (
    datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    - timedelta(days=DAYS)
)

# Negative-price parameters (tuned for 150–300 hours/year)
NEG_BASE_PROB = 0.15     # probability for a standalone eligible hour
NEG_CARRY_PROB = 0.40    # probability if the previous hour was also negative


def _base_price(hour: int, month: int) -> float:
    """Compute base price (EUR/MWh) before noise, for a non-negative hour."""
    if hour < 6:
        base = random.uniform(15, 35)    # off-peak
    elif hour < 10:
        base = random.uniform(45, 80)    # morning ramp
    elif hour < 15:
        base = random.uniform(20, 50)    # solar suppression midday
    elif hour < 17:
        base = random.uniform(30, 60)    # afternoon
    elif hour < 22:
        base = random.uniform(60, 100)   # evening peak
    else:
        base = random.uniform(30, 50)    # late night

    if month in (12, 1, 2):
        seasonal = random.uniform(1.3, 1.6)   # winter: high heating demand
    elif month in (6, 7, 8):
        seasonal = random.uniform(0.6, 0.8)   # summer: solar oversupply
    else:
        seasonal = 1.0

    return base * seasonal


def generate_prices() -> list[dict]:
    records = []

    for day_offset in range(DAYS):
        date = START_DATE + timedelta(days=day_offset)
        month = date.month
        prev_negative = False  # reset clustering at the start of each day

        for hour in range(24):
            eligible = month in {4, 5, 6, 7, 8, 9} and 9 <= hour <= 14

            is_negative = False
            if eligible:
                prob = NEG_CARRY_PROB if prev_negative else NEG_BASE_PROB
                if random.random() < prob:
                    is_negative = True

            if is_negative:
                price = round(random.uniform(-25, -2), 2)
            else:
                raw = _base_price(hour, month) + random.gauss(0, 8)
                price = round(max(1.0, min(120.0, raw)), 2)

            prev_negative = is_negative
            records.append({
                "hour_utc": date.replace(hour=hour).strftime("%Y-%m-%dT%H:00:00"),
                "zone": ZONE,
                "eur_per_mwh": price,
                "is_negative": is_negative,
                "source": "mock",
            })

    return records


def main():
    records = generate_prices()

    output_path = "data/mock_day_ahead_prices.json"
    with open(output_path, "w") as f:
        json.dump(records, f, indent=2)

    prices = [r["eur_per_mwh"] for r in records]
    neg_count = sum(1 for r in records if r["is_negative"])
    print(f"Generated {len(records)} hourly records over {DAYS} days")
    print(f"Price range: {min(prices):.2f} – {max(prices):.2f} EUR/MWh")
    print(f"Average price: {sum(prices)/len(prices):.2f} EUR/MWh")
    print(f"Negative-price hours: {neg_count} ({neg_count/len(records)*100:.1f}%)")
    print(f"Saved to {output_path}")


if __name__ == "__main__":
    main()

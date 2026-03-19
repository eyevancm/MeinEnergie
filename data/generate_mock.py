"""
Generates realistic mock electricity consumption data matching the
Wiener Netze Smart Meter API response format.

Run once to produce mock_consumption.json:
    python3 data/generate_mock.py
"""

import json
import random
from datetime import datetime, timedelta

ZAEHLPUNKT = "AT0010000000000000001000000000001"  # fictitious meter ID
DAYS = 365
START_DATE = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=DAYS)

# Seasonal multipliers by month (1=Jan, 12=Dec)
# Higher in winter (more lighting, appliances), lower in summer
SEASONAL_FACTORS = {
    1: 1.15, 2: 1.10, 3: 0.95, 4: 0.85, 5: 0.80, 6: 0.75,
    7: 0.70, 8: 0.72, 9: 0.80, 10: 0.90, 11: 1.05, 12: 1.20,
}

# Hourly consumption profile (Wh per 15-min slot) for a 4-person Vienna apartment (75m²)
# Annual target: ~4,200 kWh → ~11,500 Wh/day → ~120 Wh/slot average
WEEKDAY_PROFILE = [
    # hour: base Wh per 15-min slot
    30, 25, 22, 20, 20, 22,   # 0-1, 1-2, 2-3, 3-4, 4-5, 5-6  (deep night)
    45, 90, 180, 160,          # 6-7 (wakeup), 7-8, 8-9 (morning peak)
    100, 90, 85, 80,           # 9-10, 10-11, 11-12, 12-13 (day)
    110, 100, 95, 90,          # 13-14, 14-15, 15-16, 16-17
    150, 200, 220, 200,        # 17-18, 18-19 (cooking), 19-20, 20-21 (evening peak)
    160, 120, 80, 50,          # 21-22, 22-23, 23-24
]

WEEKEND_PROFILE = [
    30, 25, 22, 20, 20, 22,
    35, 50, 80, 120,           # slower morning start on weekends
    130, 140, 160, 150,        # more home activity during day
    130, 120, 115, 120,
    160, 200, 220, 200,
    170, 130, 90, 55,
]


def generate_readings():
    readings = []
    current = START_DATE

    for day_offset in range(DAYS):
        date = START_DATE + timedelta(days=day_offset)
        is_weekend = date.weekday() >= 5
        profile = WEEKEND_PROFILE if is_weekend else WEEKDAY_PROFILE

        for hour in range(24):
            base_wh = profile[hour]
            for quarter in range(4):
                time_von = current
                time_bis = current + timedelta(minutes=15)

                # Add noise: ±25% random variation
                noise = random.uniform(0.75, 1.25)
                # Seasonal variation by month
                seasonal = SEASONAL_FACTORS[date.month]
                wh = max(5, int(base_wh * noise * seasonal))

                readings.append({
                    "zeitVon": time_von.strftime("%Y-%m-%dT%H:%M:%S"),
                    "zeitBis": time_bis.strftime("%Y-%m-%dT%H:%M:%S"),
                    "messwert": wh,
                    "qualitaet": "VAL",  # VAL = validated reading
                })

                current += timedelta(minutes=15)

    return readings


def main():
    readings = generate_readings()

    # Match the API response shape for GET /zaehlpunkte/{zaehlpunkt}/messwerte
    mock_response = {
        "zaehlpunkt": ZAEHLPUNKT,
        "zaehlwerke": [
            {
                "obisCode": "1-1:1.29.0",   # standard OBIS code for electricity consumption
                "einheit": "WH",
                "messwerte": readings,
            }
        ],
    }

    output_path = "data/mock_consumption.json"
    with open(output_path, "w") as f:
        json.dump(mock_response, f, indent=2)

    total_kwh = sum(r["messwert"] for r in readings) / 1000
    print(f"Generated {len(readings)} readings over {DAYS} days")
    print(f"Total consumption: {total_kwh:.1f} kWh ({total_kwh / DAYS * 365:.0f} kWh/year annualised)")
    print(f"Saved to {output_path}")


if __name__ == "__main__":
    main()

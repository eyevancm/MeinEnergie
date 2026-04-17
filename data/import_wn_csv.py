"""
Convert a Wiener Netze DayValues CSV export into the same JSON shape
as the mock consumption fixture, so the existing loader can ingest it.

Each daily kWh total is split evenly across 96 quarter-hour intervals.
This preserves the daily sum and lets the backend's hour-level joins
(e.g. grid carbon intensity) behave sensibly without fabricating a
sub-daily usage shape we don't actually have.

Usage: python3 data/import_wn_csv.py <csv_path>
"""

import csv
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path

OUTPUT_PATH = Path(__file__).parent / "mock_consumption.json"


def parse_zaehlpunkt(header: str) -> str:
    m = re.match(r"^(AT\d+)", header.strip())
    if not m:
        raise ValueError(f"Could not extract Zählpunkt from header: {header!r}")
    return m.group(1)


def main(csv_path: str) -> None:
    path = Path(csv_path)
    with path.open(encoding="utf-8-sig") as f:
        reader = csv.reader(f, delimiter=";")
        header = next(reader)
        zaehlpunkt = parse_zaehlpunkt(header[1])

        messwerte = []
        for row in reader:
            if len(row) < 2 or not row[1].strip():
                continue
            day = datetime.strptime(row[0], "%d.%m.%Y")
            kwh = float(row[1].replace(",", "."))
            wh_per_slot = round(kwh * 1000 / 96)
            for i in range(96):
                zv = day + timedelta(minutes=15 * i)
                zb = zv + timedelta(minutes=15)
                messwerte.append({
                    "zeitVon": zv.strftime("%Y-%m-%dT%H:%M:%S"),
                    "zeitBis": zb.strftime("%Y-%m-%dT%H:%M:%S"),
                    "messwert": wh_per_slot,
                    "qualitaet": "VAL",
                })

    output = {
        "zaehlpunkt": zaehlpunkt,
        "zaehlwerke": [
            {
                "obisCode": "1-1:1.9.0",
                "einheit": "WH",
                "messwerte": messwerte,
            }
        ],
    }
    OUTPUT_PATH.write_text(json.dumps(output, indent=2))

    total_kwh = sum(m["messwert"] for m in messwerte) / 1000
    days = len(messwerte) // 96
    print(f"Imported {days} days ({len(messwerte)} quarter-hour slots) from {path.name}")
    print(f"Range: {messwerte[0]['zeitVon']} → {messwerte[-1]['zeitVon']}")
    print(f"Total: {total_kwh:.2f} kWh")
    print(f"Saved to {OUTPUT_PATH}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 data/import_wn_csv.py <csv_path>", file=sys.stderr)
        sys.exit(1)
    main(sys.argv[1])

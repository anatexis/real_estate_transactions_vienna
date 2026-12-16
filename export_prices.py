"""Generate the reduced parcel table from the local processed CSV."""

import csv
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / "data/private/kaufpreissammlung-liegenschaften.csv"
PUBLIC = ROOT / "data/public/kaufpreise.csv"
COLUMNS = ("KG.Code", "Gst.", "Kaufjahr", "Kaufpreis EUR")


def export_prices(source, target):
    """Keep only complete rows with a single parcel number and a numeric price."""
    rows = []
    skipped = 0
    with source.open(encoding="latin1", newline="") as stream:
        reader = csv.DictReader(stream, delimiter=";")
        for record in reader:
            kg = record["KG.Code"]
            parcel = record["Gst."]
            price = record["Kaufpreis EUR"]
            try:
                acquired = date.fromisoformat(record["Erwerbsdatum"])
            except (TypeError, ValueError):
                skipped += 1
                continue
            if not (
                re.fullmatch(r"[0-9]{4,5}", kg or "")
                and re.fullmatch(r"\.?[0-9]+(?:/[0-9]+)?", parcel or "")
                and re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", price or "")
            ):
                skipped += 1
                continue
            rows.append((kg, parcel, acquired.year, price))

    if not rows:
        raise ValueError("No complete parcel records found")
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter=";", lineterminator="\n")
        writer.writerow(COLUMNS)
        writer.writerows(sorted(rows))
    return len(rows), skipped


if __name__ == "__main__":
    written, skipped = export_prices(PRIVATE, PUBLIC)
    print(f"{written} rows written to {PUBLIC}, {skipped} skipped")

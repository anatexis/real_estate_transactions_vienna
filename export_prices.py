"""Prepare raw private OGD exports and generate the reduced public parcel table."""

import argparse
import csv
import re
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / "data/private/kaufpreissammlung-liegenschaften.csv"
PUBLIC = ROOT / "data/public/kaufpreise.csv"
COLUMNS = ("KG.Code", "Gst.", "Kaufjahr", "Kaufpreis EUR")
MAX_VALID_DATE = date(2024, 6, 10)
HEADER_RENAMES = {
    "Straße": "Strasse",
    "Kaufpreis €": "Kaufpreis EUR",
    "€/m² Gfl.": "EUR/m2 Gfl.",
    "m³ Abbruch": "m3 Abbruch",
    "ber. Kaufpreis": "ber_Kaufpreis",
}
DECIMAL_COLUMNS = frozenset(
    {
        "Gst.Fl.",
        "Kaufpreis EUR",
        "EUR/m2 Gfl.",
        "AbbruchfixEU",
        "m3 Abbruch",
        "AbbruchkostEU",
        "FreimachfixEU",
        "Freimachfläche",
        "FreimachkostEU",
        "% Widmung",
        "ber_Kaufpreis",
    }
)


def _clean_date(raw_value, max_date=MAX_VALID_DATE):
    text = (raw_value or "").strip()
    if not text:
        return ""
    try:
        parsed = datetime.strptime(text, "%d.%m.%Y").date()
    except ValueError:
        return ""
    if parsed > max_date:
        return ""
    return parsed.isoformat()


def _clean_baujahr(raw_value, max_year=MAX_VALID_DATE.year):
    text = (raw_value or "").strip()
    if re.fullmatch(r"[0-9]{4}", text):
        year = int(text)
        if 1650 <= year <= max_year:
            return text
    return ""


def _clean_bauzins(raw_value):
    text = (raw_value or "").strip()
    if not text:
        return ""
    cleaned = text.replace("EUR", "").replace(".", "").replace(",", ".").strip()
    try:
        float(cleaned)
    except ValueError:
        return ""
    return cleaned


def prepare_private_csv(raw_source, target, max_date=MAX_VALID_DATE):
    """Normalize a raw Stadt Wien OGD CSV into the local processed latin1 CSV."""
    count = 0
    target.parent.mkdir(parents=True, exist_ok=True)
    with raw_source.open(encoding="cp1252", newline="") as src:
        reader = csv.reader(src, delimiter=";")
        raw_header = next(reader)
        header = [HEADER_RENAMES.get(col, col) for col in raw_header]
        with target.open("w", encoding="latin1", newline="") as dst:
            writer = csv.writer(dst, delimiter=";", lineterminator="\n")
            writer.writerow(header)
            for raw_row in reader:
                if len(raw_row) != len(header):
                    raise ValueError(
                        f"Expected {len(header)} columns on row {count + 2}, got {len(raw_row)}"
                    )
                cleaned = []
                for col, val in zip(header, raw_row):
                    if col == "Erwerbsdatum":
                        cleaned.append(_clean_date(val, max_date=max_date))
                    elif col == "BJ":
                        cleaned.append(_clean_baujahr(val, max_year=max_date.year))
                    elif col == "Bauzins":
                        cleaned.append(_clean_bauzins(val))
                    elif col in DECIMAL_COLUMNS:
                        cleaned.append((val or "").strip().replace(",", "."))
                    else:
                        cleaned.append(val)
                writer.writerow(cleaned)
                count += 1
    return count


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
    parser = argparse.ArgumentParser(
        description="Prepare a raw private CSV (optional) and export the 4-column public CSV."
    )
    parser.add_argument(
        "--prepare",
        type=Path,
        help="Path to a raw Stadt Wien CSV to normalize into data/private/ before exporting.",
    )
    args = parser.parse_args()
    if args.prepare:
        prepared = prepare_private_csv(args.prepare, PRIVATE)
        print(f"{prepared} rows prepared into {PRIVATE}")
    written, skipped = export_prices(PRIVATE, PUBLIC)
    print(f"{written} rows written to {PUBLIC}, {skipped} skipped")

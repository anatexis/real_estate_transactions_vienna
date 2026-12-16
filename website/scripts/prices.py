"""Build the static website price dataset (4 public fields + coarse buyer/seller category + land area m²)."""
import csv
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
PUBLIC_CSV = REPO / "data/public/kaufpreise.csv"
PRIVATE_CSV = REPO / "data/private/kaufpreissammlung-liegenschaften.csv"

# Coarse non-personal legal-entity categories matching Stadt Wien OGD code legend:
# 1 = Privatperson (9)
# 2 = Juristische Person des Privatrechts (8: GmbH, AG, KG, ...)
# 3 = Gemeinnützige Bauvereinigung (3: Genossenschaften, ...)
# 4 = Öffentliche Hand (1, 2, 4, 5, 6, 7, 10, 11, 12, 14)
# 0 = Sonstige / Bescheid / keine Angabe (13, 15, empty, ...)
PUBLIC_SECTOR_CODES = frozenset({"1", "2", "4", "5", "6", "7", "10", "11", "12", "14"})


def map_actor_group(code):
    text = (code or "").strip()
    if text == "9":
        return 1
    if text == "8":
        return 2
    if text == "3":
        return 3
    if text in PUBLIC_SECTOR_CODES:
        return 4
    return 0


def parse_area_sqm(raw_value):
    text = (raw_value or "").strip().replace(",", ".")
    if not text:
        return 0
    try:
        val = float(text)
    except ValueError:
        return 0
    return round(val) if val > 0 else 0


def read_prices(path):
    """Read and validate the strict four-column public CSV."""
    with path.open(encoding="utf-8", newline="") as stream:
        reader = csv.reader(stream, delimiter=";")
        if next(reader) != ["KG.Code", "Gst.", "Kaufjahr", "Kaufpreis EUR"]:
            raise ValueError("Expected the public four-column price extract")
        rows = []
        for kg, number, year, price in reader:
            if not (
                re.fullmatch(r"[0-9]{4,5}", kg)
                and re.fullmatch(r"\.?[0-9]+(?:/[0-9]+)?", number)
                and re.fullmatch(r"[0-9]{4}", year)
                and re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", price)
            ):
                raise ValueError(f"Invalid record on line {reader.line_num}")
            rows.append([int(kg), number, int(year), float(price), 0, 0, 0])
    return rows


def read_prices_with_actors(private_path):
    """Build sorted [kg, gst, year, price, buyerGroup, sellerGroup, sqm] with only coarse non-personal groups and area m²."""
    raw_rows = []
    with private_path.open(encoding="latin1", newline="") as stream:
        for record in csv.DictReader(stream, delimiter=";"):
            kg = record["KG.Code"]
            parcel = record["Gst."]
            price = record["Kaufpreis EUR"]
            try:
                acquired = date.fromisoformat(record["Erwerbsdatum"])
            except (TypeError, ValueError):
                continue
            if not (
                re.fullmatch(r"[0-9]{4,5}", kg or "")
                and re.fullmatch(r"\.?[0-9]+(?:/[0-9]+)?", parcel or "")
                and re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", price or "")
            ):
                continue
            buyer = map_actor_group(record.get("Erwerbercode"))
            seller = map_actor_group(record.get("VeräußererCode"))
            sqm = parse_area_sqm(record.get("Gst.Fl."))
            raw_rows.append((kg, parcel, acquired.year, price, buyer, seller, sqm))
    # Sort by the public fields first so original row order is never retained
    raw_rows.sort()
    return [
        [int(kg), parcel, year, float(price), buyer, seller, sqm]
        for kg, parcel, year, price, buyer, seller, sqm in raw_rows
    ]


if __name__ == "__main__":
    if PRIVATE_CSV.is_file():
        rows = read_prices_with_actors(PRIVATE_CSV)
        # Cross-check exact 1-to-1 match with the four-column public CSV
        public_rows = read_prices(PUBLIC_CSV)
        if [(r[0], r[1], r[2], r[3]) for r in rows] != [
            (r[0], r[1], r[2], r[3]) for r in public_rows
        ]:
            raise ValueError(
                "Actor-enriched export does not match data/public/kaufpreise.csv"
            )
    else:
        rows = read_prices(PUBLIC_CSV)
    (ROOT / "dist/prices.js").write_text(
        "window.sales=" + json.dumps(rows, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"{len(rows)} rows written to {ROOT / 'dist/prices.js'}")

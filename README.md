# Real estate transactions in Vienna

Explore historical prices for land in Vienna from the command line. The public
extract covers 1973–2024. It has 59,842 observations and four fields.

| Column | Meaning |
| --- | --- |
| `KG.Code` | Cadastral municipality code, stored without a leading zero |
| `Gst.` | Parcel number within that municipality. Import as text to preserve slashes and leading dots. |
| `Kaufjahr` | Year of acquisition |
| `Kaufpreis EUR` | Recorded price in euros, before adjustments |

[Download the public CSV](data/public/kaufpreise.csv) (UTF-8, semicolon delimiter,
decimal point). The municipality and parcel number together can identify a
parcel. Treat the extract as potentially linkable to people through other
sources. It contains no names, street addresses or exact dates.

For academic research or similar non-commercial projects, I am happy to share
the complete historical dataset on request — just reach out via GitHub (e.g. by
opening an issue).

## Quick start

Use Python 3.10 with the pinned dependencies. From the project directory run

```sh
python3.10 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python explore_re_data.py -f data/public/kaufpreise.csv -r 10
python explore_re_data.py -f data/public/kaufpreise.csv -K 1805 -D "Kaufpreis EUR" -r 5
python explore_re_data.py -f data/public/kaufpreise.csv -p "Kaufpreis EUR" -o results/
```

Use `-f` to choose a file explicitly. Without it the program reads the local
processed CSV when present and falls back to the public extract in a fresh
clone. It prints the selected path. The price loader works offline.
The optional `--no-read -l` lookup uses Wikipedia.

## Local analysis and sample data

Keep the full processed CSV in `data/private/kaufpreissammlung-liegenschaften.csv`.
Use `data/private/` for any other private inputs and backups. These directories
and `results/` are ignored by Git. The `-o` option also writes the selected rows
to `exported_df.csv`, even when requesting only statistics or a plot. Check
the selected file and outputs before sharing them.

Try the full set of columns on six fictional examples with

```sh
python explore_re_data.py -f data/sample/beispieldaten.csv -a Mustergasse
python explore_re_data.py -f data/sample/beispieldaten.csv --show-columns predefined
python -m unittest discover -s tests
```

## Source and transformations

Datenquelle: Stadt Wien – [data.wien.gv.at](https://data.wien.gv.at/).
The historical [Kaufpreissammlung Liegenschaften Wien](https://www.data.gv.at/katalog/dataset/kaufpreissammlung-liegenschaften-wien)
was released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The city [removed the listing on 10 June 2024](https://digitales.wien.gv.at/changelog/).
The current extract is built from the final published CSV (last modified 22 May 2024,
[archived in the Wayback Machine on 10 June 2024](https://web.archive.org/web/20240610091554/https://www.wien.gv.at/wohnen/wohnbautechnik/ogd/kaufpreissammlung-liegenschaften.csv)).

Run `python export_prices.py --prepare <raw-csv>` to normalize a raw Stadt Wien CSV
into `data/private/kaufpreissammlung-liegenschaften.csv` and regenerate the public
extract (or `python export_prices.py` to export from an already processed private
file). The script selects the cadastral code, parcel number and reported price,
derives the year from the acquisition date and sorts by the published fields. Of
61,401 source rows, 1,559 lack a usable date, value or single well-formed parcel
number. Those rows are omitted. Repeated observations, zero
prices and different acquisition types are retained. The source includes
transactions other than sale contracts. A row is not necessarily a separate
sale or a price attributable solely to one parcel.

## Reference for the full input and sample

### English translation of codes

| Abbreviation | Full Name |
|--------------|-----------|
| KG.Code | Katastralgemeindenummer (Cadastre Municipality Number) |
| Katastralgemeinde | Katastralgemeindename (Cadastre Municipality Name) |
| EZ | Einlagezahl (Deposit Number) |
| PLZ | Postleitzahl (Postal Code) |
| ON | Orientierungsnummer (Orientation Number) |
| Gst. | Grundstücksnummer (Property Number) |
| Gst.Fl. | Grundstücksfläche (Land Area) |
| ErwArt | Erwerbsart (Acquisition Type: Purchase Agreement, Municipal Council Resolution, etc.) |
| Schutzzone | Schutzzone (Protected Zone) |
| Wohnzone | Wohnzone (Residential Zone) |
| ÖZ | Örtliches Raumordnungsprogramm (Local Spatial Planning Program) |
| Bausperre | Bausperre (Building Restriction) |
| parz. | parzelliert (parceled), unparzelliert (not parceled) |
| VeräußererCode | Veräußerercode (Seller Code) see below|
| Erwerbercode | Erwerbercode (Buyer Code) see below |
| Anteile | Anteile (Shares) |
| Zähler | Zähler (Numerator) |
| Nenner | Nenner (Denominator) |
| BJ | Baujahr (Year of Construction) |
| TZ | Tagebuchzahl (Journal Number) |
| €/m² Gfl. | Kaufpreis pro m² Grundfläche in EUR (Purchase Price per Square Meter of Land Area in EUR) |
| Baureifgest | Baureifgestaltung (Development-ready Land) |
| % Widmung | Widmungsanteil (Zoning Share) |
| Baurecht | Baurecht (Building Right) |
| Stammeinlage | Stammeinlage (Capital Stock) |
| sonst_wid | sonstige Widmung (Other Zoning) |
| sonst_wid_prz | Anteil der sonstigen Widmung in % (Share of Other Zoning in %) |

Buyer/Seller Code:

| Code | Full Name |
|------|-----------|
| 1, 2, 4, 5, 6, 7, 10, 11, 12, 14 | Gebietskörperschaften und juristische Personen mit öffentlichem Charakter (e.g., Municipalities, States, Federal Government, Vienna Utilities, Austrian Federal Railways, etc.) |
| 3 | gemeinnützige Bauvereinigungen (e.g., Housing Cooperatives) |
| 8 | juristische Personen des Privatrechtes (e.g., Limited Liability Companies, Partnerships, Corporations, etc.) |
| 9 | Privatperson (Private Individual) |
| 13 | Bescheid Adressaten (e.g., Monetary Payment/Compensation... based on a decision in the course of creating building sites according to building regulations) |

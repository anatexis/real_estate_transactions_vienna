# Real estate transactions in Vienna

**[Live interactive map (DE / EN)](https://anatexis.github.io/real_estate_transactions_vienna/)**

Explore historical prices for land in Vienna — either interactively in the
browser ([anatexis.github.io/real_estate_transactions_vienna](https://anatexis.github.io/real_estate_transactions_vienna/)
or local [`website/dist/index.html`](website/dist/index.html)) or from the
command line. The public extract covers 1973–2024. It has 59,842 observations
and four fields.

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

## Interactive map (`website/dist/`)

The repository includes a static, bilingual (**DE / EN**) interactive map built
from the public dataset, hosted on GitHub Pages at
**[https://anatexis.github.io/real_estate_transactions_vienna/](https://anatexis.github.io/real_estate_transactions_vienna/)**.
You can also open `website/dist/index.html` directly in a browser or serve it
locally:

```sh
python -m http.server -d website/dist 8000
```

Then open `http://localhost:8000`.

### What the map shows

- **Map views & metrics:** Switch between 2.5D **Price towers** (`Preistürme`)
  and **Parcels / Circles** (`Flächen`) as well as **Median**, **Average (`Ø`)**,
  **Maximum (`Max`)**, **Median €/m²**, and **Price growth % (`Anstieg %`)**. In
  overview circles, the selected metric is shown prominently alongside the parcel
  count; zooming in loads individual parcel boundaries.
- **Land area (`m²` & `€/m²`) & subdivision hints:** Every transaction shows the
  recorded land area (`Gst.Fl.`) and derived price per square meter (`€/m²`). In
  the parcel detail card, the historical transaction area is also compared to
  the current BEV cadastre polygon area — highlighting cases where a parcel was
  later subdivided or where a sale covered multiple plots.
- **Shareable links (`Teilen` / `Share`):** Every parcel and cadastral district
  has a one-click **Share** button that copies a direct URL (e.g.
  `#p=1213:457/1`), preserving active filters and zooming straight to that plot
  when opened.
- **Time travel (`Zeitreise`):** An interactive yearly bar chart (prices or
  transaction counts, with a dashed Vienna reference line when viewing a single
  cadastral district), a dual year slider, and animated playback (`Single year`,
  `5 years`, `Up to year`, stopping cleanly at 2024). Sparse early outlier years
  with very few records are damped so the 1987–2024 trend remains readable.
- **Parties filter (`Beteiligte`):** Filter transactions by role (**Buyer**,
  **Seller**, or **Either**) and coarse legal-entity category (with an in-app
  `?` modal explaining roles, codes, and example filters):

  | Group code (`prices.js`) | Label (DE / EN) | Stadt Wien OGD code | Meaning |
  | --- | --- | --- | --- |
  | `1` | Privat / Private | `9` | Natural persons (private individuals) |
  | `2` | Privatrechtl. / Corporate | `8` | Private-law legal entities (GmbH, AG, KG, OG, foundations, real estate investors) |
  | `3` | Gemeinnützig / Non-profit | `3` | Limited-profit housing associations and cooperatives |
  | `4` | Öffentlich / Public | `1, 2, 4–7, 10–14` | Public sector (City of Vienna, federal/state bodies, Wiener Stadtwerke, ÖBB, etc.) |
  | `0` | Sonstige / Other | `13`, empty, etc. | Official notices (e.g. building-plot compensation) or unspecified |

  Note: The historical Stadt Wien dataset does **not** contain names or
  citizenship / foreign-buyer (*Devisenausländer*) flags.
- **Analysis tabs:** Switch between **Districts (`Gebiete`)**, **Repeat sales
  (`Mehrfachverkäufe`)** (parcels sold at least twice, sortable by frequency or
  price jump, with a map-only filter), and **Top deals (`Top-Deals`)** — all
  available both city-wide and scoped to a selected cadastral district.
- **Search, cadastre & live addresses:** Search by cadastral district (KG),
  street name, parcel number (e.g. `1002 .14/4`), or current Vienna street
  address. Current parcel boundaries are loaded live from the official BEV
  vector tiles (`kataster.bev.gv.at`), and current street addresses for selected
  parcels are resolved client-side via the public City of Vienna OGD Address
  Service (`data.wien.gv.at`).
- **Map layers (`Ebenen` / `Layers`):** Compact toggle menu on the map with
  official City of Vienna OGD layers (CC BY 4.0):
  - **Public transit (`Öffis`):** **U-Bahn** (`U1–U6`, enabled by default and
    synchronized with Time Travel using official opening years from 1973
    onward, plus optional planned **U2 / U5** extension), **S-Bahn**,
    **Tram & Badner Bahn**, and **City bus** (lines & stops with hover tooltips).
  - **City context (`Stadt & Umfeld`):** **District borders (1st–23rd)**,
    **Heritage protection zones (`Schutzzonen`)**, **Municipal housing
    (`Gemeindebauten`)** with building name, construction year and unit count on
    hover, **Cycling network (`Radwegenetz`)**, and **Points of interest**
    (Markets, Hospitals, Universities, Schools). These optional city layers are
    lazy-loaded on demand from `website/dist/context.js`.

### Website data, privacy & tests

- `website/dist/prices.js` stores strictly `[KG.Code, Gst., Kaufjahr, Kaufpreis EUR, buyerGroup, sellerGroup, areaSqm]`
  — the four public fields plus the two coarse non-personal category integers
  (`0`–`4`) and rounded recorded land area in m² (`Gst.Fl.`). It contains **no**
  names, stored street addresses, exact dates, or `EZ`/`TZ` identifiers, and is
  verified 1-to-1 against `data/public/kaufpreise.csv`.
- Regenerate `website/dist/prices.js` and run the website tests with:

```sh
python website/scripts/prices.py
python website/scripts/overlays.py   # optional: refreshes transit.js & context.js from data.wien.gv.at
(cd website && node --test tests/core.test.js && python3 -m unittest discover -s tests)
```

- When `data/private/kaufpreissammlung-liegenschaften.csv` is not present locally,
  `website/scripts/prices.py` falls back to `data/public/kaufpreise.csv` (setting
  both party category codes to `0`).
- **Map sources & licenses:** Basemap (`website/dist/{areas,streets,layers}.js`)
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  (ODbL 1.0, bundled for offline use); parcel boundaries ©
  [BEV](https://kataster.bev.gv.at/) (CC BY 4.0); transit, city-context
  overlays (`website/dist/{transit,context}.js`), and live address lookup via
  City of Vienna OGD ([data.wien.gv.at](https://data.wien.gv.at/), CC BY 4.0).

## Quick start (CLI)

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

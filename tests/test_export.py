import csv
import tempfile
import unittest
from pathlib import Path


class ExportTests(unittest.TestCase):
    def test_release_contains_only_valid_parcel_year_and_price_fields(self):
        from export_prices import export_prices

        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "private.csv"
            target = Path(folder) / "public.csv"
            source.write_text(
                "KG.Code;Gst.;Erwerbsdatum;Kaufpreis EUR;ber_Kaufpreis;Name;EZ\n"
                "1805;34/7;2019-12-31;150.27;1;Test;123\n"
                "1804;.2;2020-01-02;100;2;Test;124\n"
                "1805;34/7;2019-05-01;150.27;3;Test;125\n"
                "1804;20;;100;4;Test;126\n"
                "1804;20;2019-02-31;100;5;Test;127\n"
                "1804;20;2019-02-28;;6;Test;128\n"
                "1804;20 Test;2019-02-28;100;7;Test;129\n"
                "1804;20;2019-02-28;=1+1;8;Test;130\n"
                "Test;20;2019-02-28;0;9;Test;131\n",
                encoding="latin1",
            )
            self.assertEqual(export_prices(source, target), (3, 6))
            with target.open() as f:
                self.assertEqual(
                    list(csv.reader(f, delimiter=";")),
                    [
                        ["KG.Code", "Gst.", "Kaufjahr", "Kaufpreis EUR"],
                        ["1804", ".2", "2020", "100"],
                        ["1805", "34/7", "2019", "150.27"],
                        ["1805", "34/7", "2019", "150.27"],
                    ],
                )

    def test_prepare_private_csv_normalizes_raw_ogd_format(self):
        from export_prices import export_prices, prepare_private_csv

        with tempfile.TemporaryDirectory() as folder:
            raw = Path(folder) / "raw.csv"
            private = Path(folder) / "private.csv"
            public = Path(folder) / "public.csv"
            raw.write_text(
                "KG.Code;Straße;Gst.;Erwerbsdatum;BJ;Kaufpreis €;€/m² Gfl.;m³ Abbruch;ber. Kaufpreis;Bauzins\n"
                "1617;Mühlweg;.2;02.03.1988;1900;750000,5;993,3775;0;750000,5;EUR 111.878,00\n"
                "1617;;34/7;14.03.2106;0;260000;;0;260000;\n"
                "1617;Testgasse;12;20.12.219;9003;100000;;0;100000;\n",
                encoding="cp1252",
            )
            self.assertEqual(prepare_private_csv(raw, private), 3)
            with private.open(encoding="latin1", newline="") as f:
                rows = list(csv.reader(f, delimiter=";"))
            self.assertEqual(
                rows[0],
                [
                    "KG.Code",
                    "Strasse",
                    "Gst.",
                    "Erwerbsdatum",
                    "BJ",
                    "Kaufpreis EUR",
                    "EUR/m2 Gfl.",
                    "m3 Abbruch",
                    "ber_Kaufpreis",
                    "Bauzins",
                ],
            )
            self.assertEqual(
                rows[1],
                [
                    "1617",
                    "Mühlweg",
                    ".2",
                    "1988-03-02",
                    "1900",
                    "750000.5",
                    "993.3775",
                    "0",
                    "750000.5",
                    "111878.00",
                ],
            )
            self.assertEqual(rows[2][1], "")
            self.assertEqual(rows[2][3], "")
            self.assertEqual(rows[2][4], "")
            self.assertEqual(rows[3][3], "")
            self.assertEqual(rows[3][4], "")
            self.assertEqual(export_prices(private, public), (1, 2))

    def test_committed_extract_matches_the_four_field_contract(self):
        import re
        from export_prices import PUBLIC

        with PUBLIC.open(encoding="utf-8", newline="") as stream:
            self.assertEqual(next(stream), "KG.Code;Gst.;Kaufjahr;Kaufpreis EUR\n")
            allowed = re.compile(
                r"[0-9]{4,5};\.?[0-9]+(?:/[0-9]+)?;[0-9]{4};[0-9]+(?:\.[0-9]+)?\n"
            )
            self.assertTrue(all(allowed.fullmatch(line) for line in stream))

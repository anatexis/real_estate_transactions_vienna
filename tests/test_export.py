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

    def test_committed_extract_matches_the_four_field_contract(self):
        import re
        from export_prices import PUBLIC

        with PUBLIC.open(encoding="utf-8", newline="") as stream:
            self.assertEqual(next(stream), "KG.Code;Gst.;Kaufjahr;Kaufpreis EUR\n")
            allowed = re.compile(
                r"[0-9]{4,5};\.?[0-9]+(?:/[0-9]+)?;[0-9]{4};[0-9]+(?:\.[0-9]+)?\n"
            )
            self.assertTrue(all(allowed.fullmatch(line) for line in stream))

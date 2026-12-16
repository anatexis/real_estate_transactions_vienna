import unittest
from pathlib import Path
import tempfile
from scripts.prices import read_prices


class PriceTests(unittest.TestCase):
    def test_only_public_columns(self):
        with tempfile.TemporaryDirectory() as work:
            f = Path(work) / "prices.csv"
            f.write_text(
                "KG.Code;Gst.;Kaufjahr;Kaufpreis EUR;Adresse\n1002;2/4;2018;100;Test\n"
            )
            with self.assertRaises(ValueError):
                read_prices(f)

    def test_all_rows(self):
        prices = read_prices(Path("../data/public/kaufpreise.csv"))
        self.assertEqual(len(prices), 59842)
        self.assertEqual(len({(kg, nr) for kg, nr, y, p, b, s, sqm in prices}), 44243)

    def test_actor_mapping_is_strictly_coarse_categories(self):
        from scripts.prices import map_actor_group

        self.assertEqual(map_actor_group("9"), 1)
        self.assertEqual(map_actor_group("8"), 2)
        self.assertEqual(map_actor_group("3"), 3)
        self.assertEqual(map_actor_group("1"), 4)
        self.assertEqual(map_actor_group("14"), 4)
        self.assertEqual(map_actor_group("13"), 0)
        self.assertEqual(map_actor_group(""), 0)

    def test_parse_area_sqm(self):
        from scripts.prices import parse_area_sqm

        self.assertEqual(parse_area_sqm("11388"), 11388)
        self.assertEqual(parse_area_sqm("165,4"), 165)
        self.assertEqual(parse_area_sqm("0"), 0)
        self.assertEqual(parse_area_sqm(""), 0)

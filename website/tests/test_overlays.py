import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import overlays  # noqa: E402


class OverlayTests(unittest.TestCase):
    def test_simplify_and_stitch_polylines(self):
        line = [(0, 0), (50, 1), (100, 0), (100, 100)]
        simp = overlays.simplify_pts(line, eps=5)
        self.assertEqual(simp, [(0, 0), (100, 0), (100, 100)])

        stitched = overlays.stitch_polylines([[(0, 0), (10, 0)], [(10, 0), (20, 5)]])
        self.assertEqual(stitched, [[(0, 0), (10, 0), (20, 5)]])

    def test_dedupe_stops_merges_opposing_platforms(self):
        stops = [
            (1000, 2000, "Rathausplatz", "1, 71"),
            (1050, 2020, "Rathausplatz", "D, 1"),
            (5000, 6000, "Rathausplatz", "2"),
        ]
        merged = overlays.dedupe_stops(stops, "tram", max_dist=200)
        self.assertEqual(len(merged), 2)
        by_x = {row[0]: row for row in merged}
        self.assertIn(1025, by_x)
        self.assertEqual(by_x[1025][3], "1, 71, D")

    def test_generated_transit_and_context_bundles(self):
        transit_raw = (ROOT / "dist/transit.js").read_text(encoding="utf-8")
        self.assertIn("window.transit=", transit_raw)
        transit = json.loads(transit_raw.split("window.transit=", 1)[1].rstrip(";\n"))
        self.assertGreaterEqual(len(transit["ubahnLines"]), 90)
        self.assertGreaterEqual(len(transit["ubahnStops"]), 90)
        self.assertGreaterEqual(len(transit["ubahnPlan"]), 1)
        self.assertGreaterEqual(len(transit["sbahnStops"]), 50)
        self.assertGreaterEqual(len(transit["tramStops"]), 400)
        self.assertGreaterEqual(len(transit["busStops"]), 1000)
        # Verify U-Bahn opening years cover 1973..2017+
        years = [row[1] for row in transit["ubahnLines"]]
        self.assertEqual(min(years), 1973)
        self.assertGreaterEqual(max(years), 2017)

        context_raw = (ROOT / "dist/context.js").read_text(encoding="utf-8")
        self.assertIn("window.contextLayers=", context_raw)
        context = json.loads(
            context_raw.split("window.contextLayers=", 1)[1].rstrip(";\n")
        )
        self.assertEqual(len(context["districts"]), 23)
        self.assertGreaterEqual(len(context["protected"]), 500)
        self.assertGreaterEqual(len(context["municipal"]), 1500)
        self.assertGreaterEqual(len(context["bike"]), 1000)
        self.assertGreaterEqual(len(context["pois"]["market"]), 20)
        self.assertGreaterEqual(len(context["pois"]["hospital"]), 20)
        self.assertGreaterEqual(len(context["pois"]["uni"]), 100)
        self.assertGreaterEqual(len(context["pois"]["school"]), 700)


if __name__ == "__main__":
    unittest.main()

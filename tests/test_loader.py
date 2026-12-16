import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import explore_re_data as app


class LoaderTests(unittest.TestCase):
    def test_explicit_input_wins_over_existing_local_file_and_never_caches(self):
        with tempfile.TemporaryDirectory() as folder:
            previous = Path.cwd()
            self.addCleanup(os.chdir, previous)
            os.chdir(folder)
            old = Path("kaufpreissammlung-liegenschaften.csv")
            old.write_text("Erwerbsdatum;BJ;Gst.\n2005-01-01;1990;1\n")
            selected = Path("selected.csv")
            selected.write_text("KG.Code;Gst.;Kaufjahr;Kaufpreis EUR\n1805;2;2010;42\n")
            frame = app.read_csv(selected)
            self.assertEqual(list(frame["Gst."]), ["2"])
            old.unlink()
            app.read_csv(selected)
            self.assertFalse(old.exists())

    def test_default_prefers_private_input_then_public_extract(self):
        with tempfile.TemporaryDirectory() as folder:
            private = Path(folder) / "private.csv"
            public = Path(folder) / "public.csv"
            public.write_text("KG.Code;Gst.;Kaufjahr;Kaufpreis EUR\n1805;.2;2010;42\n")
            with patch.object(app, "PRIVATE", private, create=True), patch.object(
                app, "PUBLIC", public, create=True
            ):
                with self.assertRaises(FileNotFoundError):
                    app.read_csv(private)
                self.assertEqual(list(app.read_csv()["Kaufjahr"]), [2010])
                private.write_text("Erwerbsdatum;BJ;Gst.\n2005-01-01;1990.0;1/2\n")
                frame = app.read_csv()
                self.assertEqual(list(frame["BJ"]), [1990])
                self.assertEqual(list(frame["Erwerbsdatum"].dt.year), [2005])

    def test_public_columns_and_synthetic_example(self):
        public = app.read_csv(app.PUBLIC)
        self.assertEqual(list(public), ["KG.Code", "Gst.", "Kaufjahr", "Kaufpreis EUR"])
        self.assertTrue(
            app.show_specific_columns(public, [["predefined"]]).equals(public)
        )
        sample = app.read_csv(app.PUBLIC.parents[1] / "sample/beispieldaten.csv")
        self.assertEqual(len(sample.columns), 47)
        self.assertEqual(len(app.filter_for_address(sample, "mustergasse")), 2)

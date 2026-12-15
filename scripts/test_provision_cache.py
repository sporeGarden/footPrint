"""Isolated regression tests. Never open the serving cache or evaluate a science workload."""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import provision_mouth as mouth


class SliceChecks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        source = root / "places.json"
        shutil.copyfile(mouth.PLACES, source)
        self.patch = patch.multiple(mouth, CACHE=root / "cache.sqlite", PLACES=source)
        self.patch.start()
        self.addCleanup(self.patch.stop)

    def view(self, west=-175, layers=None):
        return mouth.compose(west, -80, 175, 80, 2, layers or {"places"})

    def test_source_invalidation(self):
        a = self.view()
        self.assertTrue(self.view()["warm"])
        doc = json.loads(mouth.PLACES.read_text(encoding="utf8"))
        doc["places"][0]["name"] += " [test only]"
        mouth.PLACES.write_text(json.dumps(doc), encoding="utf8")
        b = self.view()
        self.assertFalse(b["warm"])
        self.assertNotEqual(a["slice"], b["slice"])
        self.assertEqual(a["cell"], b["cell"])

    def test_eviction(self):
        for i in range(97):
            r = self.view(-175 + i/1000)
            self.assertFalse(r["warm"])
            self.assertLessEqual(r["cached_slices"], 96)
        self.assertEqual(r["cached_slices"], 96)
        self.assertFalse(self.view()["warm"])

    def test_no_local_globe_by_default(self):
        with patch.dict(os.environ, {"FOOTPRINT_LOCATOR":"0"}):
            r = self.view(layers={"globe", "cad", "live-weather", "orrery", "terrain", "nws"})
            self.assertEqual(["places"],r["drawn"])
            self.assertEqual(len(r["refused"]),6)
            self.assertIsNone(r["left_foot"]["globe"])
            self.assertFalse(any(x["role"] == "latitude-only" for x in r["right_foot"]))

    def test_wrapped_and_empty(self):
        self.assertTrue(mouth.inside(0,179,175,-1,-175,1))
        self.assertTrue(mouth.inside(0,-179,175,-1,-175,1))
        self.assertFalse(mouth.inside(0,0,175,-1,-175,1))
        r = mouth.compose(0,0,1,1,8,{"neon"})
        self.assertIn("neon",r["drawn"])
        self.assertEqual(r["left_foot"]["neon_in_cell"],0)
        self.assertEqual(r["right_foot"],[])


if __name__ == "__main__":
    unittest.main()

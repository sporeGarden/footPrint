import io
import json
import tempfile
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
import provision_mouth as pm
import right_foot as rf


class RightFoot(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        cache = patch.object(pm, 'CACHE', self.root/'test.sqlite')
        cache.start()
        self.addCleanup(cache.stop)

    def view(self, box):
        return pm.compose(*box, 9, {"places"})

    def pubs(self, receipt):
        return {r["id"].split(":")[1] for r in receipt["right_foot"] if r["role"]=="publication"}

    def test_shared_grid(self):
        r=self.view((-84.49,42.72,-84.46,42.74))
        self.assertEqual((r['corpus']['associations'],r['corpus']['positions']),(2,1))
        self.assertEqual({p['id'] for p in r['corpus']['points'][0]['items']},
                         {'atlas:east_lansing','gap:grid'})
        self.assertTrue({'gap','thorn','atlas','instrument'}<=self.pubs(r))
        self.assertNotIn('ground',self.pubs(r))

    def test_airport_separate(self):
        r=self.view((-84.60,42.77,-84.58,42.79))
        self.assertEqual(self.pubs(r),{'gap'})
        self.assertEqual(r['corpus']['points'][0]['items'][0]['id'],'gap:USW00014836')

    def test_lansing_neighborhood(self):
        r = self.view((-84.65, 42.70, -84.40, 42.82))
        ids = {item["id"] for point in r["corpus"]["points"] for item in point["items"]}
        self.assertEqual(r["corpus"]["positions"], 3)
        self.assertEqual(len(self.pubs(r)), 9)
        self.assertEqual(ids, {
            "atlas:east_lansing", "gap:grid", "atlas:lansing", "gap:USW00014836",
        })

    def test_seismic_catalog(self):
        r = self.view((-91.5, 34.5, -86.0, 39.0))
        roles = {item["role"] for point in r["corpus"]["points"] for item in point["items"]}
        self.assertEqual(r["corpus"]["positions"], 7)
        self.assertEqual(self.pubs(r), {"quake"})
        self.assertEqual(roles, {"Synthetic scenario station"})

    def test_grand_canyon_has_no_corpus(self):
        r = self.view((-112.2, 36.0, -112.0, 36.2))
        self.assertEqual(self.pubs(r), set())
        self.assertEqual(r["corpus"]["state"], "no-match")
        self.assertTrue(r["left_foot"]["places"])

    def test_handler_serves_library_and_slice(self):
        def call(path):
            handler = pm.Handler.__new__(pm.Handler)
            handler.path = path
            handler.wfile = io.BytesIO()
            handler.headers = []
            handler.status = None
            handler.send_response = lambda code, message=None: setattr(handler, "status", code)
            handler.send_header = lambda key, value: None
            handler.end_headers = lambda: None
            handler.send_error = lambda code, message=None, explain=None: setattr(handler, "status", code)
            handler.do_GET()
            return handler

        page = call("/footprint/right-foot.html")
        self.assertEqual(page.status, 200)
        self.assertIn(b"PARTIAL 7/8", page.wfile.getvalue())
        receipt = json.loads(call(
            "/footprint/provision?west=-84.65&south=42.70&east=-84.40&north=42.82&z=9&layers=places"
        ).wfile.getvalue())
        self.assertEqual(receipt["corpus"]["positions"], 3)
        self.assertEqual(len(receipt["slice"]), 64)
        self.assertEqual(call("/footprint/missing-page").status, 404)
        self.assertEqual(call("/footprint/provision?private=1").status, 400)

    def test_yellowstone_is_literature(self):
        r=self.view((-111,44,-110,45))
        self.assertEqual(self.pubs(r),{'review','theory','validation'})
        self.assertFalse(r['validated'])

    def test_no_overclaim(self):
        for box in [(100,13,101,14),(-89.01,37.49,-88.99,37.51),(179,-80,-179,80)]:
            r=self.view(box)
            self.assertEqual(self.pubs(r),set())
            self.assertEqual(r['corpus']['state'],'no-match')
        s=self.view((-89.23,37.7,-89.21,37.72))
        self.assertEqual(self.pubs(s),{'quake'})
        self.assertIn('Synthetic',s['corpus']['points'][0]['items'][0]['role'])

    def test_wide_bounded(self):
        r=self.view((-180,-85,180,85))
        self.assertEqual(len(self.pubs(r)),13)
        self.assertFalse({'ltee','ground','chem','litho'} & self.pubs(r))
        self.assertEqual(r['corpus']['points'],[])
        self.assertLess(r['bytes'],14000)

    def test_index_invalidation_and_failure(self):
        box=(-111,44,-110,45)
        a=self.view(box)
        self.assertTrue(self.view(box)['warm'])
        with patch.object(pm, "right_foot", None):
            offline=self.view(box)
            self.assertEqual(offline["corpus"]["state"],"unavailable")
            self.assertEqual(offline["left_foot"],a["left_foot"])
        tmp=self.root/'test.json'
        with patch.object(rf,'INDEX',tmp):
            for raw in [None,b'not-json',b'{}']:
                if raw:tmp.write_bytes(raw)
                b=self.view(box)
                self.assertNotEqual(a['slice'],b['slice'])
                self.assertFalse(b['warm'])
                self.assertEqual(b['corpus']['state'],'unavailable')
                self.assertEqual(b['left_foot'],a['left_foot'])


if __name__=='__main__':
    unittest.main()

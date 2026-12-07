#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Remake globe-land.json continent rings from Natural Earth 50m.

Fixes incomplete continents at globe scale (CONUS cut at ~33°N → Florida gone,
Alaska tip / Labrador holes) caused by over-eaten admin-nations + 100-pt caps.

Also fixes signed-centroid bug (abs area flipped cx/cy for CW rings →
Greenland/Australia/Philippines/Hawaii meta drifted to antimeridian mirrors).
"""
from __future__ import annotations

import json
import math
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality"
NE_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/"
    "geojson/ne_50m_admin_0_countries.geojson"
)
NE_CACHE = Path("/tmp/ne_50m_admin_0_countries.geojson")

# Paint-special names (see paint-earth.ts) + tectonic blocks in globe-land
SPECIAL_NAME = {
    "Greenland": "Greenland",
    "Iceland": "Iceland",
    "Australia": "Australia",
    "Philippines": "Philippines",
}

HAWAII_BBOX = (-179.5, 18.5, -154.0, 23.0)  # w,s,e,n


def fetch_ne() -> dict:
    if NE_CACHE.exists() and NE_CACHE.stat().st_size > 100_000:
        print(f"cache {NE_CACHE}")
        return json.loads(NE_CACHE.read_text())
    print("fetching Natural Earth 50m countries…")
    with urllib.request.urlopen(NE_URL, timeout=180) as r:
        data = r.read()
    NE_CACHE.write_bytes(data)
    return json.loads(data.decode())


def exterior_rings(geom: dict) -> list[list]:
    rings: list[list] = []
    if not geom:
        return rings
    t = geom.get("type")
    if t == "Polygon":
        rings.append(geom["coordinates"][0])
    elif t == "MultiPolygon":
        for poly in geom["coordinates"]:
            if poly:
                rings.append(poly[0])
    return rings


def signed_area(ring: list) -> float:
    if len(ring) < 3:
        return 0.0
    a = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = float(ring[i][0]), float(ring[i][1])
        x2, y2 = float(ring[i + 1][0]), float(ring[i + 1][1])
        a += x1 * y2 - x2 * y1
    return a * 0.5


def centroid(ring: list) -> tuple[float, float]:
    """Shoelace centroid — uses SIGNED area (abs was flipping islands)."""
    a = signed_area(ring)
    if abs(a) < 1e-12:
        xs = [float(p[0]) for p in ring]
        ys = [float(p[1]) for p in ring]
        return sum(xs) / len(xs), sum(ys) / len(ys)
    cx = cy = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = float(ring[i][0]), float(ring[i][1])
        x2, y2 = float(ring[i + 1][0]), float(ring[i + 1][1])
        cross = x1 * y2 - x2 * y1
        cx += (x1 + x2) * cross
        cy += (y1 + y2) * cross
    cx /= 6 * a
    cy /= 6 * a
    if not (math.isfinite(cx) and math.isfinite(cy)):
        xs = [float(p[0]) for p in ring]
        ys = [float(p[1]) for p in ring]
        return sum(xs) / len(xs), sum(ys) / len(ys)
    return cx, cy


def ring_bbox(ring: list) -> tuple[float, float, float, float]:
    lons = [float(p[0]) for p in ring]
    lats = [float(p[1]) for p in ring]
    return min(lons), min(lats), max(lons), max(lats)


def abs_area(ring: list) -> float:
    return abs(signed_area(ring))


def simplify_ring(ring: list, max_pts: int) -> list[list[float]]:
    """Stride simplify keeping closure — enough verts for globe limb fill."""
    if len(ring) <= max_pts:
        out = [[float(p[0]), float(p[1])] for p in ring]
    else:
        step = max(1, (len(ring) - 1) // max(1, max_pts - 1))
        out = [[float(ring[i][0]), float(ring[i][1])] for i in range(0, len(ring) - 1, step)]
        # always keep last pre-close vertex if skipped
        last = [float(ring[-2][0]), float(ring[-2][1])] if len(ring) > 1 else out[-1]
        if out[-1] != last:
            out.append(last)
    if not out:
        return out
    if out[0] != out[-1]:
        out.append(out[0][:])
    return out


def max_pts_for(area: float, is_main: bool) -> int:
    # Globe limb fill — mainlands dense; islands lean (paint budget)
    if area > 80:
        return 280 if is_main else 140
    if area > 20:
        return 200 if is_main else 110
    if area > 5:
        return 140
    if area > 1:
        return 90
    if area > 0.15:
        return 52
    return 28


def in_hawaii(ring: list) -> bool:
    w, s, e, n = ring_bbox(ring)
    return e < -154 and w > -179.5 and s > 18.5 and n < 23.5


def continent_label(props: dict, ring: list) -> str:
    name = props.get("NAME") or props.get("ADMIN") or ""
    if name in SPECIAL_NAME:
        return SPECIAL_NAME[name]
    if name == "United States of America" and in_hawaii(ring):
        return "Hawaii"
    cont = props.get("CONTINENT") or "Seven seas"
    if cont == "Seven seas (open ocean)":
        return "Seven seas"
    return cont


def covers_probe(rings_meta: list[tuple[list, dict]], lon: float, lat: float) -> bool:
    """Cheap bbox probe — enough to catch Florida/Alaska holes."""
    for ring, _m in rings_meta:
        w, s, e, n = ring_bbox(ring)
        if w <= lon <= e and s <= lat <= n:
            return True
    return False


def main() -> None:
    ne = fetch_ne()
    old_path = OUT / "globe-land.json"
    old = json.loads(old_path.read_text()) if old_path.exists() else {}

    collected: list[tuple[list[list[float]], dict]] = []
    skipped_tiny = 0

    for f in ne["features"]:
        props = f.get("properties") or {}
        geom = f.get("geometry")
        rings = exterior_rings(geom)
        if not rings:
            continue
        ranked = sorted(rings, key=abs_area, reverse=True)
        # Keep significant parts; USA/Canada/Russia need many islands + mainland
        name = props.get("NAME") or props.get("ADMIN") or ""
        max_parts = 36 if name in {
            "United States of America",
            "Canada",
            "Russia",
            "Indonesia",
            "Chile",
            "Norway",
            "United Kingdom",
            "Japan",
            "Philippines",
            "Australia",
            "Greenland",
        } else 12
        # Keep enough Aleutians / archipelagos; drop dust for paint budget
        min_area = 0.035 if name in {"United States of America", "Canada", "Philippines", "Indonesia"} else 0.07

        for i, ring in enumerate(ranked[:max_parts]):
            area = abs_area(ring)
            if area < min_area and i > 0:
                skipped_tiny += 1
                continue
            label = continent_label(props, ring)
            if label == "Seven seas":
                continue
            pts = max_pts_for(area, is_main=(i == 0))
            simp = simplify_ring(ring, pts)
            if len(simp) < 4:
                continue
            cx, cy = centroid(simp)
            collected.append(
                (
                    simp,
                    {
                        "continent": label,
                        "cx": cx,
                        "cy": cy,
                        "source_name": name,
                        "area_ll": round(area, 4),
                    },
                )
            )

    # Prefer larger rings first for paint occlusion (mainlands under islands ok)
    collected.sort(key=lambda t: abs_area(t[0]), reverse=True)

    now_rings = [r for r, _ in collected]
    now_meta = [
        {"continent": m["continent"], "cx": m["cx"], "cy": m["cy"]} for _, m in collected
    ]

    probes = [
        ("Detroit", -83.05, 42.33),
        ("Florida", -81.5, 27.5),
        ("Mexico City", -99.1, 19.4),
        ("Unalaska", -166.5, 53.9),
        ("Anchorage", -149.9, 61.2),

        ("Yukon", -135.0, 64.0),
        ("Labrador", -60.0, 54.0),
        ("Hudson Bay", -85.0, 55.0),
        ("Baja", -113.0, 28.0),
        ("Sydney", 151.2, -33.9),
        ("Manila", 121.0, 14.6),
        ("Nuuk", -51.7, 64.2),
        ("Reykjavik", -21.9, 64.1),
    ]
    probe_hits = {
        name: covers_probe(list(zip(now_rings, now_meta)), lon, lat)
        for name, lon, lat in probes
    }

    cont_counts = Counter(m["continent"] for m in now_meta)
    verts = sum(len(r) for r in now_rings)

    plate = {
        "kind": "globe-land",
        "updated": datetime.now(timezone.utc).isoformat(),
        "when_ma_now": 0,
        "when_ma_pangea": old.get("when_ma_pangea", 250),
        "now_rings": now_rings,
        "now_meta": now_meta,
        "pangea_rings": old.get("pangea_rings") or [],
        "blocks": old.get("blocks")
        or {
            "North America": {"lon": -100, "lat": 40},
            "South America": {"lon": -60, "lat": -15},
            "Europe": {"lon": 15, "lat": 50},
            "Africa": {"lon": 20, "lat": 5},
            "Asia": {"lon": 90, "lat": 40},
            "Oceania": {"lon": 135, "lat": -25},
            "Antarctica": {"lon": 0, "lat": -75},
            "Greenland": {"lon": -40, "lat": 72},
            "Iceland": {"lon": -18, "lat": 65},
            "Australia": {"lon": 134, "lat": -25},
            "Philippines": {"lon": 122, "lat": 12},
            "Hawaii": {"lon": -157, "lat": 20},
        },
        "verts_now": verts,
        "source": "ne_50m_admin_0_countries remake · signed centroids · adaptive verts",
        "continents_remade": True,
        "centroid_sign_fixed": True,
        "probe_coverage": probe_hits,
        "continent_ring_counts": dict(cont_counts),
        "skipped_tiny_rings": skipped_tiny,
        # keep prior patch flags as history
        "antarctica_patched": old.get("antarctica_patched"),
        "real_coasts_patched": old.get("real_coasts_patched"),
        "prior_updated": old.get("updated"),
    }

    bak = OUT / f"globe-land.json.bak.{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    if old_path.exists():
        bak.write_bytes(old_path.read_bytes())
        print(f"backup → {bak.name}")

    old_path.write_text(json.dumps(plate, separators=(",", ":")) + "\n")
    meta_path = OUT / "globe-land-meta.json"
    meta_path.write_text(
        json.dumps(
            {
                "kind": "globe-land",
                "golden_rule": "AU",
                "time_null": 0,
                "when": {
                    "unit": "Ma",
                    "now": 0,
                    "pangea": plate["when_ma_pangea"],
                    "note": "t=0 null epoch (now). Any WHEN slides 0→250 Ma toward Pangaea.",
                },
                "updated": plate["updated"],
                "source": plate["source"],
                "counts": {
                    "rings_now": len(now_rings),
                    "verts_now": verts,
                    "continents": dict(cont_counts),
                },
                "probe_coverage": probe_hits,
                "fixes": [
                    "Florida/Alaska/Labrador holes from 100-pt admin-eat",
                    "signed-centroid for CW rings (Greenland/Australia/…)",
                ],
            },
            indent=2,
        )
        + "\n"
    )

    print(f"wrote {old_path} · rings={len(now_rings)} verts={verts}")
    print("continents:", dict(cont_counts))
    print("probes:", probe_hits)
    required = [
        "Detroit",
        "Florida",
        "Mexico City",
        "Labrador",
        "Anchorage",
        "Sydney",
        "Manila",
        "Nuuk",
    ]
    missing = [k for k in required if not probe_hits.get(k)]
    if missing:
        print("FAIL required uncovered:", missing)
        raise SystemExit(2)
    print("required probes OK")


if __name__ == "__main__":
    main()

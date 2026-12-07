#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
REAL geometry targets: Greenland · Iceland · Australia · Philippines · Hawaii
+ National parks plate: US NPS first → UNESCO Natural → world parks.
"""
from __future__ import annotations

import json
import math
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality"
OUT.mkdir(parents=True, exist_ok=True)

NE_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/"
    "geojson/ne_50m_admin_0_countries.geojson"
)
NE_CACHE = Path("/tmp/ne_50m_admin_0_countries.geojson")

TARGETS = {
    "greenland": {"name": "Greenland", "ne": "Greenland", "continent": "Greenland"},
    "iceland": {"name": "Iceland", "ne": "Iceland", "continent": "Iceland"},
    "australia": {"name": "Australia", "ne": "Australia", "continent": "Australia"},
    "philippines": {"name": "Philippines", "ne": "Philippines", "continent": "Philippines"},
}

# Hawaii from USA multipolygon parts inside this bbox
HAWAII_BBOX = (-179.5, 18.5, -154.0, 23.0)  # west,south,east,north


def fetch_ne() -> dict:
    if NE_CACHE.exists() and NE_CACHE.stat().st_size > 100_000:
        return json.loads(NE_CACHE.read_text())
    print("fetching Natural Earth 50m countries…")
    with urllib.request.urlopen(NE_URL, timeout=120) as r:
        data = r.read()
    NE_CACHE.write_bytes(data)
    return json.loads(data.decode())


def ring_bbox(ring: list) -> tuple[float, float, float, float]:
    lons = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    return min(lons), min(lats), max(lons), max(lats)


def signed_area(ring: list) -> float:
    """Shoelace signed area in lon·lat²."""
    if len(ring) < 3:
        return 0.0
    a = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[i + 1][0], ring[i + 1][1]
        a += x1 * y2 - x2 * y1
    return a * 0.5


def ring_area(ring: list) -> float:
    """Shoelace abs area in lon·lat² (relative ranking only)."""
    return abs(signed_area(ring))


def simplify_ring(ring: list, max_pts: int = 120) -> list[list[float]]:
    if len(ring) <= max_pts:
        out = [[float(p[0]), float(p[1])] for p in ring]
    else:
        step = max(1, len(ring) // max_pts)
        out = [[float(ring[i][0]), float(ring[i][1])] for i in range(0, len(ring) - 1, step)]
        out.append([float(ring[0][0]), float(ring[0][1])])
    if out[0] != out[-1]:
        out.append(out[0][:])
    return out


def exterior_rings(geom: dict) -> list[list]:
    """All exterior rings from Polygon / MultiPolygon."""
    rings: list[list] = []
    if geom["type"] == "Polygon":
        rings.append(geom["coordinates"][0])
    elif geom["type"] == "MultiPolygon":
        for poly in geom["coordinates"]:
            if poly:
                rings.append(poly[0])
    return rings


def centroid(ring: list) -> tuple[float, float]:
    # SIGNED area — abs(a) flipped Greenland/Australia/Philippines/Hawaii to mirrors
    a = signed_area(ring)
    if abs(a) < 1e-12:
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        return cx, cy
    cx = cy = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[i + 1][0], ring[i + 1][1]
        cross = x1 * y2 - x2 * y1
        cx += (x1 + x2) * cross
        cy += (y1 + y2) * cross
    cx /= 6 * a
    cy /= 6 * a
    if not math.isfinite(cx):
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
    return cx, cy


def in_hawaii(ring: list) -> bool:
    w, s, e, n = ring_bbox(ring)
    # island roughly inside Hawaiian chain
    return e < -154 and w > -179.5 and s > 18.5 and n < 23.5


def extract_country_rings(ne: dict, name: str, min_area: float = 0.05, max_rings: int = 24) -> list[list]:
    for f in ne["features"]:
        if (f["properties"].get("NAME") or f["properties"].get("ADMIN")) != name:
            continue
        rings = exterior_rings(f["geometry"])
        ranked = sorted(rings, key=ring_area, reverse=True)
        out = []
        for ring in ranked:
            if ring_area(ring) < min_area and len(out) > 0:
                continue
            out.append(simplify_ring(ring, 140 if len(out) == 0 else 60))
            if len(out) >= max_rings:
                break
        return out
    return []


def extract_hawaii(ne: dict) -> list[list]:
    for f in ne["features"]:
        if (f["properties"].get("NAME") or "") != "United States of America":
            continue
        rings = [r for r in exterior_rings(f["geometry"]) if in_hawaii(r)]
        ranked = sorted(rings, key=ring_area, reverse=True)
        return [simplify_ring(r, 80) for r in ranked[:12]]
    return []


def build_coasts(ne: dict) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    feats: list[dict] = []
    globe_rings: list[tuple[str, list]] = []

    for key, spec in TARGETS.items():
        rings = extract_country_rings(
            ne,
            spec["ne"],
            min_area=0.02 if key == "philippines" else 0.08,
            max_rings=30 if key == "philippines" else 12,
        )
        for i, ring in enumerate(rings):
            cx, cy = centroid(ring)
            feats.append(
                {
                    "type": "Feature",
                    "geometry": {"type": "Polygon", "coordinates": [ring]},
                    "properties": {
                        "id": f"{key}-{i}",
                        "name": spec["name"] if i == 0 else f"{spec['name']} · isle {i}",
                        "kind": "real-coast",
                        "target": key,
                        "continent": spec["continent"],
                        "source": "Natural Earth 50m admin_0",
                        "primary": i == 0,
                    },
                }
            )
            globe_rings.append((spec["continent"], ring, cx, cy))
        print(f"  {spec['name']}: {len(rings)} rings")

    hawaii = extract_hawaii(ne)
    for i, ring in enumerate(hawaii):
        cx, cy = centroid(ring)
        feats.append(
            {
                "type": "Feature",
                "geometry": {"type": "Polygon", "coordinates": [ring]},
                "properties": {
                    "id": f"hawaii-{i}",
                    "name": "Hawaiʻi" if i == 0 else f"Hawaiʻi · isle {i}",
                    "kind": "real-coast",
                    "target": "hawaii",
                    "continent": "Hawaii",
                    "source": "Natural Earth 50m USA · Hawaiian chain",
                    "primary": i == 0,
                },
            }
        )
        globe_rings.append(("Hawaii", ring, cx, cy))
    print(f"  Hawaiʻi: {len(hawaii)} rings")

    return {
        "geojson": {
            "type": "FeatureCollection",
            "name": "real-coasts-targets",
            "properties": {
                "kind": "real-coasts-targets",
                "updated": now,
                "targets": ["greenland", "iceland", "australia", "philippines", "hawaii"],
                "source": "Natural Earth 50m admin_0 (public domain)",
                "principle": "REAL geometry for island/ice nations — globe + Leaflet",
            },
            "features": feats,
        },
        "globe_rings": globe_rings,
    }


def _ring_bbox(ring: list) -> tuple[float, float, float, float]:
    lons = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    return min(lons), min(lats), max(lons), max(lats)


def _ring_area(ring: list) -> float:
    a = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[i + 1][0], ring[i + 1][1]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def _ring_centroid(ring: list) -> tuple[float, float]:
    return sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)


def _iou_bbox(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> float:
    iw, ie = max(a[0], b[0]), min(a[2], b[2])
    is_, in_ = max(a[1], b[1]), min(a[3], b[3])
    if ie <= iw or in_ <= is_:
        return 0.0
    inter = (ie - iw) * (in_ - is_)
    ua = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / max(ua, 1e-9)


# More-specific zones first (Iceland before Greenland). Antarctica is separate ingest.
_OWN_ZONES: list[tuple[str, tuple[float, float, float, float]]] = [
    ("Iceland", (-25.5, 62.8, -12.8, 67.2)),
    ("Hawaii", (-161.2, 18.4, -154.0, 22.6)),
    ("Philippines", (116.0, 4.5, 127.2, 20.8)),
    ("Australia", (112.0, -44.5, 154.5, -10.0)),
    ("Greenland", (-74.0, 59.0, -11.0, 84.0)),
]
# Continents this script owns/replaces (NOT Antarctica)
_REAL_COASTS = {"Greenland", "Iceland", "Australia", "Philippines", "Hawaii"}


def _owner_of(cx: float, cy: float) -> str | None:
    for name, (w, s, e, n) in _OWN_ZONES:
        if w <= cx <= e and s <= cy <= n:
            return name
    return None


def patch_globe_land(globe_rings: list[tuple]) -> None:
    """Replace REAL-coast continents once · drop foreign scraps · IoU dedupe to 1."""
    path = OUT / "globe-land.json"
    d = json.loads(path.read_text())
    drop = {c.lower() for c in _REAL_COASTS}

    rings: list = []
    meta: list = []
    for ring, m in zip(d["now_rings"], d["now_meta"]):
        c = str(m.get("continent", "")).lower()
        if c in drop:
            continue
        rings.append(ring)
        meta.append(m)

    for continent, ring, cx, cy in globe_rings:
        rings.append(ring)
        meta.append({"continent": continent, "cx": cx, "cy": cy})

    keep = [True] * len(rings)
    dropped = 0
    for i, (ring, m) in enumerate(zip(rings, meta)):
        c = str(m.get("continent", ""))
        own = _owner_of(*_ring_centroid(ring))
        if own and c != own and c not in _REAL_COASTS:
            keep[i] = False
            dropped += 1

    # Same-label near-duplicates → keep largest
    by: dict[str, list[int]] = {}
    for i, m in enumerate(meta):
        if not keep[i]:
            continue
        by.setdefault(str(m.get("continent", "")), []).append(i)
    for _c, idxs in by.items():
        idxs = sorted(idxs, key=lambda i: _ring_area(rings[i]), reverse=True)
        survivors: list[int] = []
        for i in idxs:
            bi = _ring_bbox(rings[i])
            if any(_iou_bbox(bi, _ring_bbox(rings[j])) > 0.78 for j in survivors):
                keep[i] = False
                dropped += 1
            else:
                survivors.append(i)

    keep_r = [r for i, r in enumerate(rings) if keep[i]]
    keep_m = [m for i, m in enumerate(meta) if keep[i]]

    d["now_rings"] = keep_r
    d["now_meta"] = keep_m
    d["updated"] = datetime.now(timezone.utc).isoformat()
    d["real_coasts_patched"] = True
    d["deduped_to_1"] = True
    d["dedupe_dropped"] = dropped
    path.write_text(json.dumps(d, separators=(",", ":")))
    print(
        f"patched globe-land · +{len(globe_rings)} real-coast · "
        f"deduped -{dropped} · total {len(keep_r)}"
    )


def load_json(path: Path) -> dict:
    return json.loads(path.read_text())


def build_parks_plate() -> dict:
    """US national parks → UNESCO Natural → world-cad parks (all countries)."""
    now = datetime.now(timezone.utc).isoformat()
    feats: list[dict] = []
    seen: set[str] = set()

    us = load_json(OUT / "us-national-parks.geojson")
    for f in us.get("features", []):
        p = dict(f.get("properties") or {})
        name = str(p.get("name", ""))
        key = f"us::{name.lower()}"
        if key in seen:
            continue
        seen.add(key)
        p.update(
            {
                "kind": "national-park",
                "park_tier": "us-nps",
                "country": "United States",
                "iso": "us",
                "layer": "national-parks-world",
            }
        )
        feats.append({"type": "Feature", "geometry": f["geometry"], "properties": p})

    unesco = load_json(OUT / "unesco-heritage-cad.geojson")
    for f in unesco.get("features", []):
        p0 = f.get("properties") or {}
        cat = str(p0.get("category", ""))
        if cat not in ("Natural", "Mixed"):
            continue
        name = str(p0.get("name", ""))
        key = f"unesco::{name.lower()}"
        if key in seen:
            continue
        seen.add(key)
        p = {
            "id": p0.get("id"),
            "name": name,
            "kind": "national-park",
            "park_tier": "unesco-natural" if cat == "Natural" else "unesco-mixed",
            "unesco_id": p0.get("unesco_id"),
            "category": cat,
            "country": p0.get("country"),
            "iso": p0.get("iso"),
            "region": p0.get("region"),
            "area_ha": p0.get("area_ha"),
            "elev_m": p0.get("elev_m"),
            "layer": "national-parks-world",
            "source": "UNESCO WHC Natural/Mixed",
        }
        feats.append({"type": "Feature", "geometry": f["geometry"], "properties": p})

    world = load_json(OUT / "world-cad.geojson")
    for f in world.get("features", []):
        p0 = f.get("properties") or {}
        if p0.get("kind") != "world-park":
            continue
        name = str(p0.get("name", ""))
        key = f"world::{name.lower()}"
        if key in seen:
            continue
        seen.add(key)
        p = {
            "id": p0.get("id"),
            "name": name,
            "kind": "national-park",
            "park_tier": "world-park",
            "country": p0.get("country") or p0.get("continent"),
            "continent": p0.get("continent"),
            "layer": "national-parks-world",
            "source": p0.get("source") or "world-cad",
        }
        feats.append({"type": "Feature", "geometry": f["geometry"], "properties": p})

    by_tier: dict[str, int] = {}
    by_country: dict[str, int] = {}
    for f in feats:
        p = f["properties"]
        by_tier[p["park_tier"]] = by_tier.get(p["park_tier"], 0) + 1
        c = str(p.get("country") or p.get("continent") or "?")
        by_country[c] = by_country.get(c, 0) + 1

    return {
        "type": "FeatureCollection",
        "name": "national-parks-world",
        "properties": {
            "kind": "national-parks-world",
            "updated": now,
            "principle": "EVERY national park — US NPS first · then UNESCO Natural/Mixed · world parks",
            "count": len(feats),
            "by_tier": by_tier,
            "countries": len(by_country),
            "osint": [
                "US National Park Service (OSM protect_class=2)",
                "UNESCO World Heritage Natural + Mixed 2025",
                "world-cad curated national parks",
            ],
        },
        "features": feats,
    }


def main() -> None:
    print("=== REAL coasts ===")
    ne = fetch_ne()
    coasts = build_coasts(ne)
    coast_path = OUT / "real-coasts-targets.geojson"
    coast_path.write_text(json.dumps(coasts["geojson"]))
    print(f"wrote {coast_path} · {len(coasts['geojson']['features'])} polygons")

    patch_globe_land(coasts["globe_rings"])

    print("=== National parks world ===")
    parks = build_parks_plate()
    parks_path = OUT / "national-parks-world.geojson"
    parks_path.write_text(json.dumps(parks))
    print(
        f"wrote {parks_path} · {parks['properties']['count']} parks · "
        f"tiers {parks['properties']['by_tier']} · countries {parks['properties']['countries']}"
    )

    plate = {
        "kind": "real-coasts-and-parks-plate",
        "updated": datetime.now(timezone.utc).isoformat(),
        "coasts": ["greenland", "iceland", "australia", "philippines", "hawaii"],
        "coast_features": len(coasts["geojson"]["features"]),
        "parks": parks["properties"]["count"],
        "park_tiers": parks["properties"]["by_tier"],
        "hud": "REAL coasts · US→UNESCO national parks",
    }
    (OUT / "real-coasts-and-parks-plate.json").write_text(json.dumps(plate, indent=2))


if __name__ == "__main__":
    main()

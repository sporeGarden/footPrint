#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Hydrosphere plate for FootPrint globe:
  lakes (NE 50m) · coral reefs (NE 10m lines) · ice sheets (glaciated) · Antarctic ice shelves.
OSINT Natural Earth → compact rings for limb-stable canvas paint.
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

BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
SOURCES = {
    "lakes": "ne_50m_lakes.geojson",
    "ice_sheets": "ne_50m_glaciated_areas.geojson",
    "ice_shelves": "ne_50m_antarctic_ice_shelves_polys.geojson",
    "reefs": "ne_10m_reefs.geojson",
    "seas": "ne_50m_geography_marine_polys.geojson",
}


def fetch(name: str) -> dict:
    cache = Path("/tmp") / name
    if cache.exists() and cache.stat().st_size > 1000:
        return json.loads(cache.read_text())
    print(f"fetching {name}…")
    with urllib.request.urlopen(BASE + name, timeout=180) as r:
        data = r.read()
    cache.write_bytes(data)
    return json.loads(data.decode())


def ring_area(ring: list) -> float:
    if len(ring) < 3:
        return 0.0
    a = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[i + 1][0], ring[i + 1][1]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def simplify_ring(ring: list, max_pts: int) -> list[list[float]]:
    if len(ring) <= max_pts:
        out = [[float(p[0]), float(p[1])] for p in ring]
    else:
        step = max(1, len(ring) // max_pts)
        out = [[float(ring[i][0]), float(ring[i][1])] for i in range(0, len(ring) - 1, step)]
        out.append([float(ring[0][0]), float(ring[0][1])])
    if out and out[0] != out[-1]:
        out.append(out[0][:])
    return out


def simplify_line(line: list, max_pts: int) -> list[list[float]]:
    if len(line) <= max_pts:
        return [[float(p[0]), float(p[1])] for p in line]
    step = max(1, len(line) // max_pts)
    out = [[float(line[i][0]), float(line[i][1])] for i in range(0, len(line), step)]
    last = line[-1]
    if out[-1] != [float(last[0]), float(last[1])]:
        out.append([float(last[0]), float(last[1])])
    return out


def exterior_rings(geom: dict) -> list[list]:
    rings: list[list] = []
    if geom["type"] == "Polygon":
        rings.append(geom["coordinates"][0])
    elif geom["type"] == "MultiPolygon":
        for poly in geom["coordinates"]:
            if poly:
                rings.append(poly[0])
    return rings


def centroid(ring: list) -> tuple[float, float]:
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return sum(xs) / len(xs), sum(ys) / len(ys)


def extract_polys(
    feats: list,
    *,
    min_area: float,
    max_rings: int,
    max_pts: int,
    name_key: str = "name",
) -> list[dict]:
    ranked: list[tuple[float, list, str]] = []
    for f in feats:
        g = f.get("geometry")
        if not g:
            continue
        props = f.get("properties") or {}
        name = str(props.get(name_key) or props.get("NAME") or props.get("featurecla") or "")
        for ring in exterior_rings(g):
            a = ring_area(ring)
            if a < min_area:
                continue
            ranked.append((a, ring, name))
    ranked.sort(key=lambda t: t[0], reverse=True)
    out: list[dict] = []
    for a, ring, name in ranked[:max_rings]:
        simp = simplify_ring(ring, max_pts)
        if len(simp) < 4:
            continue
        cx, cy = centroid(simp)
        out.append({"name": name, "ring": simp, "area": round(a, 4), "cx": round(cx, 3), "cy": round(cy, 3)})
    return out


def extract_reef_lines(feats: list, *, max_lines: int, max_pts: int, min_len: int = 3) -> list[dict]:
    ranked: list[tuple[float, list]] = []
    for f in feats:
        g = f.get("geometry")
        if not g or g["type"] != "LineString":
            continue
        coords = g["coordinates"]
        if len(coords) < min_len:
            continue
        # length proxy
        length = 0.0
        for i in range(len(coords) - 1):
            dx = coords[i + 1][0] - coords[i][0]
            dy = coords[i + 1][1] - coords[i][1]
            length += math.hypot(dx, dy)
        ranked.append((length, coords))
    ranked.sort(key=lambda t: t[0], reverse=True)
    out: list[dict] = []
    for length, coords in ranked[:max_lines]:
        line = simplify_line(coords, max_pts)
        if len(line) < 2:
            continue
        out.append({"line": line, "len": round(length, 4)})
    return out


def sea_labels(feats: list, max_n: int = 24) -> list[dict]:
    """Major named seas/oceans as pins (no huge fills)."""
    ranked: list[tuple[int, str, float, float]] = []
    for f in feats:
        props = f.get("properties") or {}
        name = str(props.get("name") or props.get("label") or "")
        if not name:
            continue
        rank = int(props.get("scalerank") or 99)
        g = f.get("geometry")
        if not g:
            continue
        rings = exterior_rings(g)
        if not rings:
            continue
        # use largest ring centroid
        ring = max(rings, key=ring_area)
        cx, cy = centroid(ring)
        ranked.append((rank, name, cx, cy))
    ranked.sort(key=lambda t: (t[0], -len(t[1])))
    seen = set()
    out: list[dict] = []
    for rank, name, cx, cy in ranked:
        key = name.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append({"name": name, "lon": round(cx, 3), "lat": round(cy, 3), "scalerank": rank})
        if len(out) >= max_n:
            break
    return out


def main() -> None:
    lakes_fc = fetch(SOURCES["lakes"])
    ice_fc = fetch(SOURCES["ice_sheets"])
    shelf_fc = fetch(SOURCES["ice_shelves"])
    reef_fc = fetch(SOURCES["reefs"])
    seas_fc = fetch(SOURCES["seas"])

    lakes = extract_polys(lakes_fc["features"], min_area=0.08, max_rings=180, max_pts=64)
    ice_sheets = extract_polys(ice_fc["features"], min_area=0.02, max_rings=220, max_pts=80, name_key="featurecla")
    ice_shelves = extract_polys(shelf_fc["features"], min_area=0.01, max_rings=80, max_pts=72, name_key="featurecla")
    reefs = extract_reef_lines(reef_fc["features"], max_lines=420, max_pts=28)
    seas = sea_labels(seas_fc["features"], max_n=28)

    plate = {
        "kind": "hydrosphere-globe",
        "principle": "water · reefs · ice sheets — Natural Earth OSINT → limb-stable globe paint",
        "water_lock": "OSINT pours IN · processing stays local",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "sources": {k: f"Natural Earth · {v}" for k, v in SOURCES.items()},
        "lakes": lakes,
        "ice_sheets": ice_sheets,
        "ice_shelves": ice_shelves,
        "reefs": reefs,
        "seas": seas,
        "counts": {
            "lakes": len(lakes),
            "ice_sheets": len(ice_sheets),
            "ice_shelves": len(ice_shelves),
            "reefs": len(reefs),
            "seas": len(seas),
        },
    }

    out_json = OUT / "hydrosphere-globe.json"
    out_json.write_text(json.dumps(plate, separators=(",", ":")))
    print(
        f"wrote {out_json} · lakes {len(lakes)} · ice {len(ice_sheets)} · "
        f"shelves {len(ice_shelves)} · reefs {len(reefs)} · seas {len(seas)} · "
        f"{out_json.stat().st_size // 1024} KB"
    )

    # Leaflet companion (optional layers)
    feats = []
    for lake in lakes:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "lake", "name": lake["name"], "family": "hydrosphere"},
                "geometry": {"type": "Polygon", "coordinates": [lake["ring"]]},
            }
        )
    for ice in ice_sheets:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "ice-sheet", "name": ice["name"], "family": "hydrosphere"},
                "geometry": {"type": "Polygon", "coordinates": [ice["ring"]]},
            }
        )
    for shelf in ice_shelves:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "ice-shelf", "name": shelf["name"], "family": "hydrosphere"},
                "geometry": {"type": "Polygon", "coordinates": [shelf["ring"]]},
            }
        )
    for reef in reefs:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "reef", "family": "hydrosphere"},
                "geometry": {"type": "LineString", "coordinates": reef["line"]},
            }
        )
    for sea in seas:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "sea-label", "name": sea["name"], "family": "hydrosphere"},
                "geometry": {"type": "Point", "coordinates": [sea["lon"], sea["lat"]]},
            }
        )
    geo = {
        "type": "FeatureCollection",
        "properties": {
            "kind": "hydrosphere-globe",
            "generated_at": plate["generated_at"],
            "counts": plate["counts"],
        },
        "features": feats,
    }
    out_gj = OUT / "hydrosphere-globe.geojson"
    out_gj.write_text(json.dumps(geo, separators=(",", ":")))
    print(f"wrote {out_gj} · {len(feats)} features · {out_gj.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()

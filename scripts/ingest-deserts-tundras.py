#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Deserts + tundras for FootPrint globe — Natural Earth geography regions (OSINT).
Deserts: FEATURECLA Desert (+ Great Basin). Tundra: NE Tundra + Arctic plains/lowlands.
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
SRC_10M = "ne_10m_geography_regions_polys.geojson"
SRC_50M = "ne_50m_geography_regions_polys.geojson"

# Extra Arctic tundra-ish named regions (not FEATURECLA=Tundra but cryic plains)
TUNDRA_NAME_ALLOW = {
    "NORTH SLOPE",
    "NORTH SIBERIAN LOWLAND",
    "KOLYMA LOWLAND",
    "YUKON FLATS",
    "LAPLAND",
    "KNUD RASMUSSEN LAND",
    "BARREN GROUNDS",
    "CANADIAN SHIELD",
    "BOL’SHEZEMEL’SKAYA TUNDRA",
    "BOL'SHEZEMEL'SKAYA TUNDRA",
    "WESTERN SIBERIAN PLAIN",
    "YANA-INDIGIRKA LOWLAND",
    "ANADYR LOWLAND",
}

# Approximate major tundra belts (fill gaps where NE is sparse)
TUNDRA_BELTS: list[dict] = [
    {
        "name": "Arctic Coastal Plain · Alaska–Canada",
        "ring": [
            [-168, 68], [-155, 71], [-140, 70], [-120, 69], [-100, 68], [-90, 65],
            [-95, 62], [-120, 64], [-140, 65], [-155, 66], [-166, 65], [-168, 68],
        ],
    },
    {
        "name": "Siberian Arctic Tundra",
        "ring": [
            [60, 68], [80, 72], [100, 73], [120, 72], [140, 71], [160, 70], [175, 68],
            [170, 65], [150, 66], [130, 67], [110, 68], [90, 67], [70, 66], [60, 66], [60, 68],
        ],
    },
    {
        "name": "Fennoscandian Tundra",
        "ring": [
            [10, 70], [20, 71], [30, 70], [35, 68], [30, 66], [20, 66], [12, 67], [10, 70],
        ],
    },
    {
        "name": "Chukotka–Bering Tundra",
        "ring": [
            [170, 66], [180, 68], [-175, 67], [-170, 65], [-175, 63], [175, 63], [170, 66],
        ],
    },
    {
        "name": "Patagonian Steppe · cold desert edge",
        "ring": [
            [-73, -42], [-68, -42], [-66, -48], [-68, -52], [-72, -51], [-73, -46], [-73, -42],
        ],
        "kind": "desert",  # cold desert / steppe — paint with deserts
    },
]


def fetch(name: str) -> dict:
    cache = Path("/tmp") / name
    if cache.exists() and cache.stat().st_size > 1000:
        return json.loads(cache.read_text())
    print(f"fetching {name}…")
    with urllib.request.urlopen(BASE + name, timeout=180) as r:
        data = r.read()
    cache.write_bytes(data)
    return json.loads(data.decode())


def prop(p: dict, *keys: str) -> str:
    for k in keys:
        if k in p and p[k] not in (None, ""):
            return str(p[k])
        ku, kl = k.upper(), k.lower()
        if ku in p and p[ku] not in (None, ""):
            return str(p[ku])
        if kl in p and p[kl] not in (None, ""):
            return str(p[kl])
    return ""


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


def mean_lat(ring: list) -> float:
    return sum(p[1] for p in ring) / max(1, len(ring))


def norm_name(s: str) -> str:
    return (
        s.upper()
        .replace("’", "'")
        .replace("‘", "'")
        .replace("`", "'")
        .strip()
    )


def extract_deserts(feats: list, *, min_area: float, max_rings: int, max_pts: int) -> list[dict]:
    ranked: list[tuple[float, list, str]] = []
    for f in feats:
        p = f.get("properties") or {}
        fc = prop(p, "featurecla", "FEATURECLA")
        name = prop(p, "name", "NAME", "label", "LABEL")
        nn = norm_name(name)
        is_desert = fc == "Desert" or nn in {"GREAT BASIN", "GREAT SALT LAKE DESERT"}
        if not is_desert:
            continue
        g = f.get("geometry")
        if not g:
            continue
        for ring in exterior_rings(g):
            a = ring_area(ring)
            if a < min_area:
                continue
            ranked.append((a, ring, name or "Desert"))
    ranked.sort(key=lambda t: t[0], reverse=True)
    out: list[dict] = []
    seen = set()
    for a, ring, name in ranked:
        key = norm_name(name)
        # keep multiple polygons per named desert (Sahara scraps) but cap total
        simp = simplify_ring(ring, max_pts)
        if len(simp) < 4:
            continue
        cx, cy = centroid(simp)
        dedupe = f"{key}:{round(cx,1)}:{round(cy,1)}"
        if dedupe in seen:
            continue
        seen.add(dedupe)
        out.append(
            {
                "name": name,
                "kind": "desert",
                "ring": simp,
                "area": round(a, 4),
                "cx": round(cx, 3),
                "cy": round(cy, 3),
            }
        )
        if len(out) >= max_rings:
            break
    return out


def extract_tundras(feats: list, *, min_area: float, max_rings: int, max_pts: int) -> list[dict]:
    ranked: list[tuple[float, list, str]] = []
    for f in feats:
        p = f.get("properties") or {}
        fc = prop(p, "featurecla", "FEATURECLA")
        name = prop(p, "name", "NAME", "label", "LABEL")
        nn = norm_name(name)
        g = f.get("geometry")
        if not g:
            continue
        for ring in exterior_rings(g):
            lat = mean_lat(ring)
            # skip Antarctic ice continent (already ice sheets)
            if lat < -55:
                continue
            allow = fc == "Tundra" or nn in TUNDRA_NAME_ALLOW
            # high-Arctic plains/lowlands
            if not allow and fc in ("Plain", "Lowland") and lat >= 62:
                allow = True
            if not allow:
                continue
            a = ring_area(ring)
            if a < min_area:
                continue
            ranked.append((a, ring, name or "Tundra"))
    ranked.sort(key=lambda t: t[0], reverse=True)
    out: list[dict] = []
    seen = set()
    for a, ring, name in ranked:
        simp = simplify_ring(ring, max_pts)
        if len(simp) < 4:
            continue
        cx, cy = centroid(simp)
        dedupe = f"{norm_name(name)}:{round(cx,1)}:{round(cy,1)}"
        if dedupe in seen:
            continue
        seen.add(dedupe)
        out.append(
            {
                "name": name,
                "kind": "tundra",
                "ring": simp,
                "area": round(a, 4),
                "cx": round(cx, 3),
                "cy": round(cy, 3),
            }
        )
        if len(out) >= max_rings:
            break
    return out


def belt_to_feat(belt: dict, kind: str) -> dict:
    ring = [[float(p[0]), float(p[1])] for p in belt["ring"]]
    if ring[0] != ring[-1]:
        ring.append(ring[0][:])
    cx, cy = centroid(ring)
    return {
        "name": belt["name"],
        "kind": kind,
        "ring": ring,
        "area": round(ring_area(ring), 4),
        "cx": round(cx, 3),
        "cy": round(cy, 3),
        "source": "belt",
    }


def main() -> None:
    # Prefer 10m for desert detail; 50m fine too — use 10m
    fc10 = fetch(SRC_10M)
    deserts = extract_deserts(fc10["features"], min_area=0.04, max_rings=90, max_pts=72)
    tundras = extract_tundras(fc10["features"], min_area=0.08, max_rings=60, max_pts=72)

    for belt in TUNDRA_BELTS:
        kind = belt.get("kind", "tundra")
        feat = belt_to_feat(belt, kind)
        if kind == "desert":
            deserts.append(feat)
        else:
            tundras.append(feat)

    plate = {
        "kind": "biomes-desert-tundra",
        "principle": "deserts · tundras — Natural Earth regions + Arctic belts → globe paint",
        "water_lock": "OSINT pours IN · processing stays local",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "sources": {
            "regions": f"Natural Earth · {SRC_10M}",
            "belts": "hand-simplified Arctic tundra belts (gap fill)",
        },
        "deserts": deserts,
        "tundras": tundras,
        "counts": {"deserts": len(deserts), "tundras": len(tundras)},
    }

    out_json = OUT / "biomes-desert-tundra.json"
    out_json.write_text(json.dumps(plate, separators=(",", ":")))
    print(
        f"wrote {out_json} · deserts {len(deserts)} · tundras {len(tundras)} · "
        f"{out_json.stat().st_size // 1024} KB"
    )

    feats = []
    for d in deserts:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "desert", "name": d["name"], "family": "biome"},
                "geometry": {"type": "Polygon", "coordinates": [d["ring"]]},
            }
        )
    for t in tundras:
        feats.append(
            {
                "type": "Feature",
                "properties": {"kind": "tundra", "name": t["name"], "family": "biome"},
                "geometry": {"type": "Polygon", "coordinates": [t["ring"]]},
            }
        )
    geo = {
        "type": "FeatureCollection",
        "properties": {"kind": "biomes-desert-tundra", "counts": plate["counts"]},
        "features": feats,
    }
    out_gj = OUT / "biomes-desert-tundra.geojson"
    out_gj.write_text(json.dumps(geo, separators=(",", ":")))
    print(f"wrote {out_gj} · {len(feats)} features · {out_gj.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()

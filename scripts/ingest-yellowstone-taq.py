#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Yellowstone ZOOM-IN — pools · colors · microbes → Thermus aquaticus → Taq polymerase.

Old Faithful gushes UP; runoff trickles DOWN. Color rings are where we look for life.
Deepest zoom finds Thermus aquaticus (Mushroom Spring) and Taq polymerase (PCR enzyme).
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality" / "yellowstone-taq.geojson"
META = ROOT / "public" / "data" / "reality" / "yellowstone-taq-meta.json"

# lon, lat
OLD_FAITHFUL = (-110.8281, 44.4605)
GRAND_PRISMATIC = (-110.8383, 44.5250)
MUSHROOM = (-110.7978, 44.5387)  # Lower Geyser Basin · Brock / Freeze
OCTOPUS = (-110.7979, 44.5342)
MAMMOTH = (-110.6920, 44.9769)
NORRIS = (-110.7036, 44.7269)
PARK_CENTER = (-110.55, 44.60)


def ring_poly(lon: float, lat: float, r_deg: float, n: int = 48) -> list[list[float]]:
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        # stretch lon for latitude
        pts.append([lon + r_deg * math.cos(a) / max(0.2, math.cos(math.radians(lat))), lat + r_deg * math.sin(a)])
    pts.append(pts[0][:])
    return pts


def annulus(lon: float, lat: float, r_out: float, r_in: float) -> list[list[list[float]]]:
    """GeoJSON polygon with hole (outer CCW, inner CW)."""
    outer = ring_poly(lon, lat, r_out)
    inner = list(reversed(ring_poly(lon, lat, r_in)))
    return [outer, inner]


def feat(geom: dict, props: dict) -> dict:
    return {"type": "Feature", "geometry": geom, "properties": props}


def main() -> None:
    features: list[dict] = []

    # ── z6–10 park beacon ──
    features.append(
        feat(
            {"type": "Point", "coordinates": list(PARK_CENTER)},
            {
                "name": "Yellowstone National Park",
                "kind": "park",
                "tier": "park",
                "min_zoom": 5,
                "max_zoom": 10,
                "color": "#f2c85a",
                "note": "ZOOM IN · hot springs · colors · microbes · Taq",
            },
        )
    )

    # ── z10–13 basins ──
    for name, lon, lat, note in [
        ("Upper Geyser Basin · Old Faithful", *OLD_FAITHFUL, "geyser up · runoff down"),
        ("Midway · Grand Prismatic", *GRAND_PRISMATIC, "rainbow microbial mats"),
        ("Lower Geyser Basin · Mushroom Spring", *MUSHROOM, "Thermus aquaticus home"),
        ("Norris Geyser Basin", *NORRIS, "hottest · acidic"),
        ("Mammoth Hot Springs", *MAMMOTH, "travertine terraces"),
    ]:
        features.append(
            feat(
                {"type": "Point", "coordinates": [lon, lat]},
                {
                    "name": name,
                    "kind": "basin",
                    "tier": "basin",
                    "min_zoom": 10,
                    "max_zoom": 13,
                    "color": "#e67e22",
                    "note": note,
                },
            )
        )

    # ── z12–16 named features ──
    for name, lon, lat, kind, note in [
        ("Old Faithful", *OLD_FAITHFUL, "geyser", "GUSHES UP · then trickles down"),
        ("Grand Prismatic Spring", *GRAND_PRISMATIC, "hot-spring", "colors = microbial bands"),
        ("Mushroom Spring", *MUSHROOM, "hot-spring", "Brock & Freeze 1966 · T. aquaticus"),
        ("Octopus Spring", *OCTOPUS, "hot-spring", "thermophile classic"),
    ]:
        features.append(
            feat(
                {"type": "Point", "coordinates": [lon, lat]},
                {
                    "name": name,
                    "kind": kind,
                    "tier": "feature",
                    "min_zoom": 12,
                    "max_zoom": 16,
                    "color": "#f2c85a" if kind == "geyser" else "#e67e22",
                    "note": note,
                },
            )
        )

    # ── Old Faithful: eruption UP + runoff DOWN (z13–18) ──
    of_lon, of_lat = OLD_FAITHFUL
    features.append(
        feat(
            {
                "type": "LineString",
                "coordinates": [
                    [of_lon, of_lat],
                    [of_lon, of_lat + 0.0018],  # UP plume
                ],
            },
            {
                "name": "Old Faithful · GUSH UP",
                "kind": "eruption-up",
                "tier": "flow",
                "min_zoom": 13,
                "max_zoom": 19,
                "color": "#7fdbff",
                "note": "steam + water column",
            },
        )
    )
    features.append(
        feat(
            {
                "type": "LineString",
                "coordinates": [
                    [of_lon, of_lat],
                    [of_lon + 0.0009, of_lat - 0.0012],
                    [of_lon + 0.0018, of_lat - 0.0024],
                    [of_lon + 0.0026, of_lat - 0.0035],
                ],
            },
            {
                "name": "Old Faithful · runoff DOWN",
                "kind": "runoff-down",
                "tier": "flow",
                "min_zoom": 13,
                "max_zoom": 19,
                "color": "#58a6ff",
                "note": "trickle · cool · mats begin",
            },
        )
    )

    # ── Color rings — Grand Prismatic (z14–19) ──
    # hot center → cool edge: sterile → yellow Thermus → orange → green → dark
    gp_bands = [
        ("sterile · too hot", 0.00035, None, "#a8d4ff", ">73°C · few cells"),
        ("yellow · Thermus zone", 0.00075, 0.00035, "#f2c85a", "~70°C · Thermus spp."),
        ("orange · Chloroflexus", 0.00125, 0.00075, "#e67e22", "~60°C · filament mats"),
        ("green · Synechococcus", 0.00185, 0.00125, "#2ecc71", "~50°C · cyanobacteria"),
        ("brown edge · diverse", 0.0025, 0.00185, "#8B4513", "<45°C · mixed community"),
    ]
    for name, r_out, r_in, color, note in gp_bands:
        if r_in is None:
            geom = {"type": "Polygon", "coordinates": [ring_poly(*GRAND_PRISMATIC, r_out)]}
        else:
            geom = {"type": "Polygon", "coordinates": annulus(*GRAND_PRISMATIC, r_out, r_in)}
        features.append(
            feat(
                geom,
                {
                    "name": f"Grand Prismatic · {name}",
                    "kind": "color-ring",
                    "tier": "color",
                    "min_zoom": 14,
                    "max_zoom": 19,
                    "color": color,
                    "note": note,
                    "spring": "Grand Prismatic",
                },
            )
        )

    # ── Color rings — Mushroom Spring (z15–20) · path to Taq ──
    ms_bands = [
        ("hot core", 0.0002, None, "#c0e0ff", "near boiling source"),
        ("yellow-orange · Thermus", 0.00045, 0.0002, "#f0b429", "Thermus aquaticus niche"),
        ("green mat", 0.0007, 0.00045, "#27ae60", "photosynthetic edge"),
    ]
    for name, r_out, r_in, color, note in ms_bands:
        if r_in is None:
            geom = {"type": "Polygon", "coordinates": [ring_poly(*MUSHROOM, r_out)]}
        else:
            geom = {"type": "Polygon", "coordinates": annulus(*MUSHROOM, r_out, r_in)}
        features.append(
            feat(
                geom,
                {
                    "name": f"Mushroom Spring · {name}",
                    "kind": "color-ring",
                    "tier": "color",
                    "min_zoom": 15,
                    "max_zoom": 20,
                    "color": color,
                    "note": note,
                    "spring": "Mushroom Spring",
                },
            )
        )

    # ── Microbe labels (z15–20) ──
    microbes = [
        (*GRAND_PRISMATIC, 0.0009, 0.0, "Thermus spp.", "yellow band · heat lovers"),
        (*GRAND_PRISMATIC, 0.0014, 0.0002, "Chloroflexus", "orange filament mat"),
        (*GRAND_PRISMATIC, 0.0019, -0.0002, "Synechococcus", "green cyanobacteria"),
        (*MUSHROOM, 0.00035, 0.0, "Thermus aquaticus", "THE find · Brock 1966–69"),
        (*OCTOPUS, 0.0, 0.0, "thermophile community", "classic research spring"),
    ]
    for lon0, lat0, dlon, dlat, name, note in microbes:
        features.append(
            feat(
                {"type": "Point", "coordinates": [lon0 + dlon, lat0 + dlat]},
                {
                    "name": name,
                    "kind": "microbe",
                    "tier": "microbe",
                    "min_zoom": 15,
                    "max_zoom": 21,
                    "color": "#9b59b6",
                    "note": note,
                },
            )
        )

    # ── Thermus aquaticus pin (z16–22) ──
    features.append(
        feat(
            {"type": "Point", "coordinates": list(MUSHROOM)},
            {
                "name": "Thermus aquaticus",
                "kind": "thermus",
                "tier": "organism",
                "min_zoom": 16,
                "max_zoom": 22,
                "color": "#e74c3c",
                "note": "nonsporulating extreme thermophile · J. Bacteriol. 1969",
                "species": "Thermus aquaticus",
                "isolate": "Mushroom Spring · Lower Geyser Basin",
            },
        )
    )

    # ── Taq polymerase FIND (z17–24) ──
    features.append(
        feat(
            {"type": "Point", "coordinates": [MUSHROOM[0] + 0.00015, MUSHROOM[1] + 0.0001]},
            {
                "name": "Taq polymerase",
                "kind": "taq",
                "tier": "enzyme",
                "min_zoom": 17,
                "max_zoom": 24,
                "color": "#ff00aa",
                "note": "heat-stable DNA polymerase · enabled PCR · found, not engineered",
                "enzyme": "Taq polymerase",
                "from": "Thermus aquaticus",
                "why": "stable at 95°C because the organism had no choice",
            },
        )
    )

    doc = {
        "type": "FeatureCollection",
        "name": "yellowstone-taq",
        "features": features,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, indent=2) + "\n")
    tiers: dict[str, int] = {}
    for f in features:
        t = str(f["properties"].get("tier", "?"))
        tiers[t] = tiers.get(t, 0) + 1
    meta = {
        "kind": "yellowstone-taq",
        "updated": datetime.now(timezone.utc).isoformat(),
        "features": len(features),
        "tiers": tiers,
        "zoom_path": "park→basin→feature→color→microbe→Thermus→Taq",
        "note": "Old Faithful up/down · Grand Prismatic colors · Mushroom Spring T. aquaticus → Taq",
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(f"wrote {OUT} · {len(features)} features")
    print(json.dumps(tiers))


if __name__ == "__main__":
    main()

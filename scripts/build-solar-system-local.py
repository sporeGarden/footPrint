#!/usr/bin/env python3
"""Local maps for all planets+moons · cross-anchor to Earth · Kenshi via Ganymede/Callisto only."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

EARTH = (-84.48, 42.73)  # lon, lat — eastGate / Lansing BR
OUT = Path(r"N:\Gaia\data\reality\solar-system-local.geojson")
FP = Path(r"N:\Gaia\gardens\proto\footPrint\public\data\reality")

PLANETS = [
    ("sun", "Sun", 0.0, 0.0, 8.0, "#f5c542", 0.0, "center · AU origin"),
    ("mercury", "Mercury", 25.0, 8.0, 3.0, "#b0a090", 0.387, "innermost"),
    ("venus", "Venus", 45.0, -5.0, 4.0, "#e8c87a", 0.723, "morning/evening"),
    ("earth", "Earth · home", -84.48, 42.73, 0.0, "#4a9fd4", 1.0, "REAL WGS84 · local maps live here"),
    ("mars", "Mars", 70.0, 15.0, 4.5, "#c45a3a", 1.524, "walkable plate"),
    ("jupiter", "Jupiter", 175.0, 28.5, 6.0, "#c4a35a", 5.203, "parent of Kenshi"),
    ("saturn", "Saturn", -40.0, -20.0, 5.5, "#e0d090", 9.537, "rings · water ice glass"),
    ("uranus", "Uranus", -120.0, 25.0, 4.0, "#7ec8e3", 19.19, "ice giant"),
    ("neptune", "Neptune", 140.0, -30.0, 4.0, "#3a6fd4", 30.07, "ice giant"),
    ("pluto", "Pluto", -160.0, -40.0, 2.5, "#c8b8a8", 39.5, "dwarf · Charon lock"),
]

MOONS = [
    ("luna", "Luna · The Moon", 23.47, 0.67, "earth", "Earth I", False, "#c0c8d4", "selenographic local"),
    ("phobos", "Phobos", 68.0, 16.5, "mars", "Mars I", False, "#a09080", "mars local"),
    ("deimos", "Deimos", 72.0, 13.5, "mars", "Mars II", False, "#908070", "mars local"),
    ("io", "Io", 172.0, 29.0, "jupiter", "Jupiter I", False, "#e8b86d", "Kenshi sky: Mercury"),
    ("europa", "Europa", 174.0, 31.2, "jupiter", "Jupiter II", False, "#c8d4e8", "Kenshi sky: Venus"),
    (
        "ganymede",
        "Ganymede · Kenshi.Reborn",
        180.0,
        30.0,
        "jupiter",
        "Jupiter III",
        True,
        "#f2c85a",
        "HOME · tidally locked · path to Kenshi",
    ),
    (
        "callisto",
        "Callisto",
        185.0,
        27.5,
        "jupiter",
        "Jupiter IV",
        True,
        "#9a8b7a",
        "sibling path — can see Kenshi from here",
    ),
    ("titan", "Titan", -38.0, -18.0, "saturn", "Saturn VI", False, "#d4a574", "thick air"),
    ("enceladus", "Enceladus", -42.0, -22.0, "saturn", "Saturn II", False, "#e8f0ff", "plumes"),
    ("triton", "Triton", 142.0, -28.0, "neptune", "Neptune I", False, "#a0c0d4", "retrograde"),
    ("titania", "Titania", -118.0, 27.0, "uranus", "Uranus III", False, "#b0c8d0", ""),
    ("charon", "Charon", -158.0, -38.0, "pluto", "Pluto I", False, "#b0a898", "dual lock"),
]


def pad_poly(lon: float, lat: float, half: float):
    if half <= 0:
        return None
    return [
        [
            [lon - half, lat - half],
            [lon + half, lat - half],
            [lon + half, lat + half],
            [lon - half, lat + half],
            [lon - half, lat - half],
        ]
    ]


def main() -> int:
    features: list[dict] = []

    for pid, name, lon, lat, half, color, au, note in PLANETS:
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "id": pid,
                    "name": name,
                    "kind": "planet" if pid != "sun" else "star",
                    "body": pid,
                    "au": au,
                    "color": color,
                    "zoom": 3 if pid != "earth" else 6,
                    "local_map": True,
                    "note": note,
                    "layer": "solar-system-local",
                },
            }
        )
        poly = pad_poly(lon, lat, half)
        if poly:
            features.append(
                {
                    "type": "Feature",
                    "geometry": {"type": "Polygon", "coordinates": poly},
                    "properties": {
                        "id": f"{pid}-pad",
                        "name": f"{name} local pad",
                        "kind": "body-pad",
                        "body": pid,
                        "color": color,
                        "layer": "solar-system-local",
                    },
                }
            )
        if pid != "earth":
            features.append(
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[lon, lat], list(EARTH)],
                    },
                    "properties": {
                        "id": f"anchor-{pid}-earth",
                        "name": f"{name} ↔ Earth",
                        "kind": "cross-anchor",
                        "from": pid,
                        "to": "earth",
                        "law": "cross-anchor to Earth local",
                        "layer": "solar-system-local",
                    },
                }
            )

    for mid, name, lon, lat, parent, desig, dive, color, note in MOONS:
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "id": mid,
                    "name": name,
                    "kind": "moon",
                    "body": mid,
                    "parent": parent,
                    "designation": desig,
                    "color": color,
                    "zoom": 7 if dive else 6,
                    "local_map": True,
                    "dive_kenshi": dive,
                    "see_kenshi": dive,
                    "note": note,
                    "layer": "solar-system-local",
                },
            }
        )
        parent_pt = next((p for p in PLANETS if p[0] == parent), None)
        if parent_pt:
            features.append(
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[lon, lat], [parent_pt[2], parent_pt[3]]],
                    },
                    "properties": {
                        "id": f"orbit-{mid}",
                        "name": f"{name} · {parent}",
                        "kind": "moon-link",
                        "from": mid,
                        "to": parent,
                        "layer": "solar-system-local",
                    },
                }
            )
        if parent != "earth":
            features.append(
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[lon, lat], list(EARTH)],
                    },
                    "properties": {
                        "id": f"anchor-{mid}-earth",
                        "name": f"{name} ↔ Earth",
                        "kind": "cross-anchor",
                        "from": mid,
                        "to": "earth",
                        "layer": "solar-system-local",
                    },
                }
            )

    features.append(
        {
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": list(EARTH)},
            "properties": {
                "id": "earth-cross-hub",
                "name": "Earth · cross-anchor hub",
                "kind": "earth-hub",
                "law": "All solar local maps cross-anchor here. Kenshi NOT visible from Earth — go Ganymede or Callisto.",
                "layer": "solar-system-local",
            },
        }
    )

    fc = {
        "type": "FeatureCollection",
        "name": "solar-system-local",
        "meta": {
            "ts": datetime.now(timezone.utc).isoformat(),
            "principle": "Local maps all planets+moons · cross-anchor Earth · Kenshi only via Ganymede/Callisto",
            "earth_hub": {"lon": EARTH[0], "lat": EARTH[1]},
            "kenshi_visibility": "ganymede|callisto only — not Earth",
            "planets": len(PLANETS),
            "moons": len(MOONS),
            "feature_count": len(features),
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc), encoding="utf-8")
    FP.mkdir(parents=True, exist_ok=True)
    (FP / "solar-system-local.geojson").write_text(json.dumps(fc), encoding="utf-8")
    print(json.dumps(fc["meta"], indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

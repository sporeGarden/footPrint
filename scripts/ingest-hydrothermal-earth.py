#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Hydrothermal Earth geotags — Yellowstone · hot springs · vents · Mariana canyon · volcanic peaks/islands."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality" / "hydrothermal-earth.geojson"
META = ROOT / "public" / "data" / "reality" / "hydrothermal-earth-meta.json"

# lon, lat — GeoJSON order
HOT_SPRINGS = [
    ("Yellowstone · Old Faithful", -110.8281, 44.4605, "USA", "geyser"),
    ("Yellowstone · Grand Prismatic", -110.8383, 44.5250, "USA", "hot-spring"),
    ("Yellowstone · Mushroom Spring", -110.7978, 44.5387, "USA", "hot-spring"),
    ("Yellowstone · Octopus Spring", -110.7979, 44.5342, "USA", "hot-spring"),
    ("Yellowstone · Mammoth Hot Springs", -110.6920, 44.9769, "USA", "hot-spring"),
    ("Yellowstone · Norris Geyser Basin", -110.7036, 44.7269, "USA", "geyser"),
    ("Hot Springs National Park AR", -93.0533, 34.5134, "USA", "hot-spring"),
    ("Banff Upper Hot Springs", -115.5708, 51.1667, "Canada", "hot-spring"),
    ("Geysir · Haukadalur", -20.2991, 64.3104, "Iceland", "geyser"),
    ("Blue Lagoon · Grindavík", -22.4483, 63.8804, "Iceland", "hot-spring"),
    ("Deildartunguhver", -21.3670, 64.6630, "Iceland", "hot-spring"),
    ("Rotorua · Pohutu", 176.2530, -38.1590, "NZ", "geyser"),
    ("Champagne Pool · Waiotapu", 176.3800, -38.3550, "NZ", "hot-spring"),
    ("Pamukkale · Hierapolis", 29.1252, 37.9137, "Turkey", "hot-spring"),
    ("Hakone Ōwakudani", 139.0200, 35.2420, "Japan", "fumarole"),
    ("Beppu · Blood Pond", 131.4710, 33.3160, "Japan", "hot-spring"),
    ("Jigokudani Monkey Park", 138.4530, 36.7330, "Japan", "hot-spring"),
    ("Valley of Geysers · Kamchatka", 160.1390, 54.4310, "Russia", "geyser"),
    ("El Tatio", -68.0100, -22.3330, "Chile", "geyser"),
    ("Dallol · Danakil", 40.3000, 14.2400, "Ethiopia", "hot-spring"),
    ("Termas de Papallacta", -78.1400, -0.3700, "Ecuador", "hot-spring"),
    ("Huanglong · Sichuan", 103.8320, 32.7560, "China", "hot-spring"),
    ("Beitou Hot Springs · Taipei", 121.5140, 25.1370, "Taiwan", "hot-spring"),
    ("Furnas · São Miguel", -25.3100, 37.7720, "Portugal", "hot-spring"),
    ("Calistoga · Napa", -122.5800, 38.5780, "USA", "hot-spring"),
    ("Thermopolis WY", -108.2120, 43.6460, "USA", "hot-spring"),
    ("Lassen · Bumpass Hell", -121.4600, 40.4570, "USA", "fumarole"),
]

VENTS = [
    ("Lost City · Atlantis Massif", -42.1200, 30.1200, -750, "MAR"),
    ("TAG hydrothermal mound", -44.8260, 26.1370, -3650, "MAR"),
    ("Rainbow vent field", -33.9020, 36.2300, -2300, "MAR"),
    ("Lucky Strike", -32.2750, 37.2930, -1700, "MAR"),
    ("Snake Pit", -44.9500, 23.3680, -3480, "MAR"),
    ("Broken Spur", -43.1700, 29.1700, -3100, "MAR"),
    ("East Pacific Rise 9°N", -104.2920, 9.8390, -2500, "EPR"),
    ("East Pacific Rise 21°N", -109.1000, 20.8300, -2600, "EPR"),
    ("Endeavour · Juan de Fuca", -129.0980, 47.9490, -2200, "JdF"),
    ("Axial Seamount", -130.0000, 45.9500, -1500, "JdF"),
    ("Guaymas Basin vents", -111.4000, 27.0000, -2000, "GoC"),
    ("Mid-Cayman Rise · Beebe", -81.7200, 18.5070, -4960, "Cayman"),
    ("Brothers Volcano vents", 179.0600, -34.8600, -1600, "Kermadec"),
    ("Lau Basin · Tonga", -176.2000, -20.0000, -1800, "Lau"),
    ("Mariana back-arc vents", 144.0000, 18.0000, -3000, "Mariana"),
    ("Central Indian Ridge vents", 66.5000, -25.3000, -2800, "CIR"),
    ("SW Indian Ridge vents", 52.3000, -37.4000, -2900, "SWIR"),
    ("East Scotia Ridge vents", -30.0000, -56.0000, -2600, "ESR"),
]

# Mariana trench axis (approx) + Challenger Deep — underwater Grand Canyon
MARIANA_AXIS = [
    (142.20, 11.20),
    (142.40, 11.30),
    (142.55, 11.35),
    (142.5917, 11.3733),  # Challenger Deep
    (142.70, 11.45),
    (143.00, 12.00),
    (143.50, 13.00),
    (144.00, 14.50),
    (144.50, 16.00),
    (145.00, 17.50),
    (145.50, 19.00),
    (146.00, 20.50),
    (146.30, 21.50),
]

MOUNTAINS_ISLANDS = [
    ("Mauna Kea", -155.4681, 19.8207, 4207, "volcanic-peak", "Hawaiʻi"),
    ("Mauna Loa", -155.6081, 19.4797, 4169, "volcanic-peak", "Hawaiʻi"),
    ("Kīlauea", -155.2868, 19.4069, 1247, "volcanic-peak", "Hawaiʻi"),
    ("Haleakalā", -156.2533, 20.7097, 3055, "volcanic-peak", "Maui"),
    ("Mount Fuji", 138.7274, 35.3606, 3776, "volcanic-peak", "Japan"),
    ("Mount Etna", 15.0042, 37.7510, 3329, "volcanic-peak", "Sicily"),
    ("Stromboli", 15.2133, 38.7892, 924, "volcanic-island", "Italy"),
    ("Vesuvius", 14.4289, 40.8214, 1281, "volcanic-peak", "Italy"),
    ("Santorini · Thera", 25.4310, 36.3932, 567, "volcanic-island", "Greece"),
    ("Anak Krakatau", 105.4230, -6.1020, 300, "volcanic-island", "Indonesia"),
    ("Mount St. Helens", -122.1944, 46.1914, 2549, "volcanic-peak", "USA"),
    ("Mount Rainier", -121.7603, 46.8523, 4392, "volcanic-peak", "USA"),
    ("Eyjafjallajökull", -19.6133, 63.6314, 1651, "volcanic-peak", "Iceland"),
    ("Reykjanes · Fagradalsfjall", -22.2700, 63.9000, 385, "volcanic-peak", "Iceland"),
    ("Teide · Tenerife", -16.6420, 28.2724, 3715, "volcanic-peak", "Canary"),
    ("Piton de la Fournaise", 55.7130, -21.2420, 2632, "volcanic-peak", "Réunion"),
    ("Galápagos · Fernandina", -91.5400, -0.3700, 1476, "volcanic-island", "Ecuador"),
    ("Tristan da Cunha", -12.2800, -37.1050, 2060, "volcanic-island", "S. Atlantic"),
    ("Surtsey", -20.6047, 63.3033, 155, "volcanic-island", "Iceland"),
    ("Kilimanjaro", 37.3556, -3.0674, 5895, "volcanic-peak", "Tanzania"),
    ("Mount Everest", 86.9250, 27.9881, 8849, "mountain", "Himalaya"),
    ("Denali", -151.0070, 63.0695, 6190, "mountain", "Alaska"),
    ("Aconcagua", -70.0109, -32.6532, 6961, "mountain", "Andes"),
    ("Olympus · Greece", 22.3500, 40.0856, 2918, "mountain", "Greece"),
    ("Popocatépetl", -98.6220, 19.0225, 5426, "volcanic-peak", "Mexico"),
    ("Cotopaxi", -78.4378, -0.6800, 5897, "volcanic-peak", "Ecuador"),
    ("Mount Erebus", 167.0170, -77.5300, 3794, "volcanic-peak", "Antarctica"),
    ("Sakurajima", 130.6570, 31.5850, 1117, "volcanic-peak", "Japan"),
    ("Mayon", 123.6850, 13.2570, 2463, "volcanic-peak", "Philippines"),
    ("Taal", 120.9930, 14.0110, 311, "volcanic-island", "Philippines"),
]


def feat_point(name: str, lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {"name": name, **props},
    }


def main() -> None:
    features: list[dict] = []

    for name, lon, lat, country, kind in HOT_SPRINGS:
        features.append(
            feat_point(
                name,
                lon,
                lat,
                {
                    "kind": kind,
                    "family": "hot-spring",
                    "country": country,
                    "color_lock": "amber",
                    "ring": "hydro",
                },
            )
        )

    for name, lon, lat, depth, ridge in VENTS:
        features.append(
            feat_point(
                name,
                lon,
                lat,
                {
                    "kind": "hydrothermal-vent",
                    "family": "vent",
                    "depth_m": depth,
                    "ridge": ridge,
                    "color_lock": "vent-red",
                    "ring": "ocean",
                },
            )
        )

    features.append(
        {
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": MARIANA_AXIS},
            "properties": {
                "name": "Mariana Trench · underwater Grand Canyon",
                "kind": "trench-axis",
                "family": "trench",
                "alias": "Grand Canyon of the Deep",
                "max_depth_m": -10994,
                "color_lock": "trench-violet",
                "ring": "ocean",
            },
        }
    )
    features.append(
        feat_point(
            "Challenger Deep · Mariana",
            142.5917,
            11.3733,
            {
                "kind": "trench-deep",
                "family": "trench",
                "alias": "floor of the underwater Grand Canyon",
                "depth_m": -10994,
                "color_lock": "trench-violet",
                "ring": "ocean",
            },
        )
    )

    for name, lon, lat, elev, kind, region in MOUNTAINS_ISLANDS:
        features.append(
            feat_point(
                name,
                lon,
                lat,
                {
                    "kind": kind,
                    "family": "mountain-island",
                    "elev_m": elev,
                    "region": region,
                    "color_lock": "peak-stone",
                    "ring": "relief",
                },
            )
        )

    doc = {
        "type": "FeatureCollection",
        "name": "hydrothermal-earth",
        "features": features,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, indent=2) + "\n")
    meta = {
        "kind": "hydrothermal-earth",
        "updated": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "hot_springs": len(HOT_SPRINGS),
            "vents": len(VENTS),
            "trench_feats": 2,
            "mountains_islands": len(MOUNTAINS_ISLANDS),
            "features": len(features),
        },
        "note": "Yellowstone + global hot springs · seafloor hydrothermal vents · Mariana Trench as underwater Grand Canyon · volcanic peaks/islands",
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(f"wrote {OUT} · {len(features)} features")
    print(json.dumps(meta["counts"]))


if __name__ == "__main__":
    main()

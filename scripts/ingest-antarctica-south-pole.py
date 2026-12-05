#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Build Antarctica South Pole GIS — coastline · ice shelves · COMNAP research stations (OSINT)."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality"
OUT.mkdir(parents=True, exist_ok=True)

# Simplified Natural-Earth-style coastline (lon, lat) — clockwise looking down on South Pole.
# Dense enough for globe fill; includes peninsula + Ross / Weddell embayments.
ANTARCTICA_COAST: list[list[float]] = [
    [0.0, -71.5],
    [10.0, -70.0],
    [20.0, -70.2],
    [30.0, -69.5],
    [40.0, -68.8],
    [50.0, -67.5],
    [60.0, -67.0],
    [70.0, -67.2],
    [80.0, -66.5],
    [90.0, -66.0],
    [100.0, -65.5],
    [110.0, -66.0],
    [120.0, -66.5],
    [130.0, -66.2],
    [140.0, -66.5],
    [150.0, -68.0],
    [160.0, -70.0],
    [170.0, -72.5],
    [175.0, -75.0],
    [180.0, -77.0],
    [-175.0, -77.5],
    [-170.0, -77.0],
    [-165.0, -76.0],
    [-160.0, -75.0],
    [-150.0, -76.0],
    [-140.0, -75.5],
    [-130.0, -74.0],
    [-120.0, -73.5],
    [-110.0, -73.0],
    [-100.0, -72.0],
    [-90.0, -71.0],
    [-80.0, -72.0],
    [-75.0, -69.0],
    [-70.0, -68.0],
    [-65.0, -65.0],
    [-63.0, -64.0],
    [-60.0, -63.0],  # tip of Antarctic Peninsula
    [-58.0, -64.5],
    [-60.0, -66.0],
    [-62.0, -68.0],
    [-60.0, -70.0],
    [-55.0, -72.0],
    [-50.0, -74.0],
    [-45.0, -76.0],
    [-40.0, -77.5],
    [-30.0, -76.0],
    [-20.0, -74.5],
    [-10.0, -72.5],
    [0.0, -71.5],
]

# Major ice shelves (simplified polygons)
ICE_SHELVES = [
    {
        "id": "ross-ice-shelf",
        "name": "Ross Ice Shelf",
        "ring": [
            [160.0, -78.0],
            [180.0, -78.0],
            [-160.0, -78.0],
            [-160.0, -85.0],
            [180.0, -85.0],
            [160.0, -85.0],
            [160.0, -78.0],
        ],
    },
    {
        "id": "ronne-filchner",
        "name": "Ronne–Filchner Ice Shelf",
        "ring": [
            [-60.0, -76.0],
            [-40.0, -76.0],
            [-30.0, -78.0],
            [-40.0, -82.0],
            [-60.0, -82.0],
            [-70.0, -80.0],
            [-60.0, -76.0],
        ],
    },
    {
        "id": "amery-ice-shelf",
        "name": "Amery Ice Shelf",
        "ring": [
            [70.0, -69.0],
            [75.0, -69.0],
            [75.0, -73.0],
            [70.0, -73.0],
            [70.0, -69.0],
        ],
    },
]

# COMNAP / public OSINT research stations (lon, lat) — permanent / year-round focus
STATIONS: list[dict] = [
    {"id": "amundsen-scott", "name": "Amundsen–Scott South Pole", "lon": 0.0, "lat": -90.0, "operator": "USA", "kind": "pole-station", "note": "Geographic South Pole · NSF"},
    {"id": "mcmurdo", "name": "McMurdo Station", "lon": 166.6863, "lat": -77.8419, "operator": "USA", "kind": "research-station", "note": "Ross Island · largest Antarctic station"},
    {"id": "scott-base", "name": "Scott Base", "lon": 166.7683, "lat": -77.8491, "operator": "NZ", "kind": "research-station"},
    {"id": "palmer", "name": "Palmer Station", "lon": -64.0531, "lat": -64.7742, "operator": "USA", "kind": "research-station", "note": "Antarctic Peninsula"},
    {"id": "rothera", "name": "Rothera Research Station", "lon": -68.1278, "lat": -67.5678, "operator": "UK", "kind": "research-station"},
    {"id": "halley-vi", "name": "Halley VI", "lon": -26.658, "lat": -75.581, "operator": "UK", "kind": "research-station", "note": "Brunt Ice Shelf"},
    {"id": "neumayer-iii", "name": "Neumayer III", "lon": -8.25, "lat": -70.6667, "operator": "DE", "kind": "research-station"},
    {"id": "concordia", "name": "Concordia Station", "lon": 123.3322, "lat": -75.0998, "operator": "FR/IT", "kind": "research-station", "note": "Dome C · inland"},
    {"id": "vostok", "name": "Vostok Station", "lon": 106.8374, "lat": -78.4645, "operator": "RU", "kind": "research-station", "note": "Cold pole · Lake Vostok"},
    {"id": "casey", "name": "Casey Station", "lon": 110.5276, "lat": -66.2821, "operator": "AU", "kind": "research-station"},
    {"id": "davis", "name": "Davis Station", "lon": 77.9674, "lat": -68.5766, "operator": "AU", "kind": "research-station"},
    {"id": "mawson", "name": "Mawson Station", "lon": 62.8738, "lat": -67.6027, "operator": "AU", "kind": "research-station"},
    {"id": "syowa", "name": "Syowa Station", "lon": 39.5813, "lat": -69.0045, "operator": "JP", "kind": "research-station"},
    {"id": "dome-fuji", "name": "Dome Fuji", "lon": 39.703, "lat": -77.317, "operator": "JP", "kind": "research-station"},
    {"id": "zhongshan", "name": "Zhongshan Station", "lon": 76.3722, "lat": -69.3736, "operator": "CN", "kind": "research-station"},
    {"id": "great-wall", "name": "Great Wall Station", "lon": -58.9617, "lat": -62.2167, "operator": "CN", "kind": "research-station"},
    {"id": "kunlun", "name": "Kunlun Station", "lon": 77.1167, "lat": -80.4167, "operator": "CN", "kind": "research-station", "note": "Dome A"},
    {"id": "taishan", "name": "Taishan Station", "lon": 76.9667, "lat": -73.85, "operator": "CN", "kind": "research-station"},
    {"id": "progress", "name": "Progress Station", "lon": 76.3889, "lat": -69.3789, "operator": "RU", "kind": "research-station"},
    {"id": "mirny", "name": "Mirny Station", "lon": 93.0147, "lat": -66.5519, "operator": "RU", "kind": "research-station"},
    {"id": "novolazarevskaya", "name": "Novolazarevskaya", "lon": 11.8231, "lat": -70.7764, "operator": "RU", "kind": "research-station"},
    {"id": "bellingshausen", "name": "Bellingshausen", "lon": -58.9606, "lat": -62.1989, "operator": "RU", "kind": "research-station"},
    {"id": "dumont-durville", "name": "Dumont d'Urville", "lon": 140.0014, "lat": -66.6628, "operator": "FR", "kind": "research-station"},
    {"id": "mario-zucchelli", "name": "Mario Zucchelli", "lon": 164.1133, "lat": -74.6944, "operator": "IT", "kind": "research-station"},
    {"id": "jang-bogo", "name": "Jang Bogo Station", "lon": 164.2283, "lat": -74.6236, "operator": "KR", "kind": "research-station"},
    {"id": "king-sejong", "name": "King Sejong Station", "lon": -58.7872, "lat": -62.2233, "operator": "KR", "kind": "research-station"},
    {"id": "troll", "name": "Troll Station", "lon": 2.535, "lat": -72.0119, "operator": "NO", "kind": "research-station"},
    {"id": "sanae-iv", "name": "SANAE IV", "lon": -2.84, "lat": -71.6726, "operator": "ZA", "kind": "research-station"},
    {"id": "princess-elisabeth", "name": "Princess Elisabeth", "lon": 23.347, "lat": -71.9499, "operator": "BE", "kind": "research-station", "note": "Zero-emission station"},
    {"id": "bharati", "name": "Bharati", "lon": 76.1951, "lat": -69.4069, "operator": "IN", "kind": "research-station"},
    {"id": "maitri", "name": "Maitri", "lon": 11.7333, "lat": -70.7667, "operator": "IN", "kind": "research-station"},
    {"id": "esperanza", "name": "Esperanza Base", "lon": -56.9967, "lat": -63.3975, "operator": "AR", "kind": "research-station"},
    {"id": "marambio", "name": "Marambio Base", "lon": -56.6308, "lat": -64.2383, "operator": "AR", "kind": "research-station"},
    {"id": "belgrano-ii", "name": "Belgrano II", "lon": -34.6167, "lat": -77.8667, "operator": "AR", "kind": "research-station"},
    {"id": "orcadas", "name": "Orcadas Base", "lon": -44.7372, "lat": -60.7378, "operator": "AR", "kind": "research-station", "note": "South Orkney · oldest continuously staffed"},
    {"id": "carlini", "name": "Carlini Base", "lon": -58.6678, "lat": -62.2381, "operator": "AR", "kind": "research-station"},
    {"id": "artigas", "name": "Artigas Base", "lon": -58.9031, "lat": -62.1844, "operator": "UY", "kind": "research-station"},
    {"id": "vernadsky", "name": "Vernadsky Research Base", "lon": -64.2578, "lat": -65.2456, "operator": "UA", "kind": "research-station"},
    {"id": "wasa", "name": "Wasa Station", "lon": -13.4167, "lat": -73.05, "operator": "SE", "kind": "research-station"},
    {"id": "erebus", "name": "Mount Erebus", "lon": 167.017, "lat": -77.53, "operator": "—", "kind": "volcanic-peak", "note": "Active volcano · Ross Island · 3794 m"},
]


def densify(ring: list[list[float]], step_deg: float = 2.0) -> list[list[float]]:
    """Insert lon/lat midpoints so globe fill doesn't collapse."""
    out: list[list[float]] = []
    for i in range(len(ring) - 1):
        a = ring[i]
        b = ring[i + 1]
        out.append(a)
        dlon = b[0] - a[0]
        # unwrap short arc across dateline
        if dlon > 180:
            dlon -= 360
        if dlon < -180:
            dlon += 360
        dist = (dlon**2 + (b[1] - a[1]) ** 2) ** 0.5
        n = max(1, int(dist / step_deg))
        for k in range(1, n):
            t = k / n
            lon = a[0] + dlon * t
            if lon > 180:
                lon -= 360
            if lon < -180:
                lon += 360
            lat = a[1] + (b[1] - a[1]) * t
            out.append([round(lon, 5), round(lat, 5)])
    out.append(ring[-1])
    return out


def coast_for_globe() -> list[list[float]]:
    """Closed densified coastline (paint layer adds polar fill separately)."""
    coast = densify(ANTARCTICA_COAST, step_deg=2.5)
    if coast[0] != coast[-1]:
        coast.append(coast[0][:])
    return coast


def build_geojson() -> dict:
    now = datetime.now(timezone.utc).isoformat()
    feats: list[dict] = []

    # Geographic South Pole
    feats.append(
        {
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [0.0, -90.0]},
            "properties": {
                "id": "geographic-south-pole",
                "name": "Geographic South Pole",
                "kind": "south-pole",
                "triad": "antarctica",
                "note": "90°S · axis · Amundsen–Scott",
            },
        }
    )

    # Continent outline
    coast = densify(ANTARCTICA_COAST, 2.5)
    feats.append(
        {
            "type": "Feature",
            "geometry": {"type": "Polygon", "coordinates": [coast]},
            "properties": {
                "id": "antarctica-continent",
                "name": "Antarctica",
                "kind": "antarctica-coast",
                "triad": "antarctica",
                "source": "simplified NE-style OSINT coastline",
            },
        }
    )

    for shelf in ICE_SHELVES:
        feats.append(
            {
                "type": "Feature",
                "geometry": {"type": "Polygon", "coordinates": [shelf["ring"]]},
                "properties": {
                    "id": shelf["id"],
                    "name": shelf["name"],
                    "kind": "ice-shelf",
                    "triad": "antarctica",
                },
            }
        )

    for s in STATIONS:
        props = {
            "id": s["id"],
            "name": s["name"],
            "kind": s["kind"],
            "operator": s["operator"],
            "triad": "antarctica",
            "family": "research-station" if "station" in s["kind"] or s["kind"] == "pole-station" else s["kind"],
        }
        if s.get("note"):
            props["note"] = s["note"]
        feats.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [s["lon"], s["lat"]]},
                "properties": props,
            }
        )

    # Axis ray: McMurdo → South Pole (classic logistics corridor)
    feats.append(
        {
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [[166.6863, -77.8419], [0.0, -90.0]],
            },
            "properties": {
                "id": "mcmurdo-pole-corridor",
                "name": "McMurdo → South Pole corridor",
                "kind": "logistics-spine",
                "triad": "antarctica",
            },
        }
    )

    return {
        "type": "FeatureCollection",
        "name": "antarctica-south-pole",
        "properties": {
            "kind": "antarctica-south-pole",
            "updated": now,
            "principle": "Southern Pole of Earth — full GIS · research stations · ice · coast",
            "station_count": len(STATIONS),
            "osint": [
                "COMNAP station catalog (public)",
                "Natural Earth–style Antarctica coastline (simplified)",
                "USGS / NSF / national Antarctic programs",
            ],
        },
        "features": feats,
    }


def patch_globe_land() -> None:
    path = OUT / "globe-land.json"
    d = json.loads(path.read_text())
    rings: list = d["now_rings"]
    meta: list = d["now_meta"]
    keep_rings = []
    keep_meta = []
    for ring, m in zip(rings, meta):
        if str(m.get("continent", "")).lower() == "antarctica":
            continue
        keep_rings.append(ring)
        keep_meta.append(m)

    coast = coast_for_globe()
    keep_rings.append(coast)
    keep_meta.append({"continent": "Antarctica", "cx": 0.0, "cy": -80.0})

    for shelf in ICE_SHELVES:
        keep_rings.append(shelf["ring"])
        keep_meta.append({"continent": "Antarctica", "cx": 0.0, "cy": -78.0})

    d["now_rings"] = keep_rings
    d["now_meta"] = keep_meta
    d["updated"] = datetime.now(timezone.utc).isoformat()
    d["antarctica_patched"] = True
    path.write_text(json.dumps(d, separators=(",", ":")))
    print(f"patched {path} · antarctica rings replaced · total rings {len(keep_rings)}")


def main() -> None:
    gj = build_geojson()
    out_gj = OUT / "antarctica-south-pole.geojson"
    out_gj.write_text(json.dumps(gj))
    print(f"wrote {out_gj} · {len(gj['features'])} features · {len(STATIONS)} stations")

    plate = {
        "kind": "antarctica-south-pole-plate",
        "updated": datetime.now(timezone.utc).isoformat(),
        "coast_pts": len(densify(ANTARCTICA_COAST, 2.5)),
        "stations": len(STATIONS),
        "ice_shelves": [s["id"] for s in ICE_SHELVES],
        "south_pole": {"lat": -90.0, "lon": 0.0},
        "hud": "SOUTH POLE · McMurdo · Amundsen–Scott · ice shelves",
    }
    (OUT / "antarctica-south-pole-plate.json").write_text(json.dumps(plate, indent=2))
    patch_globe_land()


if __name__ == "__main__":
    main()

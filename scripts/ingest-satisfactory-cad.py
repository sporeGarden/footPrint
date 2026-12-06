#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SATISFACTORY CAD — REDOX ingest onto FootPrint.

Law:
  .sav / planner map → roads (belts·rails) · cars (trucks·tractors) · buildings
  projected ON TOP of FootPrint via game-real-gis-bridge null (home scrubbed).

Ingest targets (sovereign, local-first):
  • https://satisfactorymap.net/  (WASM .sav → object graph)
  • https://github.com/Tunefish92/SatisfactoryMapRenderer
  • https://github.com/Fade97/satisfactory-logistics-map  (live vehicles)
  • GaiaGate eat-satisfactory.py / triad Round23 chimera (counts · metabolism)

Optional live feed: public/data/game/satisfactory-export.json
  { "buildings":[{x,y,z,name,class}], "roads":[{points:[[x,y],…],kind}], "vehicles":[…] }
  coords = Satisfactory cm (or meters if unit=m). Projected to WGS84 CAD overlay.
"""
from __future__ import annotations

import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
GAME = ROOT / "public" / "data" / "game"
REAL.mkdir(parents=True, exist_ok=True)
GAME.mkdir(parents=True, exist_ok=True)
OUT = REAL / "satisfactory-cad.geojson"
META = REAL / "satisfactory-cad-ingest.json"
BRIDGE = REAL / "game-real-gis-bridge.json"
CHIMERA = (
    ROOT.parents[1] / "primals" / "GaiaGate" / "data" / "triad" / "satisfactory-chimera-259.json"
)
EXPORT = GAME / "satisfactory-export.json"

# ~1 m in degrees at mid-latitudes (good enough for local CAD overlay)
M_PER_DEG_LAT = 111_320.0


def m_to_ll(lat0: float, lon0: float, east_m: float, north_m: float) -> list[float]:
    dlat = north_m / M_PER_DEG_LAT
    dlon = east_m / (M_PER_DEG_LAT * max(0.2, math.cos(math.radians(lat0))))
    return [lon0 + dlon, lat0 + dlat]


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {**props, "layer": "satisfactory-cad"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {**props, "layer": "satisfactory-cad"},
    }


def poly(ring: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Polygon", "coordinates": [ring]},
        "properties": {**props, "layer": "satisfactory-cad"},
    }


def load_bridge() -> tuple[float, float, dict]:
    if BRIDGE.exists():
        b = json.loads(BRIDGE.read_text())
        n = b.get("real", {}).get("surface_null", {})
        return float(n.get("lat", 42.6890292)), float(n.get("lon", -84.5431238)), b
    return 42.6890292, -84.5431238, {}


def load_chimera() -> dict:
    if CHIMERA.exists():
        return json.loads(CHIMERA.read_text())
    return {}


def game_xy_to_m(x: float, y: float, unit: str, span_m: float = 55.0) -> tuple[float, float]:
    """Map Satisfactory world X/Y onto a ~span_m CAD pad (not 1:1 Massingue)."""
    to_m = 0.01 if unit in ("cm", "centimeter", "centimetre") else 1.0
    # Typical factory extents ~±1.5 km; compress into local overlay pad.
    east = (x * to_m) / 1500.0 * span_m
    north = (y * to_m) / 1500.0 * span_m
    return east, north


def normalized_to_m(x: float, y: float, span_m: float = 55.0) -> tuple[float, float]:
    """x,y in [-1,1] relative to HUB → pad meters."""
    return x * span_m, y * span_m


def seed_from_chimera(lat0: float, lon0: float, chimera: dict) -> list[dict]:
    """Procedural CAD from Round23 metabolism — belts=roads, waypoints=cars, builds=buildings."""
    factory = chimera.get("factory", {})
    features: list[dict] = []

    # Factory pad (scrubbed envelope — not private house walls)
    pad = [
        m_to_ll(lat0, lon0, -28, -22),
        m_to_ll(lat0, lon0, 32, -22),
        m_to_ll(lat0, lon0, 32, 26),
        m_to_ll(lat0, lon0, -28, 26),
        m_to_ll(lat0, lon0, -28, -22),
    ]
    features.append(
        poly(
            pad,
            {
                "id": "sat-pad-round23",
                "name": f"Round23 factory pad · {factory.get('session', 'Satisfactory')}",
                "kind": "satisfactory-zone",
                "home_scrubbed": True,
                "played_hours": factory.get("played_hours"),
                "buildings": factory.get("buildings"),
                "conveyors": factory.get("conveyors"),
                "note": "CAD overlay ON TOP of FootPrint — not 1:1 Massingue",
            },
        )
    )

    # Arterial roads = conveyor / pipe / rail metaphors
    arteries = [
        ("sat-road-spine", "Belt spine Mk4", "belt", [(-20, -8), (-5, -2), (8, 4), (22, 10)], "#f1c40f"),
        ("sat-road-ring", "Truck ring road", "road", [(-18, 12), (0, 18), (20, 12), (18, -6), (-12, -14), (-18, 12)], "#e67e22"),
        ("sat-rail-main", "Railway main", "rail", [(-24, 0), (-8, 2), (6, 6), (24, 8)], "#9b59b6"),
        ("sat-pipe-fuel", "Pipeline fuel", "pipe", [(-10, -16), (-4, -4), (2, 8), (10, 20)], "#3498db"),
        ("sat-hypertube", "Hypertube run", "hypertube", [(15, -18), (12, -4), (8, 10), (4, 22)], "#1abc9c"),
    ]
    for aid, name, kind, pts, color in arteries:
        coords = [m_to_ll(lat0, lon0, e, n) for e, n in pts]
        features.append(
            line(
                coords,
                {
                    "id": aid,
                    "name": name,
                    "kind": "satisfactory-road",
                    "road_kind": kind,
                    "color": color,
                    "mobile": kind in ("road", "rail"),
                    "home_scrubbed": True,
                    "analog": "conveyor/pipe → organism data pipe",
                },
            )
        )

    # Buildings from top_buildings (sample placed on pad)
    building_slots = [
        (0, 0, "HUB", "hub", "#e74c3c"),
        (-14, 8, "Smelter bank", "smelter", "#e67e22"),
        (-8, 14, "Constructor row", "constructor", "#f39c12"),
        (10, 14, "Assembler bay", "assembler", "#d35400"),
        (18, 4, "Storage Mk1", "storage", "#95a5a6"),
        (12, -10, "Foundry", "foundry", "#c0392b"),
        (-16, -10, "Power poles", "power", "#f1c40f"),
        (0, 20, "Space Elevator", "elevator", "#ecf0f1"),
        (22, -14, "Truck station", "truck-station", "#e67e22"),
        (-22, 4, "Train station", "train-station", "#8e44ad"),
        (6, -16, "AWESOME Sink", "sink", "#2c3e50"),
        (-4, 8, "MAM", "mam", "#16a085"),
    ]
    top = factory.get("top_buildings", {})
    for i, (e, n, name, bkind, color) in enumerate(building_slots):
        lon, lat = m_to_ll(lat0, lon0, e, n)
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": f"sat-build-{i}-{bkind}",
                    "name": name,
                    "kind": "satisfactory-building",
                    "building_kind": bkind,
                    "color": color,
                    "home_scrubbed": True,
                    "chimera_hint": list(top.keys())[i] if i < len(top) else None,
                },
            )
        )

    # Mobile elements — vehicles on ring + waypoints (354 VehicleTargetPoint in Round23)
    vehicles = [
        (16, 14, "Tractor-1", "tractor", 45),
        (8, 18, "Truck-A", "truck", 90),
        (-6, 16, "Truck-B", "truck", 200),
        (20, 0, "Explorer", "explorer", 310),
        (-14, -12, "Factory cart", "cart", 15),
        (4, -8, "Train consist", "train", 75),
    ]
    for i, (e, n, name, vkind, heading) in enumerate(vehicles):
        lon, lat = m_to_ll(lat0, lon0, e, n)
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": f"sat-veh-{i}-{vkind}",
                    "name": name,
                    "kind": "satisfactory-vehicle",
                    "vehicle_kind": vkind,
                    "heading_deg": heading,
                    "mobile": True,
                    "color": "#e74c3c" if vkind == "truck" else "#c0392b",
                    "home_scrubbed": True,
                    "analog": "vehicle waypoints → automated cron paths",
                },
            )
        )

    # Continuum marker — planner ingest target
    lon, lat = m_to_ll(lat0, lon0, 0, -20)
    features.append(
        pt(
            lon,
            lat,
            {
                "id": "sat-ingest-target",
                "name": "Satisfactory planner ingest",
                "kind": "satisfactory-ingest",
                "tools": [
                    "https://satisfactorymap.net/",
                    "https://github.com/Tunefish92/SatisfactoryMapRenderer",
                    "https://github.com/Fade97/satisfactory-logistics-map",
                    "https://satisfactory-calculator.com/en/interactive-map",
                ],
                "export_path": "public/data/game/satisfactory-export.json",
                "law": "OSINT UP · house PRIVATE · factory CAD overlays FootPrint",
                "home_scrubbed": True,
            },
        )
    )
    return features


def features_from_export(lat0: float, lon0: float, data: dict) -> list[dict]:
    unit = str(data.get("unit", "cm"))
    mode = str(data.get("coord_mode", "normalized"))  # normalized | game
    features: list[dict] = []

    span = float(data.get("span_m", 55.0))

    def xy(x: float, y: float) -> tuple[float, float]:
        if mode == "game":
            return game_xy_to_m(x, y, unit, span)
        return normalized_to_m(float(x), float(y), span)

    for i, b in enumerate(data.get("buildings") or []):
        e, n = xy(float(b["x"]), float(b["y"]))
        lon, lat = m_to_ll(lat0, lon0, e, n)
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": b.get("id", f"sat-exp-build-{i}"),
                    "name": b.get("name", b.get("class", "building")),
                    "kind": "satisfactory-building",
                    "building_kind": b.get("kind", "building"),
                    "class": b.get("class"),
                    "home_scrubbed": True,
                    "source": "satisfactory-export",
                },
            )
        )

    for i, r in enumerate(data.get("roads") or data.get("belts") or []):
        pts = r.get("points") or r.get("coords") or []
        if len(pts) < 2:
            continue
        coords = []
        for p in pts:
            e, n = xy(float(p[0]), float(p[1]))
            coords.append(m_to_ll(lat0, lon0, e, n))
        features.append(
            line(
                coords,
                {
                    "id": r.get("id", f"sat-exp-road-{i}"),
                    "name": r.get("name", "belt/road"),
                    "kind": "satisfactory-road",
                    "road_kind": r.get("kind", "belt"),
                    "mobile": r.get("kind") in ("road", "rail"),
                    "home_scrubbed": True,
                    "source": "satisfactory-export",
                },
            )
        )

    for i, v in enumerate(data.get("vehicles") or []):
        e, n = xy(float(v["x"]), float(v["y"]))
        lon, lat = m_to_ll(lat0, lon0, e, n)
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": v.get("id", f"sat-exp-veh-{i}"),
                    "name": v.get("name", "vehicle"),
                    "kind": "satisfactory-vehicle",
                    "vehicle_kind": v.get("kind", "vehicle"),
                    "heading_deg": v.get("heading"),
                    "mobile": True,
                    "home_scrubbed": True,
                    "source": "satisfactory-export",
                },
            )
        )
    return features


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    lat0, lon0, bridge = load_bridge()
    chimera = load_chimera()

    if EXPORT.exists():
        export = json.loads(EXPORT.read_text())
        features = features_from_export(lat0, lon0, export)
        mode = "export"
        print(f"[satisfactory-cad] export {EXPORT.name} → {len(features)} features")
    else:
        features = seed_from_chimera(lat0, lon0, chimera)
        mode = "chimera-seed"
        print(f"[satisfactory-cad] Round23 chimera seed → {len(features)} features")

    fc = {
        "type": "FeatureCollection",
        "name": "satisfactory-cad",
        "meta": {
            "ts": now,
            "principle": "REDOX INGEST — Satisfactory planner CAD ON TOP of FootPrint",
            "home_scrubbed": True,
            "mode": mode,
            "origin": {"lat": lat0, "lon": lon0, "label": "surface_null · scrubbed"},
            "bridge": "game-real-gis-bridge.json",
            "session": chimera.get("factory", {}).get("session", "Round23"),
            "feature_count": len(features),
            "tools": [
                "https://satisfactorymap.net/",
                "https://github.com/Tunefish92/SatisfactoryMapRenderer",
                "https://github.com/Fade97/satisfactory-logistics-map",
            ],
            "export_drop": "public/data/game/satisfactory-export.json",
            "gaia_eat": "primals/GaiaGate/eat-satisfactory.py",
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":")))
    meta = {
        "ts": now,
        "identity": "gaia@home",
        "wave": "satisfactory-cad-redox",
        "mode": mode,
        "out": str(OUT.relative_to(ROOT)),
        "features": len(features),
        "kinds": sorted(
            {str((f.get("properties") or {}).get("kind")) for f in features}
        ),
        "bridge_id": bridge.get("id"),
        "chimera_session": chimera.get("factory", {}).get("session"),
        "chimera_conveyors": chimera.get("factory", {}).get("conveyors"),
        "chimera_buildings": chimera.get("factory", {}).get("buildings"),
        "law": "belts→roads · vehicles→cars · builds→buildings · ON TOP of FootPrint",
        "next": "Drop satisfactory-export.json from Save Map / logistics-map for live geometry",
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(f"[satisfactory-cad] wrote {OUT} ({len(features)} feats)")
    print(f"[satisfactory-cad] meta {META}")


if __name__ == "__main__":
    main()

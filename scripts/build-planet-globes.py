#!/usr/bin/env python3
"""Expand planet-surfaces for Sol · Luna · 9 planets · Ganymede · Callisto.

Law: Earth keeps true land globe. Every other body gets a walkable local plate
+ surface stamps so FootPrint can paint a body globe and dive to footprints.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

REALITY = Path(r"N:\Gaia\data\reality")
FP = Path(r"N:\Gaia\gardens\proto\footPrint\public\data\reality")
EG = Path(r"N:\Gaia\ingested\eastgate-footprint\protists-work\public\data\reality")
SRC = REALITY / "planet-surfaces.geojson"
TS = datetime.now(timezone.utc).isoformat()


def feat(geom: dict, props: dict) -> dict:
    return {"type": "Feature", "geometry": geom, "properties": props}


def point(lon: float, lat: float, **props) -> dict:
    return feat({"type": "Point", "coordinates": [lon, lat]}, props)


def triad(a, b, c, **props) -> dict:
    return feat(
        {"type": "Polygon", "coordinates": [[list(a), list(b), list(c), list(a)]]},
        props,
    )


# Extra surface stamps for bodies that were thin / missing
NEW = [
    # Earth true-local anchors (for body=earth focus / hub)
    point(-84.48, 42.73, id="earth-hub-gaia", name="Gaia@home · Earth hub", body="earth", kind="hub", crs="geodetic", color="#4a9fd4", min_zoom=0),
    point(-168.1, 65.61, id="earth-bering-wales", name="Wales · Bering ice bridge", body="earth", kind="gate", crs="geodetic", color="#7ec8e3", min_zoom=1),
    point(170.0, 66.0, id="earth-bering-chukotka", name="Chukotka · Asia gate", body="earth", kind="gate", crs="geodetic", color="#7ec8e3", min_zoom=1),
    # Venus
    point(-160.0, 65.0, id="venus-maxwell", name="Maxwell Montes", body="venus", kind="mountain", crs="planetocentric", color="#e8c87a", min_zoom=0),
    point(0.0, 0.0, id="venus-aphrodite", name="Aphrodite Terra", body="venus", kind="terra", crs="planetocentric", color="#e8c87a", min_zoom=1),
    point(163.0, -30.0, id="venus-atla", name="Atla Regio", body="venus", kind="regio", crs="planetocentric", color="#d4a860", min_zoom=1),
    triad((-160, 65), (0, 0), (163, -30), id="venus-tri-walk", name="Venus triad", body="venus", kind="triad", color="#e8c87a55", min_zoom=0),
    # Jupiter (atmospheric teaching grid — no solid surface)
    point(-43.0, 22.0, id="jupiter-grs", name="Great Red Spot", body="jupiter", kind="storm", crs="jovigraphic", color="#c45a3a", min_zoom=0),
    point(0.0, 0.0, id="jupiter-eq", name="Jupiter equator", body="jupiter", kind="equator", crs="jovigraphic", color="#c4a35a", min_zoom=1),
    point(180.0, -40.0, id="jupiter-south", name="South Temperate", body="jupiter", kind="belt", crs="jovigraphic", color="#a87840", min_zoom=1),
    triad((-43, 22), (0, 0), (180, -40), id="jupiter-tri-walk", name="Jupiter triad", body="jupiter", kind="triad", color="#c4a35a44", min_zoom=0),
    # Saturn
    point(0.0, 0.0, id="saturn-eq", name="Saturn equator · ring plane", body="saturn", kind="equator", crs="saturnographic", color="#e0d090", min_zoom=0),
    point(40.0, -35.0, id="saturn-hex", name="North hexagon (projected)", body="saturn", kind="storm", crs="saturnographic", color="#f0d8a0", min_zoom=1),
    point(-90.0, 20.0, id="saturn-storm", name="Great White Spot seat", body="saturn", kind="storm", crs="saturnographic", color="#d4c080", min_zoom=1),
    triad((0, 0), (40, -35), (-90, 20), id="saturn-tri-walk", name="Saturn triad", body="saturn", kind="triad", color="#e0d09044", min_zoom=0),
    # Uranus
    point(0.0, 90.0, id="uranus-north", name="Uranus north pole", body="uranus", kind="pole", crs="uranographic", color="#7ec8e3", min_zoom=0),
    point(0.0, 0.0, id="uranus-eq", name="Uranus equator", body="uranus", kind="equator", crs="uranographic", color="#6ab0d0", min_zoom=1),
    point(180.0, -45.0, id="uranus-dark", name="Dark spot seat", body="uranus", kind="storm", crs="uranographic", color="#5a98b8", min_zoom=1),
    triad((0, 90), (0, 0), (180, -45), id="uranus-tri-walk", name="Uranus triad", body="uranus", kind="triad", color="#7ec8e344", min_zoom=0),
    # Pluto
    point(180.0, 0.0, id="pluto-sputnik", name="Sputnik Planitia", body="pluto", kind="basin", crs="plutocentric", color="#c8b8a8", min_zoom=0),
    point(0.0, -30.0, id="pluto-tombaugh", name="Tombaugh Regio edge", body="pluto", kind="regio", crs="plutocentric", color="#b0a090", min_zoom=1),
    point(-90.0, 45.0, id="pluto-lowell", name="Lowell Regio", body="pluto", kind="regio", crs="plutocentric", color="#a89888", min_zoom=1),
    triad((180, 0), (0, -30), (-90, 45), id="pluto-tri-walk", name="Pluto triad", body="pluto", kind="triad", color="#c8b8a844", min_zoom=0),
    # Ganymede · Kenshi seat
    point(180.0, 30.0, id="ganymede-kenshi-heart", name="Ganymede · Kenshi.Reborn heart", body="ganymede", kind="kenshi", crs="ganymedean", color="#f2c85a", min_zoom=0, note="HOME moon · tidally locked"),
    point(172.0, 29.0, id="ganymede-dark-limb", name="Jupiter dark limb (tidal lock)", body="ganymede", kind="tidal-lock", crs="ganymedean", color="#ff6b4a", min_zoom=1),
    point(185.0, 28.0, id="ganymede-galileo", name="Galileo Regio approach", body="ganymede", kind="regio", crs="ganymedean", color="#b8a090", min_zoom=1),
    triad((180, 30), (172, 29), (185, 28), id="ganymede-tri-walk", name="Ganymede triad", body="ganymede", kind="triad", color="#f2c85a44", min_zoom=0),
    # Callisto
    point(185.0, 27.5, id="callisto-seat", name="Callisto · sibling seat", body="callisto", kind="seat", crs="callistoan", color="#9a8b7a", min_zoom=0, note="can see Kenshi from here"),
    point(180.0, 30.0, id="callisto-to-ganymede", name="Callisto → Ganymede / Kenshi", body="callisto", kind="link", crs="callistoan", color="#f2c85a", min_zoom=1),
    point(190.0, 20.0, id="callisto-valhalla", name="Valhalla crater", body="callisto", kind="crater", crs="callistoan", color="#7a7068", min_zoom=1),
    triad((185, 27.5), (180, 30), (190, 20), id="callisto-tri-walk", name="Callisto triad", body="callisto", kind="triad", color="#9a8b7a44", min_zoom=0),
]


def main() -> int:
    existing = {"features": []}
    if SRC.exists():
        existing = json.loads(SRC.read_text(encoding="utf-8"))
    feats = list(existing.get("features") or [])
    have = {str((f.get("properties") or {}).get("id") or "") for f in feats}
    added = 0
    for f in NEW:
        fid = str((f.get("properties") or {}).get("id") or "")
        if fid and fid in have:
            continue
        feats.append(f)
        have.add(fid)
        added += 1

    bodies = sorted({str((f.get("properties") or {}).get("body") or "") for f in feats if (f.get("properties") or {}).get("body")})
    fc = {
        "type": "FeatureCollection",
        "name": "planet-surfaces",
        "properties": {
            "kind": "planet-surfaces",
            "principle": "Sol · Luna · 9 planets · Ganymede/Callisto · body globes + walk plates",
            "skellig": "WE ARE NOW THE SUN DANCER OF SKELLIGE",
            "ts": TS,
            "bodies": bodies,
            "added": added,
            "feature_count": len(feats),
            "law": [
                "Earth globe = true land/hydro/biomes",
                "Other bodies = stylized globe + surface footprints until true-local packs fill",
                "Kenshi only via Ganymede/Callisto",
            ],
        },
        "features": feats,
    }
    text = json.dumps(fc)
    SRC.write_text(text, encoding="utf-8")
    for dest in (FP, EG):
        dest.mkdir(parents=True, exist_ok=True)
        (dest / "planet-surfaces.geojson").write_text(text, encoding="utf-8")
    print(json.dumps(fc["properties"], indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Deep-time Earth continuum — impacts · comets · asteroids · extinctions ·
ice ages · dinosaurs · Pangaea · plate tectonics.

Featured: Chicxulub (Gulf of Mexico / Yucatán) — K–Pg extinction bolide.

Law: ancient OSINT · WHEN slider already morphs land toward Pangaea ·
this plate pins the events that smashed, froze, and rearranged the world.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "deep-time-earth.geojson"
META = REAL / "deep-time-earth-ingest.json"


def circle_poly(lon: float, lat: float, radius_km: float, n: int = 32) -> list[list[float]]:
    """Approx geodesic circle as lon/lat ring (sphere)."""
    R = 6371.0088
    ring = []
    for i in range(n + 1):
        br = 2 * math.pi * i / n
        d = radius_km / R
        p1 = math.radians(lat)
        l1 = math.radians(lon)
        p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(br))
        l2 = l1 + math.atan2(
            math.sin(br) * math.sin(d) * math.cos(p1),
            math.cos(d) - math.sin(p1) * math.sin(p2),
        )
        ring.append([round(math.degrees(l2), 5), round(math.degrees(p2), 5)])
    return ring


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(lon, 5), round(lat, 5)]},
        "properties": {**props, "layer": "deep-time-earth"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {**props, "layer": "deep-time-earth"},
    }


def poly(rings: list[list[list[float]]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Polygon", "coordinates": rings},
        "properties": {**props, "layer": "deep-time-earth"},
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ═══════════════════════════════════════════════════════════
    # IMPACTS · COMETS · ASTEROIDS  (Chicxulub = Gulf of Mexico)
    # ═══════════════════════════════════════════════════════════
    CHICXULUB = (-89.516, 21.4)  # lon, lat — Yucatán / Gulf of Mexico

    features.append(pt(CHICXULUB[0], CHICXULUB[1], {
        "id": "impact:chicxulub",
        "kind": "impact-crater",
        "name": "Chicxulub",
        "label": "GULF OF MEXICO · K–Pg bolide",
        "featured": True,
        "where": "Yucatán Peninsula / Gulf of Mexico",
        "age_ma": 66.0,
        "diameter_km": 150,
        "impactor": "asteroid (~10–15 km)",
        "event": "Cretaceous–Paleogene extinction",
        "killed": "non-avian dinosaurs + ~75% species",
        "tri_mode": "extinction-anchor",
        "family": "impacts",
        "law": "THE Gulf impact · end of the dinosaur epoch",
    }))
    # Crater body (~180 km structure; visible rim ~150 km)
    features.append(poly([circle_poly(CHICXULUB[0], CHICXULUB[1], 90)], {
        "id": "impact:chicxulub:crater",
        "kind": "impact-crater-poly",
        "name": "Chicxulub crater",
        "featured": True,
        "age_ma": 66.0,
        "family": "impacts",
        "tri_mode": "crater-form",
    }))
    # Ejecta / global stress rays (conceptual)
    for brg, label in [(0, "N"), (45, "NE"), (90, "E Gulf"), (135, "SE"), (180, "S"), (225, "SW"), (270, "W Pacific path"), (315, "NW")]:
        ring = circle_poly(CHICXULUB[0], CHICXULUB[1], 2500, n=8)
        # pick point near bearing via destination
        d = 2500 / 6371.0088
        br = math.radians(brg)
        p1 = math.radians(CHICXULUB[1])
        l1 = math.radians(CHICXULUB[0])
        p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(br))
        l2 = l1 + math.atan2(math.sin(br) * math.sin(d) * math.cos(p1), math.cos(d) - math.sin(p1) * math.sin(p2))
        features.append(line(
            [[CHICXULUB[0], CHICXULUB[1]], [round(math.degrees(l2), 5), round(math.degrees(p2), 5)]],
            {
                "id": f"impact:chicxulub:ray:{label.lower().replace(' ', '-')}",
                "kind": "impact-ray",
                "name": f"Chicxulub ejecta · {label}",
                "featured": True,
                "age_ma": 66.0,
                "family": "impacts",
                "tri_mode": "global-fallout",
            },
        ))

    IMPACTS = [
        # name, lon, lat, age_ma, diam_km, note
        ("Vredefort", 27.0, -27.0, 2023, 300, "Largest verified crater · South Africa"),
        ("Sudbury", -81.18, 46.6, 1850, 250, "Canada · nickel basin"),
        ("Acraman", 135.45, -32.02, 580, 90, "Australia · Ediacaran"),
        ("Manicouagan", -68.7, 51.4, 214, 100, "Québec · annular lake"),
        ("Popigai", 111.0, 71.65, 35.7, 100, "Siberia · diamonds"),
        ("Chesapeake Bay", -76.0, 37.3, 35.5, 85, "USA · buried"),
        ("Chicxulub twin note", -89.5, 21.4, 66, 150, "already featured"),  # skip dup
        ("Morokweng", 23.53, -26.47, 145, 70, "South Africa · Jurassic"),
        ("Tookoonooka", 142.83, -27.07, 128, 55, "Australia"),
        ("Kara", 64.3, 69.1, 70.3, 65, "Russia"),
        ("Gosses Bluff", 132.31, -23.82, 142.5, 22, "Australia · tourist"),
        ("Ries", 10.55, 48.88, 14.8, 24, "Germany · moldavites"),
        ("Barringer (Meteor Crater)", -111.02, 35.03, 0.049, 1.2, "Arizona · Holocene"),
        ("Tunguska airburst", 101.95, 60.89, 0.000118, 0, "1908 · Siberia · no crater"),
        ("Chelyabinsk", 61.1, 55.1, 0.000013, 0, "2013 · airburst"),
    ]
    for name, lon, lat, age, diam, note in IMPACTS:
        if "twin note" in name:
            continue
        features.append(pt(lon, lat, {
            "id": f"impact:{name.lower().replace(' ', '-').replace('(', '').replace(')', '')[:40]}",
            "kind": "impact-crater" if diam else "impact-airburst",
            "name": name,
            "age_ma": age,
            "diameter_km": diam or None,
            "note": note,
            "family": "impacts",
            "tri_mode": "impact-poi",
        }))
        if diam and diam >= 20:
            features.append(poly([circle_poly(lon, lat, max(diam / 2, 5))], {
                "id": f"impact-poly:{name.lower().replace(' ', '-')[:32]}",
                "kind": "impact-crater-poly",
                "name": f"{name} crater",
                "age_ma": age,
                "family": "impacts",
            }))

    # Near-Earth asteroids / dwarf / famous (sky + Earth-crossers as pins with note)
    ASTEROIDS = [
        ("Ceres", 0, 0, "dwarf planet · asteroid belt", "belt"),
        ("Vesta", 15, 10, "2nd-mass asteroid · Dawn", "belt"),
        ("Pallas", -20, 5, "3rd asteroid discovered", "belt"),
        ("Hygiea", 40, -5, "4th largest · C-type", "belt"),
        ("Eros", -50, 20, "NEAR Shoemaker landed", "NEA"),
        ("Itokawa", 60, 15, "Hayabusa sample", "NEA"),
        ("Ryugu", 80, -10, "Hayabusa2 sample", "NEA"),
        ("Bennu", -100, 25, "OSIRIS-REx sample", "NEA"),
        ("Apophis", -70, -15, "2029 Earth flyby watch", "NEA"),
        ("Didymos/Dimorphos", 120, 5, "DART kinetic impact test", "NEA"),
        # Place belt objects conceptually along ecliptic sky-ish; also Earth-relevant NEAs on map as awareness pins
    ]
    # Map NEAs to Earth-awareness pins near related facilities / discovery culture hubs
    NEA_EARTH = [
        ("Apophis watch", -110.8, 32.2, "Tucson · planetary defense"),
        ("Bennu return", -80.7, 28.6, "OSIRIS-REx · Florida"),
        ("DART Dimorphos", -76.8, 38.9, "APL · kinetic impact"),
        ("Chelyabinsk meteor", 61.1, 55.1, "2013 airburst"),
    ]
    for name, lon, lat, note in NEA_EARTH:
        features.append(pt(lon, lat, {
            "id": f"asteroid-earth:{name.lower().replace(' ', '-')}",
            "kind": "asteroid-watch",
            "name": name,
            "note": note,
            "family": "asteroids",
            "tri_mode": "nea-anchor",
        }))

    COMETS = [
        ("1P/Halley", -0.5, 51.5, "Halley · Greenwich lore · 76 yr"),
        ("2P/Encke", 10, 50, "shortest period ~3.3 yr"),
        ("67P/Churyumov–Gerasimenko", 8.5, 47.5, "Rosetta · Philae"),
        ("Hale–Bopp (1997)", -100, 40, "Great comet of 1997"),
        ("McNaught (2007)", 138, -35, "Southern great comet"),
        ("NEOWISE (2020)", -105, 40, "Pandemic-sky comet"),
        ("Shoemaker–Levy 9", -111, 35, "Hit Jupiter 1994 · fragments"),
        ("Oort Cloud (conceptual)", 0, 89.5, "FAR icy reservoir · beyond planets"),
    ]
    for name, lon, lat, note in COMETS:
        features.append(pt(lon, lat, {
            "id": f"comet:{name.lower().replace(' ', '-').replace('/', '-')[:40]}",
            "kind": "comet",
            "name": name,
            "note": note,
            "family": "comets",
            "tri_mode": "comet-poi",
        }))

    # ═══════════════════════════════════════════════════════════
    # EXTINCTION EVENTS
    # ═══════════════════════════════════════════════════════════
    EXTINCTIONS = [
        ("Ordovician–Silurian", 445, 16.5, 48.0, "~85% marine · glaciation pulse", "Big Five"),
        ("Late Devonian", 372, 22.0, 50.0, "Reef collapse · Kellwasser", "Big Five"),
        ("Permian–Triassic (Great Dying)", 252, 60.0, 30.0, "~96% marine · Siberian Traps", "Big Five"),
        ("Triassic–Jurassic", 201, 10.0, 25.0, "CAMP volcanism · dinos rise after", "Big Five"),
        ("Cretaceous–Paleogene (K–Pg)", 66, -89.5, 21.4, "Chicxulub · end non-avian dinos", "Big Five"),
        ("End-Ediacaran", 541, 0.0, 0.0, "Soft-bodied biota vanish · Cambrian opens", "early"),
        ("Capitanian", 260, 90.0, 65.0, "Mid-Permian crisis", "pulse"),
        ("Toarcian", 183, 5.0, 45.0, "Early Jurassic · anoxia", "pulse"),
        ("Cenomanian–Turonian", 94, -20.0, 0.0, "OAE2 · ocean anoxic", "pulse"),
        ("Eocene–Oligocene", 33.9, -40.0, -70.0, "Cooling · icehouse begins", "Cenozoic"),
        ("Pleistocene megafauna", 0.012, -100.0, 40.0, "Megafauna extinctions · human+climate", "Quaternary"),
        ("Holocene / Anthropocene pulse", 0.0001, -75.0, 40.0, "Ongoing · sixth?", "now"),
    ]
    for name, age, lon, lat, note, group in EXTINCTIONS:
        features.append(pt(lon, lat, {
            "id": f"extinction:{name.lower().replace(' ', '-').replace('–', '-')[:48]}",
            "kind": "extinction-event",
            "name": name,
            "age_ma": age,
            "note": note,
            "group": group,
            "family": "extinctions",
            "tri_mode": "extinction-poi",
            "linked_impact": "Chicxulub" if "K–Pg" in name or "K-Pg" in name else None,
        }))

    # Big Five chain (time spine as lon=-170 strip by age)
    big5 = [e for e in EXTINCTIONS if e[5] == "Big Five"]
    for i in range(len(big5) - 1):
        a, b = big5[i], big5[i + 1]
        features.append(line(
            [[a[2], a[3]], [b[2], b[3]]],
            {
                "id": f"extinction-spine:{i}",
                "kind": "extinction-spine",
                "name": f"{a[0]} → {b[0]}",
                "family": "extinctions",
                "tri_mode": "big-five-path",
            },
        ))
    # Explicit Chicxulub ↔ K–Pg link
    features.append(line(
        [[CHICXULUB[0], CHICXULUB[1]], [CHICXULUB[0], CHICXULUB[1]]],  # same — will replace
        {"id": "tmp"},
    ))
    features.pop()
    features.append(line(
        [[-89.5, 21.4], [-89.5, 21.4]],
        {"id": "tmp2"},
    ))
    features.pop()
    # K-Pg marker already AT chicxulub; add ray from Siberian Traps to P-T
    features.append(line(
        [[95.0, 65.0], [60.0, 30.0]],
        {
            "id": "extinction:siberian-traps-pt",
            "kind": "extinction-volcanism",
            "name": "Siberian Traps → Great Dying",
            "age_ma": 252,
            "family": "extinctions",
            "tri_mode": "trap-path",
        },
    ))
    features.append(pt(95.0, 65.0, {
        "id": "volcanism:siberian-traps",
        "kind": "large-igneous-province",
        "name": "Siberian Traps",
        "age_ma": 252,
        "family": "extinctions",
        "note": "P–T volcanism",
    }))
    features.append(pt(-45.0, 15.0, {
        "id": "volcanism:camp",
        "kind": "large-igneous-province",
        "name": "Central Atlantic Magmatic Province",
        "age_ma": 201,
        "family": "extinctions",
        "note": "T–J extinction",
    }))
    features.append(pt(77.0, 20.0, {
        "id": "volcanism:deccan",
        "kind": "large-igneous-province",
        "name": "Deccan Traps",
        "age_ma": 66,
        "family": "extinctions",
        "note": "K–Pg companion volcanism · India",
    }))

    # ═══════════════════════════════════════════════════════════
    # ICE AGES
    # ═══════════════════════════════════════════════════════════
    ICE_AGES = [
        ("Huronian glaciation", 2400, -85.0, 48.0, "Paleoproterozoic · Great Oxidation"),
        ("Snowball Earth · Sturtian", 717, 20.0, -20.0, "Cryogenian · near-global ice"),
        ("Snowball Earth · Marinoan", 650, -40.0, -70.0, "Cryogenian · Marinoan"),
        ("Andean–Saharan", 450, 10.0, 20.0, "Late Ordovician ice"),
        ("Karoo Ice Age", 360, 25.0, -30.0, "Late Paleozoic · Gondwana"),
        ("Cenozoic icehouse begins", 34, 0.0, -75.0, "Antarctic ice sheet grows"),
        ("Northern Hemisphere glaciation", 2.6, -80.0, 70.0, "Quaternary ice ages start"),
        ("Last Glacial Maximum", 0.021, -90.0, 50.0, "LGM ~21 ka · ice sheets max"),
        ("Younger Dryas", 0.012, -70.0, 55.0, "Abrupt cold snap"),
        ("Little Ice Age", 0.0005, 10.0, 50.0, "~1300–1850 CE"),
    ]
    for name, age, lon, lat, note in ICE_AGES:
        features.append(pt(lon, lat, {
            "id": f"ice:{name.lower().replace(' ', '-').replace('·', '')[:40]}",
            "kind": "ice-age",
            "name": name,
            "age_ma": age,
            "note": note,
            "family": "ice-ages",
            "tri_mode": "ice-poi",
        }))
    # LGM ice-sheet sketch polys (very coarse)
    features.append(poly([[
        [-120, 70], [-60, 75], [-40, 65], [-55, 50], [-90, 45], [-120, 50], [-120, 70]
    ]], {
        "id": "ice:lgm-laurentide",
        "kind": "ice-sheet-poly",
        "name": "Laurentide Ice Sheet (LGM sketch)",
        "age_ma": 0.021,
        "family": "ice-ages",
    }))
    features.append(poly([[
        [-10, 72], [40, 72], [50, 60], [20, 52], [-5, 55], [-10, 72]
    ]], {
        "id": "ice:lgm-fennoscandian",
        "kind": "ice-sheet-poly",
        "name": "Fennoscandian Ice Sheet (LGM sketch)",
        "age_ma": 0.021,
        "family": "ice-ages",
    }))
    features.append(poly([[
        [-180, -70], [-60, -70], [-60, -90], [-180, -90], [-180, -70]
    ]], {
        "id": "ice:antarctica-sheet",
        "kind": "ice-sheet-poly",
        "name": "Antarctic ice (Cenozoic)",
        "age_ma": 34,
        "family": "ice-ages",
    }))

    # ═══════════════════════════════════════════════════════════
    # DINOSAUR EPOCH (Mesozoic)
    # ═══════════════════════════════════════════════════════════
    features.append(pt(0, 0, {
        "id": "epoch:mesozoic",
        "kind": "deep-time-epoch",
        "name": "Dinosaur epoch · Mesozoic",
        "label": "Triassic → Jurassic → Cretaceous",
        "age_ma_start": 252,
        "age_ma_end": 66,
        "family": "dinosaurs",
        "ended_by": "Chicxulub + Deccan",
    }))
    DINO_SITES = [
        ("Hell Creek Formation", -105.0, 47.5, 66, "K–Pg boundary · T. rex country"),
        ("Morrison Formation", -108.0, 39.0, 150, "Jurassic giants · Colorado Plateau"),
        ("Tendaguru", 39.6, -9.9, 150, "Tanzania · Jurassic"),
        ("Liaoning feathers", 121.0, 41.5, 125, "China · feathered dinosaurs"),
        ("Patagonia giants", -69.0, -39.0, 95, "Argentinosaurus country"),
        ("Gobi Flaming Cliffs", 103.8, 44.1, 80, "Mongolia · nests · Protoceratops"),
        ("Isle of Wight", -1.3, 50.7, 125, "UK Wealden"),
        ("Dinosaur Provincial Park", -111.5, 50.7, 75, "Alberta · Late Cretaceous"),
        ("Thagomizer Wyoming", -106.0, 42.0, 150, "Stegosaurus beds"),
        ("Solnhofen", 11.0, 48.9, 150, "Archaeopteryx · lagoon"),
        ("Ischigualasto", -67.9, -30.1, 230, "Early dinos · Triassic Argentina"),
        ("Ghost Ranch", -106.5, 36.3, 210, "Coelophysis · Triassic"),
        ("Yixian Formation", 120.8, 41.6, 125, "Jehol Biota"),
        ("Nemegt", 101.0, 43.5, 70, "Tarbosaurus"),
        ("Sahara Spinosaurus", 5.0, 30.0, 95, "North Africa Cretaceous"),
    ]
    for name, lon, lat, age, note in DINO_SITES:
        features.append(pt(lon, lat, {
            "id": f"dino:{name.lower().replace(' ', '-')[:36]}",
            "kind": "dinosaur-site",
            "name": name,
            "age_ma": age,
            "note": note,
            "family": "dinosaurs",
            "tri_mode": "mesozoic-poi",
        }))
    # Mesozoic time path through sites (sample)
    meso_path = [
        (-67.9, -30.1), (-106.5, 36.3), (-108.0, 39.0), (11.0, 48.9),
        (121.0, 41.5), (-105.0, 47.5), (-89.5, 21.4),
    ]
    features.append(line([[a, b] for a, b in meso_path], {
        "id": "dino:epoch-path",
        "kind": "dinosaur-epoch-path",
        "name": "Mesozoic trail → Chicxulub end",
        "family": "dinosaurs",
        "tri_mode": "epoch-path",
        "law": "Triassic rise → Jurassic giants → Cretaceous end at Gulf impact",
    }))

    # ═══════════════════════════════════════════════════════════
    # PANGAEA · ancient supercontinent
    # ═══════════════════════════════════════════════════════════
    # Approximate Pangaea outline ~250 Ma (very coarse schematic polygon)
    PANGAEA_RING = [
        [-30, 40], [20, 50], [60, 40], [80, 10], [60, -30], [20, -50],
        [-20, -40], [-50, -20], [-60, 10], [-40, 35], [-30, 40],
    ]
    features.append(poly([PANGAEA_RING], {
        "id": "pangaea:outline-250ma",
        "kind": "supercontinent-poly",
        "name": "Pangaea (~250 Ma sketch)",
        "age_ma": 250,
        "family": "pangaea",
        "tri_mode": "supercontinent-form",
        "law": "WHEN slider morphs modern land toward Pangaea blocks",
    }))
    features.append(pt(0, 0, {
        "id": "pangaea:center",
        "kind": "supercontinent",
        "name": "Pangaea",
        "age_ma": 335,  # assembly peak ~335–175 Ma
        "age_ma_breakup": 175,
        "label": "ALL LAND ONE · then break",
        "family": "pangaea",
        "children": ["Gondwana", "Laurasia"],
    }))
    features.append(pt(20, -20, {
        "id": "pangaea:gondwana",
        "kind": "supercontinent",
        "name": "Gondwana",
        "age_ma": 550,
        "note": "S continents · Africa·S America·India·Australia·Antarctica",
        "family": "pangaea",
    }))
    features.append(pt(-10, 40, {
        "id": "pangaea:laurasia",
        "kind": "supercontinent",
        "name": "Laurasia",
        "age_ma": 250,
        "note": "N continents · N America·Europe·Asia",
        "family": "pangaea",
    }))
    features.append(pt(40, 20, {
        "id": "pangaea:tethys",
        "kind": "paleo-ocean",
        "name": "Tethys Ocean",
        "age_ma": 250,
        "family": "pangaea",
        "note": "Between Laurasia and Gondwana",
    }))
    features.append(pt(-40, 0, {
        "id": "pangaea:panthalassa",
        "kind": "paleo-ocean",
        "name": "Panthalassa",
        "age_ma": 250,
        "family": "pangaea",
        "note": "World ocean around Pangaea",
    }))
    # Breakup rays
    for name, lon, lat in [
        ("South Atlantic opens", -20, -20),
        ("North Atlantic opens", -30, 45),
        ("India races north", 70, 10),
        ("Australia splits Antarctica", 130, -40),
    ]:
        features.append(line([[0, 0], [lon, lat]], {
            "id": f"pangaea:break:{name.lower().replace(' ', '-')}",
            "kind": "pangaea-breakup-ray",
            "name": name,
            "age_ma": 120,
            "family": "pangaea",
            "tri_mode": "breakup",
        }))

    # ═══════════════════════════════════════════════════════════
    # PLATE TECTONICS — major plates (approx polygons) + boundaries
    # ═══════════════════════════════════════════════════════════
    PLATES = [
        ("Pacific", [[-180, 50], [-120, 50], [-80, 0], [-120, -40], [-180, -40], [-180, 50]], "oceanic"),
        ("North America", [[-170, 70], [-50, 70], [-50, 15], [-100, 15], [-130, 50], [-170, 70]], "continental"),
        ("South America", [[-80, 10], [-35, 5], [-35, -55], [-70, -55], [-80, 10]], "continental"),
        ("Eurasia", [[-10, 70], [180, 70], [140, 30], [60, 20], [10, 35], [-10, 70]], "continental"),
        ("Africa", [[-20, 35], [50, 35], [50, -35], [10, -35], [-20, 5], [-20, 35]], "continental"),
        ("Indo-Australian", [[60, 25], [150, 10], [150, -40], [110, -40], [60, -10], [60, 25]], "mixed"),
        ("Antarctic", [[-180, -60], [180, -60], [180, -90], [-180, -90], [-180, -60]], "continental"),
        ("Nazca", [[-110, 0], [-70, 0], [-70, -40], [-110, -40], [-110, 0]], "oceanic"),
        ("Cocos", [[-110, 15], [-80, 15], [-80, 5], [-110, 5], [-110, 15]], "oceanic"),
        ("Philippine Sea", [[120, 30], [150, 30], [150, 5], [120, 5], [120, 30]], "oceanic"),
        ("Caribbean", [[-90, 20], [-60, 18], [-60, 10], [-85, 8], [-90, 20]], "oceanic"),
        ("Arabia", [[35, 35], [60, 30], [60, 12], [35, 12], [35, 35]], "continental"),
        ("Juan de Fuca", [[-130, 50], [-124, 50], [-124, 40], [-130, 40], [-130, 50]], "oceanic"),
        ("Scotia", [[-70, -50], [-25, -50], [-25, -60], [-70, -60], [-70, -50]], "oceanic"),
    ]
    for name, ring, ptype in PLATES:
        features.append(poly([ring], {
            "id": f"plate:{name.lower().replace(' ', '-')}",
            "kind": "tectonic-plate",
            "name": f"{name} Plate",
            "plate_type": ptype,
            "family": "tectonics",
            "tri_mode": "plate-body",
        }))
        # centroid pin
        cx = sum(p[0] for p in ring[:-1]) / (len(ring) - 1)
        cy = sum(p[1] for p in ring[:-1]) / (len(ring) - 1)
        features.append(pt(cx, cy, {
            "id": f"plate-center:{name.lower().replace(' ', '-')}",
            "kind": "tectonic-plate-center",
            "name": name,
            "plate_type": ptype,
            "family": "tectonics",
        }))

    BOUNDARIES = [
        ("Mid-Atlantic Ridge", [[-30, 70], [-30, 40], [-25, 0], [-15, -40], [-10, -55]], "divergent"),
        ("East Pacific Rise", [[-110, 20], [-110, 0], [-110, -30], [-120, -50]], "divergent"),
        ("East African Rift", [[35, 15], [36, 0], [35, -15]], "divergent"),
        ("Peru–Chile Trench", [[-75, 0], [-72, -20], [-75, -40]], "convergent"),
        ("Japan–Mariana Trench", [[145, 40], [145, 20], [145, 10]], "convergent"),
        ("Cascadia", [[-125, 48], [-124, 42], [-124, 40]], "convergent"),
        ("Himalaya collision", [[70, 30], [85, 28], [95, 28]], "convergent"),
        ("San Andreas", [[-123, 39], [-120, 35], [-116, 33]], "transform"),
        ("Alpine Fault NZ", [[168, -42], [170, -44], [172, -45]], "transform"),
    ]
    for name, coords, btype in BOUNDARIES:
        features.append(line(coords, {
            "id": f"boundary:{name.lower().replace(' ', '-').replace('–', '-')}",
            "kind": "plate-boundary",
            "name": name,
            "boundary_type": btype,
            "family": "tectonics",
            "tri_mode": "boundary",
        }))

    HOTSPOTS = [
        ("Hawaii", -155.5, 19.5, "Pacific plume · island chain"),
        ("Yellowstone", -110.6, 44.6, "N America plume"),
        ("Iceland", -18.0, 65.0, "MAR + plume"),
        ("Afar", 41.0, 12.0, "Triple junction · Africa"),
        ("Réunion / Deccan path", 55.5, -21.1, "Hotspot track → Deccan"),
        ("Galápagos", -90.5, -0.5, "Nazca plume"),
        ("Azores", -28.0, 38.5, "Atlantic"),
        ("Tristan / Walvis", 12.0, -37.0, "S Atlantic track"),
        ("Louisville", -138.0, -50.0, "S Pacific"),
        ("Canary", -16.0, 28.0, "NW Africa"),
    ]
    for name, lon, lat, note in HOTSPOTS:
        features.append(pt(lon, lat, {
            "id": f"hotspot:{name.lower().replace(' ', '-').replace('/', '-')[:32]}",
            "kind": "mantle-hotspot",
            "name": name,
            "note": note,
            "family": "tectonics",
            "tri_mode": "plume",
        }))

    # Continuum marker
    features.append(pt(CHICXULUB[0], CHICXULUB[1], {
        "id": "deep-time:continuum",
        "kind": "deep-time-continuum",
        "name": "Deep-time continuum",
        "label": "impacts → extinctions → ice → dinos → Pangaea → plates",
        "stack": [
            "comets & asteroids (Chicxulub in the Gulf)",
            "extinction events",
            "ice ages",
            "dinosaur epoch",
            "Pangaea",
            "plate tectonics",
        ],
        "featured_impact": "Chicxulub",
    }))

    fc = {
        "type": "FeatureCollection",
        "name": "deep-time-earth",
        "properties": {
            "kind": "deep-time-earth",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Deep time · Chicxulub Gulf impact · extinctions · ice · dinos · Pangaea · plates",
            "featured": {
                "name": "Chicxulub",
                "where": "Gulf of Mexico / Yucatán",
                "lon": CHICXULUB[0],
                "lat": CHICXULUB[1],
                "age_ma": 66,
                "role": "K–Pg extinction bolide · end of non-avian dinosaurs",
            },
            "families": [
                "impacts", "comets", "asteroids", "extinctions",
                "ice-ages", "dinosaurs", "pangaea", "tectonics",
            ],
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, indent=2) + "\n")

    fam: dict[str, int] = {}
    kinds: dict[str, int] = {}
    for f in features:
        p = f.get("properties") or {}
        fam[p.get("family", "?")] = fam.get(p.get("family", "?"), 0) + 1
        kinds[p.get("kind", "?")] = kinds.get(p.get("kind", "?"), 0) + 1
    meta = {
        "ts": now,
        "out": str(OUT.relative_to(ROOT)),
        "counts": {"features": len(features), "by_family": fam, "by_kind": kinds},
        "chicxulub": {"lon": CHICXULUB[0], "lat": CHICXULUB[1], "age_ma": 66},
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))
    print("→", OUT)


if __name__ == "__main__":
    main()

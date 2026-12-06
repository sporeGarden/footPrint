#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Human ages continuum — first Africa → Fertile Crescent → Gilgamesh / wood & stone
→ bronze → iron → classical → industrial → information age.
Old World & New World evolving in parallel, then colliding.

Law: deep-time-earth ends dinos · human-ages begins us · OSINT archaeology pins.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "human-ages.geojson"
META = REAL / "human-ages-ingest.json"


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(lon, 5), round(lat, 5)]},
        "properties": {**props, "layer": "human-ages"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": [[round(a, 5), round(b, 5)] for a, b in coords]},
        "properties": {**props, "layer": "human-ages"},
    }


def poly(ring: list[list[float]], props: dict) -> dict:
    r = [[round(a, 5), round(b, 5)] for a, b in ring]
    if r[0] != r[-1]:
        r.append(r[0])
    return {
        "type": "Feature",
        "geometry": {"type": "Polygon", "coordinates": [r]},
        "properties": {**props, "layer": "human-ages"},
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ── continuum banner ──
    features.append(pt(36.0, 15.0, {
        "id": "human:continuum",
        "kind": "human-continuum",
        "name": "Human ages continuum",
        "label": "Africa → Crescent → wood/stone → bronze → iron → info",
        "stack": [
            "Out of Africa",
            "Fertile Crescent · Gilgamesh",
            "Wood & Stone ages",
            "Bronze Age",
            "Iron Age",
            "Classical · Medieval",
            "Old & New Worlds meet",
            "Industrial",
            "Information Age",
        ],
        "family": "continuum",
    }))

    # ═══════════════════════════════════════════
    # AGE 0 — FIRST HUMANS / OUT OF AFRICA
    # ═══════════════════════════════════════════
    AFRICA = [
        ("Olduvai Gorge", 35.35, -2.99, 1.9, "Leakeys · early Homo tools", "africa-first"),
        ("Hadar (Lucy)", 40.58, 11.14, 3.2, "Australopithecus afarensis", "africa-first"),
        ("Turkana Boy", 36.27, 4.14, 1.5, "Homo erectus · Nariokotome", "africa-first"),
        ("Blombos Cave", 18.0, -34.4, 0.1, "Early symbolic culture · ochre", "africa-first"),
        ("Jebel Irhoud", -8.87, 31.85, 0.3, "Early Homo sapiens · Morocco", "africa-first"),
        ("Omo Kibish", 35.97, 4.79, 0.195, "Early sapiens fossils · Ethiopia", "africa-first"),
        ("Border Cave", 31.99, -27.02, 0.2, "S Africa · early behavior", "africa-first"),
        ("Herto", 40.52, 10.25, 0.16, "Homo sapiens idaltu", "africa-first"),
        ("Skhul / Qafzeh", 35.0, 32.7, 0.1, "Levant · early sapiens out of Africa", "out-of-africa"),
        ("Denisova Cave", 84.12, 51.4, 0.05, "Denisovans · Siberia", "out-of-africa"),
        ("Liang Bua (Hobbit)", 124.44, -8.53, 0.05, "Homo floresiensis", "out-of-africa"),
        ("Lake Mungo", 143.0, -33.7, 0.04, "Australia · early arrival", "out-of-africa"),
        ("Monte Verde", -73.4, -41.5, 0.014, "Early Americas · Chile", "new-world"),
        ("Clovis", -103.2, 34.1, 0.013, "Paleoindian · N America", "new-world"),
    ]
    for name, lon, lat, age, note, sub in AFRICA:
        features.append(pt(lon, lat, {
            "id": f"human:first:{name.lower().replace(' ', '-').replace('(', '').replace(')', '')[:36]}",
            "kind": "human-origin",
            "name": name,
            "age_ma": age,
            "note": note,
            "age_band": "stone-wood",
            "family": "origins",
            "world": "old" if sub != "new-world" else "new",
            "sub": sub,
        }))

    # Out of Africa spine
    features.append(line(
        [[35.35, -2.99], [40.58, 11.14], [35.0, 32.7], [44.0, 33.0], [48.0, 30.0]],
        {
            "id": "human:path:out-of-africa",
            "kind": "human-age-path",
            "name": "Out of Africa → Levant → Crescent",
            "age_band": "stone-wood",
            "family": "origins",
            "tri_mode": "migration",
        },
    ))

    # ═══════════════════════════════════════════
    # FERTILE CRESCENT · GILGAMESH
    # ═══════════════════════════════════════════
    features.append(poly([
        [35.0, 37.0], [48.0, 37.0], [48.0, 30.0], [44.0, 29.0],
        [38.0, 30.0], [34.0, 31.5], [34.0, 36.0], [35.0, 37.0],
    ], {
        "id": "human:fertile-crescent",
        "kind": "human-region-poly",
        "name": "Fertile Crescent",
        "label": "agriculture · cities · writing · Gilgamesh",
        "age_band": "neolithic-bronze",
        "family": "crescent",
        "world": "old",
    }))

    CRESCENT = [
        ("Göbekli Tepe", 38.92, 37.22, -0.011, "Pre-pottery temples · before farms?", "neolithic"),
        ("Jericho", 35.44, 31.87, -0.010, "Early town · tower", "neolithic"),
        ("Çatalhöyük", 32.83, 37.67, -0.009, "Neolithic city · Anatolia", "neolithic"),
        ("Abu Hureyra", 38.4, 35.85, -0.011, "Early rye / settlement", "neolithic"),
        ("Uruk (Gilgamesh)", 45.64, 31.32, -0.005, "First city · Epic of Gilgamesh · wood of Cedar", "bronze"),
        ("Ur", 46.1, 30.96, -0.004, "Sumer · ziggurat · royal tombs", "bronze"),
        ("Eridu", 45.0, 30.82, -0.005, "Oldest Sumerian city lore", "bronze"),
        ("Babylon", 44.42, 32.54, -0.0035, "Hammurabi · later empire", "bronze"),
        ("Nineveh", 43.15, 36.36, -0.0027, "Assyria · library of Ashurbanipal", "iron"),
        ("Byblos", 35.65, 34.12, -0.005, "Cedar trade · alphabet path", "bronze"),
        ("Cedar Forest (Lebanon)", 36.0, 34.2, -0.005, "Gilgamesh & Enkidu · wood age myth", "wood"),
        ("Damascus", 36.28, 33.51, -0.008, "Continuous city · Crescent hinge", "neolithic"),
        ("Çayönü", 39.7, 38.2, -0.010, "Early farming · SE Anatolia", "neolithic"),
        ("Jarmo", 45.0, 35.5, -0.009, "Zagros early village", "neolithic"),
    ]
    for name, lon, lat, age, note, band in CRESCENT:
        features.append(pt(lon, lat, {
            "id": f"human:crescent:{name.lower().replace(' ', '-').replace('(', '').replace(')', '')[:36]}",
            "kind": "human-site",
            "name": name,
            "age_ma": age,  # negative Ma ≈ ka BCE as fraction of Ma for ordering
            "age_ka_bce": abs(age) * 1000 if age < 0 else None,
            "note": note,
            "age_band": band,
            "family": "crescent",
            "world": "old",
            "featured": "Gilgamesh" in name or "Cedar" in name or name == "Göbekli Tepe",
        }))

    features.append(line(
        [[38.92, 37.22], [35.44, 31.87], [45.64, 31.32], [46.1, 30.96], [36.0, 34.2]],
        {
            "id": "human:path:crescent-gilgamesh",
            "kind": "human-age-path",
            "name": "Göbekli → Jericho → Uruk/Gilgamesh → Cedar Forest",
            "family": "crescent",
            "tri_mode": "epic-path",
            "law": "wood of Lebanon · bronze of Sumer · story of the king who sought cedar",
        },
    ))

    # ═══════════════════════════════════════════
    # WOOD / STONE AGES (global samples)
    # ═══════════════════════════════════════════
    STONE_WOOD = [
        ("Lascaux", 1.17, 45.05, "Upper Paleolithic art · France", "stone-wood"),
        ("Altamira", -4.12, 43.38, "Cave art · Spain", "stone-wood"),
        ("Chauvet", 4.42, 44.39, "Cave lions · France", "stone-wood"),
        ("Stonehenge", -1.83, 51.18, "Megalith · Britain", "stone-wood"),
        ("Newgrange", -6.48, 53.69, "Passage tomb · Ireland", "stone-wood"),
        ("Carnac", -3.07, 47.59, "Alignments · Brittany", "stone-wood"),
        ("Nabta Playa", 30.72, 22.51, "Saharan megalith calendar", "stone-wood"),
        ("Poverty Point", -91.37, 32.63, "Archaic earthworks · Louisiana", "stone-wood"),
        ("Caral / Norte Chico", -77.52, -10.89, "Early Andes urban · New World", "stone-wood"),
        ("Banpo", 109.0, 34.3, "Yangshao Neolithic · China", "stone-wood"),
    ]
    for name, lon, lat, note, band in STONE_WOOD:
        features.append(pt(lon, lat, {
            "id": f"human:stone:{name.lower().replace(' ', '-').replace('/', '-')[:32]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "stone-wood",
            "world": "new" if "Louisiana" in note or "Andes" in note or "Caral" in name else "old",
        }))

    # ═══════════════════════════════════════════
    # BRONZE AGE
    # ═══════════════════════════════════════════
    BRONZE = [
        ("Memphis / Old Kingdom", 31.25, 29.85, "Egypt pyramids age", "bronze", "old"),
        ("Giza", 31.13, 29.98, "Khufu · stone + organization", "bronze", "old"),
        ("Knossos", 25.16, 35.3, "Minoan Crete", "bronze", "old"),
        ("Mycenae", 22.75, 37.73, "Homeric bronze Greece", "bronze", "old"),
        ("Troy (Hisarlik)", 26.24, 39.96, "Bronze Age Anatolia", "bronze", "old"),
        ("Hattusa", 34.62, 40.02, "Hittite capital · iron dawning", "bronze", "old"),
        ("Mohenjo-daro", 68.14, 27.33, "Indus civilization", "bronze", "old"),
        ("Harappa", 72.87, 30.63, "Indus", "bronze", "old"),
        ("Anyang (Yinxu)", 114.32, 36.12, "Shang · oracle bones", "bronze", "old"),
        ("Sanxingdui", 104.2, 30.99, "Sichuan bronze masks", "bronze", "old"),
        ("Uluburun wreck", 29.6, 36.1, "Bronze Age trade ship", "bronze", "old"),
        ("Great Zimbabwe (roots later)", 30.93, -20.27, "later Iron · African urban", "iron", "old"),
    ]
    for name, lon, lat, note, band, world in BRONZE:
        features.append(pt(lon, lat, {
            "id": f"human:bronze:{name.lower().replace(' ', '-').replace('/', '-')[:36]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "bronze",
            "world": world,
        }))

    # ═══════════════════════════════════════════
    # IRON AGE
    # ═══════════════════════════════════════════
    IRON = [
        ("Athens", 23.72, 37.98, "Classical polis · iron tools · democracy", "iron", "old"),
        ("Rome", 12.49, 41.89, "Republic → Empire", "iron", "old"),
        ("Carthage", 10.32, 36.85, "Phoenician iron Mediterranean", "iron", "old"),
        ("Jerusalem", 35.23, 31.78, "Iron Age Levant kingdoms", "iron", "old"),
        ("Persepolis", 52.89, 29.93, "Achaemenid Persia", "iron", "old"),
        ("Taxila", 72.83, 33.74, "Gandhara · crossroads", "iron", "old"),
        ("Xi'an / Chang'an", 108.94, 34.34, "Qin–Han · Silk Road hinge", "iron", "old"),
        ("Teotihuacan", -98.84, 19.69, "Classic Mesoamerica · New World", "iron", "new"),
        ("Monte Albán", -96.77, 17.04, "Zapotec · Oaxaca", "iron", "new"),
        ("Chavín de Huántar", -77.18, -9.59, "Andean formative", "iron", "new"),
        ("Nok culture region", 7.5, 9.5, "W Africa iron · terracotta", "iron", "old"),
        ("Hallstatt", 13.65, 47.56, "European Iron Age type site", "iron", "old"),
    ]
    for name, lon, lat, note, band, world in IRON:
        features.append(pt(lon, lat, {
            "id": f"human:iron:{name.lower().replace(' ', '-').replace('/', '-')[:36]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "iron",
            "world": world,
        }))

    # ═══════════════════════════════════════════
    # CLASSICAL → MEDIEVAL (bridge)
    # ═══════════════════════════════════════════
    CLASSICAL = [
        ("Alexandria", 29.92, 31.2, "Library · Hellenistic knowledge", "classical"),
        ("Constantinople", 28.98, 41.01, "Rome → Byzantium bridge", "classical"),
        ("Baghdad (House of Wisdom)", 44.37, 33.32, "Translation age · Abbasid", "medieval"),
        ("Timbuktu", -3.0, 16.77, "Sahel manuscripts · gold & salt", "medieval"),
        ("Angkor", 103.87, 13.41, "Khmer · SE Asia", "medieval"),
        ("Cahokia", -90.06, 38.66, "Mississippian mound city · New World", "medieval"),
        ("Machu Picchu", -72.55, -13.16, "Inca · New World highland", "medieval"),
        ("Tenochtitlan", -99.13, 19.43, "Aztec capital · New World", "medieval"),
        ("Great Zimbabwe", 30.93, -20.27, "Stone city · trade", "medieval"),
        ("Kaifeng / Hangzhou", 120.15, 30.25, "Song China · early print & tech", "medieval"),
    ]
    for name, lon, lat, note, band in CLASSICAL:
        features.append(pt(lon, lat, {
            "id": f"human:bridge:{name.lower().replace(' ', '-').replace('(', '').replace(')', '')[:36]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "bridge",
            "world": "new" if "New World" in note else "old",
        }))

    # ═══════════════════════════════════════════
    # OLD WORLD ↔ NEW WORLD COLLISION / EVOLUTION
    # ═══════════════════════════════════════════
    features.append(line(
        [[-9.1, 38.7], [-25.0, 30.0], [-77.0, 26.0], [-82.4, 23.1]],  # Lisbon → Caribbean sketch
        {
            "id": "human:path:old-new-contact",
            "kind": "human-age-path",
            "name": "Old World ↔ New World contact routes",
            "age_band": "contact",
            "family": "worlds",
            "tri_mode": "Columbian-exchange",
            "law": "two evolutions meet · crops · metals · ideas · disease · states",
        },
    ))
    CONTACT = [
        ("Lisbon", -9.14, 38.72, "Iberian launch · Age of Sail", "contact", "old"),
        ("Seville", -5.99, 37.39, "Casa de Contratación", "contact", "old"),
        ("Guanahaní / Bahamas", -74.4, 23.1, "1492 landfall zone", "contact", "new"),
        ("Tenochtitlan fall", -99.13, 19.43, "1521 · worlds collide", "contact", "new"),
        ("Cusco", -71.97, -13.52, "Inca center · Spanish entry", "contact", "new"),
        ("Potosí", -65.75, -19.58, "Silver · global money", "contact", "new"),
        ("Manila", 120.98, 14.6, "Pacific galleon hinge", "contact", "old"),
        ("Cape of Good Hope", 18.47, -34.36, "Indian Ocean path", "contact", "old"),
        ("Jamestown", -76.78, 37.21, "English New World foothold", "contact", "new"),
        ("Québec", -71.21, 46.81, "French New World", "contact", "new"),
    ]
    for name, lon, lat, note, band, world in CONTACT:
        features.append(pt(lon, lat, {
            "id": f"human:contact:{name.lower().replace(' ', '-').replace('/', '-')[:36]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "worlds",
            "world": world,
        }))

    # ═══════════════════════════════════════════
    # INDUSTRIAL AGE
    # ═══════════════════════════════════════════
    INDUSTRIAL = [
        ("Manchester", -2.24, 53.48, "Cottonopolis · steam & mills", "industrial", "old"),
        ("Coalbrookdale", -2.49, 52.64, "Ironbridge · coke iron", "industrial", "old"),
        ("Ruhr", 7.0, 51.5, "German heavy industry", "industrial", "old"),
        ("Pittsburgh", -79.99, 40.44, "Steel · New World industry", "industrial", "new"),
        ("Detroit", -83.05, 42.33, "Auto age · New World", "industrial", "new"),
        ("Tokyo / Yokohama", 139.65, 35.45, "Meiji industrialization", "industrial", "old"),
        ("Shanghai", 121.47, 31.23, "Treaty port → industrial giant", "industrial", "old"),
        ("São Paulo", -46.63, -23.55, "S America industrial hub", "industrial", "new"),
    ]
    for name, lon, lat, note, band, world in INDUSTRIAL:
        features.append(pt(lon, lat, {
            "id": f"human:industrial:{name.lower().replace(' ', '-').replace('/', '-')[:32]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "industrial",
            "world": world,
        }))

    # ═══════════════════════════════════════════
    # INFORMATION AGE
    # ═══════════════════════════════════════════
    INFO = [
        ("Bell Labs (Murray Hill)", -74.4, 40.68, "Transistor · information physics", "information", "new"),
        ("Xerox PARC", -122.14, 37.4, "GUI · Ethernet · Alto", "information", "new"),
        ("Stanford / Silicon Valley", -122.17, 37.43, "Chip + software ecology", "information", "new"),
        ("ARPANET UCLA", -118.44, 34.07, "First node · packet net", "information", "new"),
        ("CERN WWW", 6.05, 46.23, "World Wide Web · Tim Berners-Lee", "information", "old"),
        ("Bletchley Park", -0.76, 51.998, "Codebreaking · early computing", "information", "old"),
        ("Manchester Baby", -2.23, 53.47, "Stored-program computer", "information", "old"),
        ("Tokyo electronics", 139.69, 35.69, "Consumer + chip age Asia", "information", "old"),
        ("Shenzhen", 114.06, 22.54, "Hardware forge · info age", "information", "old"),
        ("Bangalore", 77.59, 12.97, "Software services hub", "information", "old"),
        ("Lansing / BR home", -84.543, 42.689, "Gaia@home · local info node", "information", "new"),
        ("eastGate mesh", -84.543, 42.689, "primals.eco · living OSINT", "information", "new"),
    ]
    for name, lon, lat, note, band, world in INFO:
        features.append(pt(lon, lat, {
            "id": f"human:info:{name.lower().replace(' ', '-').replace('/', '-').replace('(', '').replace(')', '')[:40]}",
            "kind": "human-site",
            "name": name,
            "note": note,
            "age_band": band,
            "family": "information",
            "world": world,
            "featured": "Gaia" in note or "primals" in note or "WWW" in name or "Bell Labs" in name,
        }))

    features.append(line(
        [[-74.4, 40.68], [-122.14, 37.4], [-118.44, 34.07], [6.05, 46.23], [114.06, 22.54], [-84.543, 42.689]],
        {
            "id": "human:path:information-age",
            "kind": "human-age-path",
            "name": "Info-age spine · Labs → Valley → CERN → Shenzhen → home",
            "age_band": "information",
            "family": "information",
            "tri_mode": "info-path",
        },
    ))

    # Master age path (Africa → Crescent → Europe metals → contact → industry → info)
    features.append(line(
        [
            [35.35, -2.99],   # Olduvai
            [35.0, 32.7],     # Levant
            [45.64, 31.32],   # Uruk / Gilgamesh
            [31.13, 29.98],   # Giza bronze
            [23.72, 37.98],   # Athens iron
            [12.49, 41.89],   # Rome
            [-9.14, 38.72],   # Lisbon contact
            [-2.24, 53.48],   # Manchester industrial
            [6.05, 46.23],    # CERN info
            [-84.543, 42.689],  # home
        ],
        {
            "id": "human:path:ages-master",
            "kind": "human-age-path",
            "name": "Ages master path · Africa → Gilgamesh → metals → worlds → info → home",
            "family": "continuum",
            "tri_mode": "ages-spine",
            "law": "from first fire in Africa to the living mesh",
        },
    ))

    # Age-band legend pins (timeline strip along lon=-160)
    AGES_LEGEND = [
        ("Stone / Wood Age", -160, 60, "stone-wood", "#a0522d"),
        ("Neolithic / Crescent", -160, 45, "neolithic-bronze", "#e67e22"),
        ("Bronze Age", -160, 30, "bronze", "#cd7f32"),
        ("Iron Age", -160, 15, "iron", "#7f8c8d"),
        ("Classical / Medieval", -160, 0, "classical", "#9b59b6"),
        ("Contact · Old↔New", -160, -15, "contact", "#c0392b"),
        ("Industrial Age", -160, -30, "industrial", "#34495e"),
        ("Information Age", -160, -45, "information", "#3498db"),
    ]
    for name, lon, lat, band, color in AGES_LEGEND:
        features.append(pt(lon, lat, {
            "id": f"human:legend:{band}",
            "kind": "human-age-legend",
            "name": name,
            "age_band": band,
            "color_hint": color,
            "family": "continuum",
        }))

    fc = {
        "type": "FeatureCollection",
        "name": "human-ages",
        "properties": {
            "kind": "human-ages",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Human ages · Africa first · Fertile Crescent · Gilgamesh wood → bronze → iron → info · Old & New Worlds",
            "ages": [
                "stone-wood", "neolithic", "bronze", "iron",
                "classical", "medieval", "contact", "industrial", "information",
            ],
            "featured": [
                "Out of Africa",
                "Fertile Crescent",
                "Uruk / Epic of Gilgamesh · Cedar Forest",
                "Old World ↔ New World contact",
                "Information Age → Gaia@home",
            ],
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, indent=2) + "\n")

    fam: dict[str, int] = {}
    bands: dict[str, int] = {}
    for f in features:
        p = f.get("properties") or {}
        fam[p.get("family", "?")] = fam.get(p.get("family", "?"), 0) + 1
        if p.get("age_band"):
            bands[p["age_band"]] = bands.get(p["age_band"], 0) + 1
    meta = {
        "ts": now,
        "out": str(OUT.relative_to(ROOT)),
        "counts": {"features": len(features), "by_family": fam, "by_age_band": bands},
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))
    print("→", OUT)


if __name__ == "__main__":
    main()

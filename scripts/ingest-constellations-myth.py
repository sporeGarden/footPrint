#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
All 88 IAU constellations → reality GIS plate (RA/Dec as lon/lat slots).

Myth law (Callisto / Big Dipper):
  Hera turns Callisto into a bear. Her son Arcas nearly spears her.
  ZEUS (not Hercules) grabs mother+son by the tails, swings them into the sky —
  that stretch is why the Dippers have long handles/tails.
  Hercules is a separate constellation (the hero / Kneeler).

Coords: geometry.coordinates = [RA_deg, Dec_deg] — same convention as milky-way-stars.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "constellations-myth.geojson"
META = REAL / "constellations-myth-ingest.json"

# IAU 88 — abbr, Latin, genitive, EN, RA_h approx center, Dec approx, myth one-liner
# Centers ≈ IAU constellation midpoints (hours RA → deg = h*15)
IAU88: list[tuple[str, str, str, str, float, float, str]] = [
    ("And", "Andromeda", "Andromedae", "Andromeda", 0.8, 37.0, "Chained princess · rescued by Perseus · hosts M31"),
    ("Ant", "Antlia", "Antliae", "Air Pump", 10.1, -32.5, "Lacaille instrument · southern sky"),
    ("Aps", "Apus", "Apodis", "Bird of Paradise", 16.1, -75.0, "Exotic bird of the far south"),
    ("Aql", "Aquila", "Aquilae", "Eagle", 19.7, 3.0, "Zeus's eagle · carried Ganymede · Altair"),
    ("Aqr", "Aquarius", "Aquarii", "Water Bearer", 22.7, -10.0, "Ganymede pouring · zodiac water"),
    ("Ara", "Ara", "Arae", "Altar", 17.4, -53.5, "Gods' altar after Titanomachy"),
    ("Ari", "Aries", "Arietis", "Ram", 2.6, 20.0, "Golden Fleece ram · zodiac"),
    ("Aur", "Auriga", "Aurigae", "Charioteer", 6.0, 42.0, "Hephaestus / Erichthonius · Capella goat"),
    ("Boo", "Boötes", "Boötis", "Herdsman", 14.7, 31.0, "Arcturus · drives the Great Bear around the pole"),
    ("Cae", "Caelum", "Caeli", "Chisel", 4.7, -38.0, "Lacaille sculptor's chisel"),
    ("Cam", "Camelopardalis", "Camelopardalis", "Giraffe", 5.5, 68.0, "Late northern giraffe · emptyish"),
    ("Cnc", "Cancer", "Cancri", "Crab", 8.6, 20.0, "Hera's crab vs Hercules · zodiac · Beehive"),
    ("CVn", "Canes Venatici", "Canum Venaticorum", "Hunting Dogs", 13.1, 40.0, "Boötes' hounds · Cor Caroli"),
    ("CMa", "Canis Major", "Canis Majoris", "Great Dog", 6.8, -22.0, "Orion's dog · Sirius · brightest star"),
    ("CMi", "Canis Minor", "Canis Minoris", "Lesser Dog", 7.6, 6.0, "Orion's smaller dog · Procyon"),
    ("Cap", "Capricornus", "Capricorni", "Sea Goat", 21.0, -18.0, "Pan / Amalthea · zodiac · gate of gods"),
    ("Car", "Carina", "Carinae", "Keel", 8.7, -61.0, "Argo's keel · Canopus · Eta Carinae"),
    ("Cas", "Cassiopeia", "Cassiopeiae", "Cassiopeia", 1.3, 60.0, "Vain queen · W of the north · mother of Andromeda"),
    ("Cen", "Centaurus", "Centauri", "Centaur", 13.0, -47.0, "Chiron · Alpha Centauri · nearest star system"),
    ("Cep", "Cepheus", "Cephei", "Cepheus", 22.5, 70.0, "King of Ethiopia · husband of Cassiopeia"),
    ("Cet", "Cetus", "Ceti", "Sea Monster", 1.7, -7.0, "Ketos · threat to Andromeda · Mira"),
    ("Cha", "Chamaeleon", "Chamaeleontis", "Chameleon", 10.7, -79.0, "Southern chameleon"),
    ("Cir", "Circinus", "Circini", "Compasses", 15.0, -63.0, "Lacaille drafting compass"),
    ("Col", "Columba", "Columbae", "Dove", 5.8, -35.0, "Noah's dove · near Canis Major"),
    ("Com", "Coma Berenices", "Comae Berenices", "Berenice's Hair", 12.7, 23.0, "Queen Berenice's sacrifice of hair"),
    ("CrA", "Corona Australis", "Coronae Australis", "Southern Crown", 18.6, -41.0, "Southern crown · Bacchus / gods"),
    ("CrB", "Corona Borealis", "Coronae Borealis", "Northern Crown", 15.7, 32.0, "Ariadne's wedding crown from Dionysus"),
    ("Crv", "Corvus", "Corvi", "Crow", 12.4, -18.0, "Apollo's crow · delayed with a fig"),
    ("Crt", "Crater", "Crateris", "Cup", 11.4, -15.0, "Apollo's cup carried by the crow"),
    ("Cru", "Crux", "Crucis", "Southern Cross", 12.5, -60.0, "Southern Cross · austral pole finder"),
    ("Cyg", "Cygnus", "Cygni", "Swan", 20.6, 42.0, "Zeus as swan · Orpheus · Northern Cross · Deneb"),
    ("Del", "Delphinus", "Delphini", "Dolphin", 20.7, 12.0, "Dolphin who saved Arion / Amphitrite"),
    ("Dor", "Dorado", "Doradus", "Goldfish", 5.3, -62.0, "Swordfish · hosts Large Magellanic Cloud"),
    ("Dra", "Draco", "Draconis", "Dragon", 17.0, 65.0, "Ladon guarding Hesperides · Thuban was pole star"),
    ("Equ", "Equuleus", "Equulei", "Little Horse", 21.2, 7.0, "Brother / foal of Pegasus"),
    ("Eri", "Eridanus", "Eridani", "River", 3.5, -20.0, "Celestial river · Phaethon's fall · Achernar"),
    ("For", "Fornax", "Fornacis", "Furnace", 2.8, -32.0, "Lacaille chemist's furnace"),
    ("Gem", "Gemini", "Geminorum", "Twins", 7.1, 22.0, "Castor & Pollux · Dioscuri · zodiac"),
    ("Gru", "Grus", "Gruis", "Crane", 22.5, -46.0, "Southern crane"),
    ("Her", "Hercules", "Herculis", "Hercules", 17.3, 27.0, "Hero / Kneeler · labors · NOT who flung the bears"),
    ("Hor", "Horologium", "Horologii", "Clock", 3.3, -53.0, "Lacaille pendulum clock"),
    ("Hya", "Hydra", "Hydrae", "Female Water Snake", 11.6, -14.0, "Lernaean Hydra · Hercules' second labor · longest const."),
    ("Hyi", "Hydrus", "Hydri", "Male Water Snake", 2.3, -70.0, "Southern water snake"),
    ("Ind", "Indus", "Indi", "Indian", 21.5, -55.0, "Indigenous figure of the south"),
    ("Lac", "Lacerta", "Lacertae", "Lizard", 22.5, 45.0, "Northern lizard"),
    ("Leo", "Leo", "Leonis", "Lion", 10.7, 15.0, "Nemean Lion · Hercules' first labor · zodiac · Regulus"),
    ("LMi", "Leo Minor", "Leonis Minoris", "Lesser Lion", 10.3, 33.0, "Little lion beside Leo"),
    ("Lep", "Lepus", "Leporis", "Hare", 5.5, -19.0, "Hare under Orion's feet"),
    ("Lib", "Libra", "Librae", "Scales", 15.2, -15.0, "Scales of justice · once Scorpius' claws · zodiac"),
    ("Lup", "Lupus", "Lupi", "Wolf", 15.3, -40.0, "Wolf near Centaurus"),
    ("Lyn", "Lynx", "Lyncis", "Lynx", 8.0, 45.0, "Hevelius lynx · dim northern"),
    ("Lyr", "Lyra", "Lyrae", "Lyre", 18.8, 36.0, "Orpheus' lyre · Vega · Summer Triangle"),
    ("Men", "Mensa", "Mensae", "Table Mountain", 5.5, -78.0, "Table Mountain · Lacaille · LMC foothills"),
    ("Mic", "Microscopium", "Microscopii", "Microscope", 21.0, -36.0, "Lacaille microscope"),
    ("Mon", "Monoceros", "Monocerotis", "Unicorn", 7.1, 0.0, "Unicorn between Orion and Hydra"),
    ("Mus", "Musca", "Muscae", "Fly", 12.5, -70.0, "Southern fly by Crux"),
    ("Nor", "Norma", "Normae", "Level", 16.0, -50.0, "Lacaille carpenter's level"),
    ("Oct", "Octans", "Octantis", "Octant", 22.0, -82.0, "South celestial pole lives here"),
    ("Oph", "Ophiuchus", "Ophiuchi", "Serpent Bearer", 17.2, 0.0, "Asclepius · holds Serpens · 13th zodiacal"),
    ("Ori", "Orion", "Orionis", "Orion", 5.5, 0.0, "Great hunter · rival of Artemis · belt · Betelgeuse/Rigel"),
    ("Pav", "Pavo", "Pavonis", "Peacock", 19.5, -65.0, "Hera's peacock · Argus eyes"),
    ("Peg", "Pegasus", "Pegasi", "Pegasus", 22.7, 15.0, "Winged horse · sprang from Medusa · Great Square"),
    ("Per", "Perseus", "Persei", "Perseus", 3.5, 45.0, "Slayer of Medusa · rescuer of Andromeda · Algol"),
    ("Phe", "Phoenix", "Phoenicis", "Phoenix", 0.8, -48.0, "Firebird of rebirth"),
    ("Pic", "Pictor", "Pictoris", "Painter's Easel", 5.5, -52.0, "Lacaille easel"),
    ("Psc", "Pisces", "Piscium", "Fishes", 0.5, 10.0, "Aphrodite & Eros as fish · zodiac"),
    ("PsA", "Piscis Austrinus", "Piscis Austrini", "Southern Fish", 22.3, -30.0, "Drinks Aquarius' stream · Fomalhaut"),
    ("Pup", "Puppis", "Puppis", "Poop Deck", 7.8, -35.0, "Argo's stern · once part of Argo Navis"),
    ("Pyx", "Pyxis", "Pyxidis", "Compass", 8.9, -30.0, "Mariner's compass · Lacaille"),
    ("Ret", "Reticulum", "Reticuli", "Reticle", 4.0, -62.0, "Lacaille eyepiece reticle"),
    ("Sge", "Sagitta", "Sagittae", "Arrow", 19.7, 18.0, "Arrow of Hercules / Apollo / Eros"),
    ("Sgr", "Sagittarius", "Sagittarii", "Archer", 19.0, -28.0, "Centaur archer · teapot · aims at galactic center · zodiac"),
    ("Sco", "Scorpius", "Scorpii", "Scorpion", 16.8, -30.0, "Scorpion that killed Orion · Antares · zodiac"),
    ("Scl", "Sculptor", "Sculptoris", "Sculptor", 0.5, -33.0, "Lacaille sculptor's studio"),
    ("Sct", "Scutum", "Scuti", "Shield", 18.7, -10.0, "Sobieski's shield · MW star clouds"),
    ("Ser", "Serpens", "Serpentis", "Serpent", 15.7, 5.0, "Snake held by Ophiuchus · only split constellation"),
    ("Sex", "Sextans", "Sextantis", "Sextant", 10.3, -2.0, "Hevelius astronomical sextant"),
    ("Tau", "Taurus", "Tauri", "Bull", 4.5, 18.0, "Zeus as bull / Europa · Pleiades · Aldebaran · zodiac"),
    ("Tel", "Telescopium", "Telescopii", "Telescope", 19.2, -51.0, "Lacaille telescope"),
    ("Tri", "Triangulum", "Trianguli", "Triangle", 2.2, 32.0, "Northern triangle · hosts M33"),
    ("TrA", "Triangulum Australe", "Trianguli Australis", "Southern Triangle", 16.1, -65.0, "Southern triangle"),
    ("Tuc", "Tucana", "Tucanae", "Toucan", 23.8, -65.0, "Toucan · hosts Small Magellanic Cloud"),
    ("UMa", "Ursa Major", "Ursae Majoris", "Great Bear", 11.0, 55.0, "CALLISTO the bear · Big Dipper asterism · long tail from Zeus' swing"),
    ("UMi", "Ursa Minor", "Ursae Minoris", "Little Bear", 15.0, 75.0, "ARCAS · Little Dipper · Polaris · long tail from Zeus' swing"),
    ("Vel", "Vela", "Velorum", "Sails", 9.5, -47.0, "Argo's sails · once Argo Navis"),
    ("Vir", "Virgo", "Virginis", "Virgin", 13.3, -2.0, "Demeter / Astraea / Persephone · Spica · zodiac"),
    ("Vol", "Volans", "Volantis", "Flying Fish", 7.7, -68.0, "Southern flying fish"),
    ("Vul", "Vulpecula", "Vulpeculae", "Fox", 20.2, 24.0, "Hevelius fox · Dumbbell Nebula"),
]

# Bright stick stars for key constellations (RA_deg, Dec, name, mag)
STICK: dict[str, list[tuple[float, float, str, float]]] = {
    "UMa": [
        (165.932, 61.751, "Dubhe", 1.8),
        (165.46, 56.382, "Merak", 2.4),
        (178.458, 53.695, "Phecda", 2.4),
        (183.952, 57.033, "Megrez", 3.3),
        (193.507, 55.96, "Alioth", 1.8),
        (200.981, 54.925, "Mizar", 2.2),
        (206.885, 49.313, "Alkaid", 1.9),  # tip of the swung tail
    ],
    "UMi": [
        (37.9546, 89.2642, "Polaris", 2.0),
        (263.054, 86.586, "Yildun", 4.3),
        (222.676, 74.155, "Kochab", 2.1),
        (230.182, 71.834, "Pherkad", 3.0),
    ],
    "Ori": [
        (88.7929, 7.4071, "Betelgeuse", 0.5),
        (78.6345, -8.2016, "Rigel", 0.1),
        (83.0017, -0.2991, "Mintaka", 2.2),
        (84.0534, -1.2019, "Alnilam", 1.7),
        (85.1897, -1.9426, "Alnitak", 1.8),
    ],
    "Sco": [
        (247.352, -26.432, "Antares", 1.1),
        (263.402, -37.104, "Shaula", 1.6),
    ],
    "Cyg": [(310.358, 45.28, "Deneb", 1.3), (292.68, 27.96, "Albireo", 3.0)],
    "Lyr": [(279.235, 38.784, "Vega", 0.0)],
    "Aql": [(297.696, 8.868, "Altair", 0.8)],
    "Leo": [(152.093, 11.967, "Regulus", 1.4), (177.265, 14.572, "Denebola", 2.1)],
    "Tau": [(68.98, 16.509, "Aldebaran", 0.9)],
    "Gem": [(113.65, 31.888, "Castor", 1.6), (116.329, 28.026, "Pollux", 1.1)],
    "Cas": [(2.295, 59.15, "Caph", 2.3), (10.127, 56.537, "Schedar", 2.2)],
    "Cru": [(186.65, -63.099, "Acrux", 0.8), (187.791, -57.113, "Gacrux", 1.6)],
    "CMa": [(101.287, -16.716, "Sirius", 0.0)],
    "Cen": [(219.902, -60.834, "Alpha Centauri", -0.3)],
    "Vir": [(201.298, -11.161, "Spica", 1.0)],
    "Sgr": [(276.0, -30.0, "Kaus Australis", 1.8)],
    "Her": [(258.0, 14.0, "Rasalgethi", 3.5)],
    "Boo": [(213.915, 19.182, "Arcturus", -0.05)],
    "Per": [(47.042, 40.956, "Algol", 2.1)],
    "And": [(2.097, 29.091, "Alpheratz", 2.1)],
    "Peg": [(346.19, 15.205, "Markab", 2.5)],
    "Dra": [(269.152, 51.489, "Eltanin", 2.2)],
    "Aqr": [(331.446, -0.32, "Sadalmelik", 3.0)],
    "Psc": [(2.0, 10.0, "Alrescha", 3.8)],
    "Ari": [(28.66, 23.463, "Hamal", 2.0)],
    "Lib": [(222.72, -16.042, "Zubeneschamali", 2.6)],
    "Cap": [(304.514, -12.507, "Deneb Algedi", 2.9)],
    "Cnc": [(130.0, 20.0, "Acubens", 4.3)],
}

# Dipper stick line order (indices into UMa stick list)
UMA_LINES = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (3, 0)]
UMI_LINES = [(0, 1), (1, 2), (2, 3)]  # simplified


def ra_h_to_deg(h: float) -> float:
    return (h * 15.0) % 360.0


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # Myth anchor — the swing
    features.append({
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [180.0, 55.0]},  # near UMa mid RA
        "properties": {
            "id": "myth:callisto-swing",
            "kind": "constellation-myth",
            "layer": "constellations-myth",
            "name": "Callisto's swing",
            "label": "Zeus swung the bears by their tails",
            "constellation": "Ursa Major",
            "iau": "UMa",
            "figure": "Callisto",
            "swung_by": "Zeus (Jupiter) — NOT Hercules",
            "son": "Arcas → Ursa Minor",
            "tail_law": "long Dipper handles = stretched bear tails from the swing into the sky",
            "hercules_note": "Hercules (Her) is a different constellation — the Kneeler / hero of the labors",
            "sources": ["Ovid Metamorphoses II · popular Greek sky-lore"],
            "law": "myth OSINT · public lore summary · no copyrighted lyric/prose dump",
        },
    })

    for i, (abbr, latin, genitive, english, ra_h, dec, myth) in enumerate(IAU88):
        ra = round(ra_h_to_deg(ra_h), 4)
        dec = round(dec, 4)
        features.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [ra, dec]},
            "properties": {
                "id": f"iau:{abbr}",
                "kind": "constellation",
                "layer": "constellations-myth",
                "name": english,
                "latin": latin,
                "genitive": genitive,
                "iau": abbr,
                "roster_cue": f"sky #{i:02d}",
                "ra_deg": ra,
                "dec_deg": dec,
                "myth": myth,
                "tri_mode": "constellation-center",
                "family": (
                    "callisto-bears" if abbr in ("UMa", "UMi")
                    else "hercules-cycle" if abbr in ("Her", "Leo", "Hya", "Cnc", "Dra")
                    else "perseus-family" if abbr in ("And", "Per", "Cas", "Cep", "Peg", "Cet")
                    else "orion-hunt" if abbr in ("Ori", "CMa", "CMi", "Lep", "Tau", "Sco")
                    else "zodiac" if abbr in ("Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Sgr", "Cap", "Aqr", "Psc")
                    else "iau88"
                ),
            },
        })

        # Stick stars as POIs (3–7) for triangulation inside the figure
        sticks = STICK.get(abbr, [])
        for j, (sra, sdec, sname, mag) in enumerate(sticks):
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [round(sra, 4), round(sdec, 4)]},
                "properties": {
                    "id": f"star:{abbr}:{sname.lower().replace(' ', '-')}",
                    "kind": "constellation-star",
                    "layer": "constellations-myth",
                    "name": sname,
                    "iau": abbr,
                    "constellation": english,
                    "mag": mag,
                    "ra_deg": round(sra, 4),
                    "dec_deg": round(sdec, 4),
                    "role": "tail-tip" if abbr == "UMa" and sname == "Alkaid" else "pole" if sname == "Polaris" else "stick-star",
                    "roster_cue": f"sky #{i:02d}",
                    "tri_mode": "star-poi",
                },
            })

        # Stick lines for Dippers (the long tails)
        if abbr == "UMa" and len(sticks) >= 7:
            for a, b in UMA_LINES:
                sa, sb = sticks[a], sticks[b]
                features.append({
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [
                            [round(sa[0], 4), round(sa[1], 4)],
                            [round(sb[0], 4), round(sb[1], 4)],
                        ],
                    },
                    "properties": {
                        "id": f"stick:UMa:{a}-{b}",
                        "kind": "constellation-stick",
                        "layer": "constellations-myth",
                        "name": f"Big Dipper {sa[2]}–{sb[2]}",
                        "iau": "UMa",
                        "tri_mode": "stick-figure",
                        "tail": b == 6 or a == 6,
                        "myth_note": "handle = Callisto's stretched tail",
                    },
                })
        if abbr == "UMi" and len(sticks) >= 4:
            for a, b in UMI_LINES:
                sa, sb = sticks[a], sticks[b]
                features.append({
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [
                            [round(sa[0], 4), round(sa[1], 4)],
                            [round(sb[0], 4), round(sb[1], 4)],
                        ],
                    },
                    "properties": {
                        "id": f"stick:UMi:{a}-{b}",
                        "kind": "constellation-stick",
                        "layer": "constellations-myth",
                        "name": f"Little Dipper {sa[2]}–{sb[2]}",
                        "iau": "UMi",
                        "tri_mode": "stick-figure",
                        "myth_note": "handle = Arcas' stretched tail",
                    },
                })

        # In-constellation tri: center → first 3 stick stars
        for j, (sra, sdec, sname, _mag) in enumerate(sticks[:3]):
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": [[ra, dec], [round(sra, 4), round(sdec, 4)]],
                },
                "properties": {
                    "id": f"tri:{abbr}:center-{j}",
                    "kind": "constellation-tri",
                    "layer": "constellations-myth",
                    "name": f"{english} · center→{sname}",
                    "iau": abbr,
                    "tri_mode": "center-spoke",
                },
            })

    # Pointer path Merak→Dubhe→Polaris (north find) — and myth link UMa→UMi
    features.append({
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [
                [165.46, 56.382],
                [165.932, 61.751],
                [37.9546, 89.2642],
            ],
        },
        "properties": {
            "id": "myth:pointers-to-polaris",
            "kind": "constellation-path",
            "layer": "constellations-myth",
            "name": "Dipper pointers → Polaris",
            "tri_mode": "north-find",
            "law": "Merak–Dubhe arc points to Arcas (Polaris)",
        },
    })
    features.append({
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [
                [ra_h_to_deg(11.0), 55.0],
                [ra_h_to_deg(15.0), 75.0],
            ],
        },
        "properties": {
            "id": "myth:callisto-arcas-bond",
            "kind": "constellation-path",
            "layer": "constellations-myth",
            "name": "Callisto → Arcas",
            "tri_mode": "mother-son",
            "swung_by": "Zeus",
            "law": "mother Great Bear · son Little Bear · flung together",
        },
    })

    fc = {
        "type": "FeatureCollection",
        "name": "constellations-myth",
        "properties": {
            "kind": "constellations-myth",
            "ts": now,
            "identity": "gaia@home",
            "principle": "All 88 IAU constellations · myth anchors · Callisto's long tail = Zeus swing",
            "coord_law": "coordinates = [RA_deg, Dec_deg] celestial (same as milky-way-stars)",
            "callisto": {
                "bear": "Ursa Major / Big Dipper",
                "son": "Arcas → Ursa Minor / Little Dipper / Polaris",
                "swung_by": "Zeus (Jupiter)",
                "not": "Hercules — he is constellation Her, different myth cycle",
                "tail": "Dipper handles are the stretched tails from the skyward swing",
            },
            "count_iau": 88,
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, indent=2) + "\n")

    kinds: dict[str, int] = {}
    for f in features:
        k = (f.get("properties") or {}).get("kind", "?")
        kinds[k] = kinds.get(k, 0) + 1
    meta = {
        "ts": now,
        "out": str(OUT.relative_to(ROOT)),
        "counts": {"features": len(features), **kinds},
        "iau88": len(IAU88),
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))
    print("→", OUT)


if __name__ == "__main__":
    main()

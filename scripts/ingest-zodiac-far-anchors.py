#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
FAR-field ZODIAC free anchors — outside seasonal constellations, inside MW edge.

Law:
  Constellations slide with season/day · follow ☉ and ☽ on the near sky.
  Zodiac systems are FREE FAR anchors — they lock the starfield to themselves
  and lock the solar orrery to the starfield. External ring before Milky Way edge.

Systems:
  Western tropical 12 · Chinese 12 animals · Chinese 28 xiù · Vedic 27 nakṣatra ·
  Arabic 28 manāzil · Egyptian 36 decans · Maya 20 · Aztec 20

Coords: [RA_deg, Dec_deg] via ecliptic λ (β≈0) — same celestial slot as MW stars.
FAR ring also stores ecliptic_lon + far_radius_frac for continuum paint.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "zodiac-far-anchors.geojson"
META = REAL / "zodiac-far-anchors-ingest.json"

# Continuum: orrery → constellations (near) → ZODIAC FAR → MW edge
FAR_RADIUS_FRAC = 0.42  # before MW_STAGE_FRAC 0.52
MW_EDGE_NOTE = "Milky Way edge sits outward of all zodiac FAR rings"

EPS = math.radians(23.439291)  # obliquity J2000


def ecliptic_to_radec(lon_deg: float, lat_deg: float = 0.0) -> tuple[float, float]:
    β = math.radians(lat_deg)
    λ = math.radians(lon_deg)
    ra = math.atan2(
        math.sin(λ) * math.cos(EPS) - math.tan(β) * math.sin(EPS),
        math.cos(λ),
    )
    dec = math.asin(
        math.sin(β) * math.cos(EPS) + math.cos(β) * math.sin(EPS) * math.sin(λ)
    )
    return (math.degrees(ra) % 360.0, math.degrees(dec))


WESTERN = [
    ("Aries", "♈", 15),
    ("Taurus", "♉", 45),
    ("Gemini", "♊", 75),
    ("Cancer", "♋", 105),
    ("Leo", "♌", 135),
    ("Virgo", "♍", 165),
    ("Libra", "♎", 195),
    ("Scorpio", "♏", 225),
    ("Sagittarius", "♐", 255),
    ("Capricorn", "♑", 285),
    ("Aquarius", "♒", 315),
    ("Pisces", "♓", 345),
]

# Chinese 12 — animal + earth branch + approx solar-term ecliptic mid (deg)
CHINESE_12 = [
    ("Rat", "鼠", "子", 262.5),
    ("Ox", "牛", "丑", 292.5),
    ("Tiger", "虎", "寅", 322.5),
    ("Rabbit", "兔", "卯", 352.5),
    ("Dragon", "龍", "辰", 22.5),
    ("Snake", "蛇", "巳", 52.5),
    ("Horse", "馬", "午", 82.5),
    ("Goat", "羊", "未", 112.5),
    ("Monkey", "猴", "申", 142.5),
    ("Rooster", "雞", "酉", 172.5),
    ("Dog", "狗", "戌", 202.5),
    ("Pig", "豬", "亥", 232.5),
]

# Chinese 28 xiù — name, pinyin, approx ecliptic lon (traditional equal-space model from 0°)
XIU = [
    "角 Jiaǒ", "亢 Kàng", "氐 Dī", "房 Fáng", "心 Xīn", "尾 Wěi", "箕 Jī",
    "斗 Dǒu", "牛 Niú", "女 Nǚ", "虛 Xū", "危 Wēi", "室 Shì", "壁 Bì",
    "奎 Kuí", "婁 Lóu", "胃 Wèi", "昴 Mǎo", "畢 Bì", "觜 Zī", "參 Shēn",
    "井 Jǐng", "鬼 Guǐ", "柳 Liǔ", "星 Xīng", "張 Zhāng", "翼 Yì", "軫 Zhěn",
]

# Vedic 27 nakṣatra (Ashvini → Revati), equal 360/27
NAKSHATRA = [
    "Ashvini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
    "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
    "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
    "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
    "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
]

# Arabic 28 manāzil (common sequence)
MANAZIL = [
    "Ash-Sharatan", "Al-Butain", "Ath-Thurayya", "Ad-Dabaran", "Al-Haqah",
    "Al-Hanaah", "Ad-Dhira", "An-Nathrah", "At-Tarf", "Al-Jabhah",
    "Az-Zubrah", "As-Sarfah", "Al-Awwa", "As-Simak", "Al-Ghafr",
    "Az-Zubana", "Al-Iklil", "Al-Qalb", "Ash-Shawlah", "An-Naaim",
    "Al-Baldah", "Sa'd ad-Dabih", "Sa'd Bula", "Sa'd as-Suud", "Sa'd al-Akhbiyah",
    "Al-Fargh al-Muqdim", "Al-Fargh al-Muakhir", "Batn al-Hut",
]

# Egyptian 36 decans — numbered sectors (names abbreviated / traditional stubs)
DECANS = [f"Decan {i + 1:02d}" for i in range(36)]

MAYA_20 = [
    "Imix", "Ik'", "Ak'b'al", "K'an", "Chikchan", "Kimi", "Manik'", "Lamat",
    "Muluk", "Ok", "Chuwen", "Eb'", "B'en", "Ix", "Men", "Kib'",
    "Kab'an", "Etz'nab'", "Kawak", "Ajaw",
]

AZTEC_20 = [
    "Cipactli", "Ehecatl", "Calli", "Cuetzpalin", "Coatl", "Miquiztli", "Mazatl",
    "Tochtli", "Atl", "Itzcuintli", "Ozomahtli", "Malinalli", "Acatl", "Ocelotl",
    "Cuauhtli", "Cozcacuauhtli", "Ollin", "Tecpatl", "Quiahuitl", "Xochitl",
]


def sector_centers(n: int, start: float = 0.0) -> list[float]:
    step = 360.0 / n
    return [(start + step * i + step / 2.0) % 360.0 for i in range(n)]


def feat_point(lon_e: float, props: dict, far_lat: float = 0.0) -> dict:
    ra, dec = ecliptic_to_radec(lon_e, far_lat)
    props = {
        **props,
        "ecliptic_lon": round(lon_e, 3),
        "ra_deg": round(ra, 4),
        "dec_deg": round(dec, 4),
        "far_radius_frac": FAR_RADIUS_FRAC,
        "field": "FAR",
        "layer": "zodiac-far-anchors",
        "law": "FAR free anchor · locks orrery↔starfield · before MW edge",
    }
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(ra, 4), round(dec, 4)]},
        "properties": props,
    }


def feat_line(a_lon: float, b_lon: float, props: dict, lat: float = 0.0) -> dict:
    ra1, dec1 = ecliptic_to_radec(a_lon, lat)
    ra2, dec2 = ecliptic_to_radec(b_lon, lat)
    # unwrap RA jump for short arcs
    if abs(ra2 - ra1) > 180:
        if ra2 > ra1:
            ra1 += 360
        else:
            ra2 += 360
    props = {
        **props,
        "far_radius_frac": FAR_RADIUS_FRAC,
        "field": "FAR",
        "layer": "zodiac-far-anchors",
    }
    return {
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [
                [round(ra1 % 360, 4), round(dec1, 4)],
                [round(ra2 % 360, 4), round(dec2, 4)],
            ],
        },
        "properties": props,
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []
    systems_meta: dict[str, int] = {}

    # ── continuum marker ──
    features.append({
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [266.4, -29.0]},  # near galactic center sky
        "properties": {
            "id": "zodiac-far:continuum",
            "kind": "zodiac-continuum",
            "name": "FAR zodiac ring",
            "label": "orrery → constellations → ZODIAC FAR → MW edge",
            "stack": [
                "orrery (☉☽ planets)",
                "constellations (seasonal · follow sun/moon)",
                "zodiac FAR free anchors (this plate)",
                "Milky Way edge",
            ],
            "far_radius_frac": FAR_RADIUS_FRAC,
            "mw_edge_note": MW_EDGE_NOTE,
            "field": "FAR",
            "layer": "zodiac-far-anchors",
        },
    })

    # ── Western tropical 12 ──
    west_ids: list[tuple[str, float]] = []
    for i, (name, glyph, lon0) in enumerate(WESTERN):
        pid = f"zodiac:western:{name.lower()}"
        west_ids.append((pid, lon0))
        features.append(feat_point(lon0, {
            "id": pid,
            "kind": "zodiac-sign",
            "system": "western-tropical",
            "tradition": "Babylonian→Hellenistic",
            "name": name,
            "glyph": glyph,
            "roster_cue": f"west #{i:02d}",
            "sector_deg": 30,
            "tri_mode": "far-anchor",
            "anchors": "starfield+orrery",
        }))
        # spoke to Sol (ecliptic ☉ nest at λ of sign — conceptual orrery lock)
        features.append(feat_line(lon0, lon0, {
            "id": f"anchor:orrery-sun:{name.lower()}",
            "kind": "zodiac-orrery-spoke",
            "system": "western-tropical",
            "name": f"☉ → {name}",
            "tri_mode": "orrery→zodiac",
            "from": "orrery-sun",
            "to": pid,
            # degenerate line at same λ with tiny β offset encoded via second point slightly off
        }, lat=0.0))
    # Fix orrery spokes: Sol at ecliptic center isn't a sky point — use λ with β=+8 as "orrery side"
    # Replace last 12 degenerate spokes properly
    features = [f for f in features if (f.get("properties") or {}).get("kind") != "zodiac-orrery-spoke"]
    for i, (name, glyph, lon0) in enumerate(WESTERN):
        ra_z, dec_z = ecliptic_to_radec(lon0, 0.0)
        ra_o, dec_o = ecliptic_to_radec(lon0, 8.0)  # orrery-ward offset toward ecliptic pole side
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(ra_o, 4), round(dec_o, 4)],
                    [round(ra_z, 4), round(dec_z, 4)],
                ],
            },
            "properties": {
                "id": f"anchor:orrery-sun:{name.lower()}",
                "kind": "zodiac-orrery-spoke",
                "system": "western-tropical",
                "name": f"orrery → {glyph} {name}",
                "tri_mode": "orrery→zodiac",
                "from": "orrery",
                "to": f"zodiac:western:{name.lower()}",
                "ecliptic_lon": lon0,
                "far_radius_frac": FAR_RADIUS_FRAC,
                "field": "FAR",
                "layer": "zodiac-far-anchors",
                "law": "solar orrery locks to FAR zodiac · zodiac locks starfield",
            },
        })
    # Western belt ring (adjacent sign centers along ecliptic)
    for i in range(12):
        a = WESTERN[i][2]
        b = WESTERN[(i + 1) % 12][2]
        features.append(feat_line(a, b, {
            "id": f"belt:western:{i}",
            "kind": "zodiac-belt",
            "system": "western-tropical",
            "name": f"{WESTERN[i][0]} → {WESTERN[(i + 1) % 12][0]}",
            "tri_mode": "far-belt",
        }))
    systems_meta["western-tropical"] = 12

    # Starfield lock: each western sign → MW galactic-centerward marker (FAR→edge)
    gc_ra, gc_dec = 266.405, -28.936
    for name, glyph, lon0 in WESTERN:
        ra, dec = ecliptic_to_radec(lon0, 0.0)
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(ra, 4), round(dec, 4)],
                    [gc_ra, gc_dec],
                ],
            },
            "properties": {
                "id": f"anchor:starfield:{name.lower()}",
                "kind": "zodiac-starfield-spoke",
                "system": "western-tropical",
                "name": f"{name} → MW edge lock",
                "tri_mode": "zodiac→starfield",
                "to": "milky-way-edge",
                "far_radius_frac": FAR_RADIUS_FRAC,
                "field": "FAR",
                "layer": "zodiac-far-anchors",
                "law": "FAR zodiac anchors starfield before MW edge",
            },
        })

    # ── Chinese 12 animals ──
    for i, (en, han, branch, lon0) in enumerate(CHINESE_12):
        features.append(feat_point(lon0, {
            "id": f"zodiac:chinese12:{en.lower()}",
            "kind": "zodiac-sign",
            "system": "chinese-12",
            "tradition": "East Asian · 十二生肖",
            "name": en,
            "hanzi": han,
            "branch": branch,
            "roster_cue": f"cn12 #{i:02d}",
            "sector_deg": 30,
            "tri_mode": "far-anchor",
            "anchors": "starfield+orrery",
        }, far_lat=3.0))
    systems_meta["chinese-12"] = 12

    # ── Chinese 28 xiù ──
    for i, (lon, label) in enumerate(zip(sector_centers(28), XIU)):
        features.append(feat_point(lon, {
            "id": f"zodiac:xiu:{i:02d}",
            "kind": "zodiac-mansion",
            "system": "chinese-28-xiu",
            "tradition": "二十八宿 · lunar lodges",
            "name": label,
            "roster_cue": f"xiu #{i:02d}",
            "sector_deg": round(360 / 28, 3),
            "tri_mode": "far-anchor-moon",
            "anchors": "moon+starfield",
        }, far_lat=-2.0))
    systems_meta["chinese-28-xiu"] = 28

    # ── Vedic 27 nakṣatra ──
    for i, (lon, name) in enumerate(zip(sector_centers(27), NAKSHATRA)):
        features.append(feat_point(lon, {
            "id": f"zodiac:nakshatra:{i:02d}",
            "kind": "zodiac-mansion",
            "system": "vedic-27-nakshatra",
            "tradition": "Jyotish · lunar mansions",
            "name": name,
            "roster_cue": f"nak #{i:02d}",
            "sector_deg": round(360 / 27, 3),
            "tri_mode": "far-anchor-moon",
            "anchors": "moon+starfield",
        }, far_lat=2.5))
    systems_meta["vedic-27-nakshatra"] = 27

    # Moon orrery spokes → every 3rd nakshatra (sample lock without flooding)
    for i in range(0, 27, 3):
        lon = sector_centers(27)[i]
        ra_z, dec_z = ecliptic_to_radec(lon, 2.5)
        ra_m, dec_m = ecliptic_to_radec(lon, -6.0)
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(ra_m, 4), round(dec_m, 4)],
                    [round(ra_z, 4), round(dec_z, 4)],
                ],
            },
            "properties": {
                "id": f"anchor:orrery-moon:nak-{i:02d}",
                "kind": "zodiac-orrery-spoke",
                "system": "vedic-27-nakshatra",
                "name": f"☽ → {NAKSHATRA[i]}",
                "tri_mode": "orrery-moon→zodiac",
                "field": "FAR",
                "layer": "zodiac-far-anchors",
                "far_radius_frac": FAR_RADIUS_FRAC,
            },
        })

    # ── Arabic 28 manāzil ──
    for i, (lon, name) in enumerate(zip(sector_centers(28), MANAZIL)):
        features.append(feat_point(lon, {
            "id": f"zodiac:manazil:{i:02d}",
            "kind": "zodiac-mansion",
            "system": "arabic-28-manazil",
            "tradition": "منازل القمر · lunar stations",
            "name": name,
            "roster_cue": f"manzil #{i:02d}",
            "sector_deg": round(360 / 28, 3),
            "tri_mode": "far-anchor-moon",
            "anchors": "moon+starfield",
        }, far_lat=-3.5))
    systems_meta["arabic-28-manazil"] = 28

    # ── Egyptian 36 decans ──
    for i, (lon, name) in enumerate(zip(sector_centers(36), DECANS)):
        features.append(feat_point(lon, {
            "id": f"zodiac:decan:{i:02d}",
            "kind": "zodiac-decan",
            "system": "egyptian-36-decans",
            "tradition": "Egyptian stellar decans · 10°",
            "name": name,
            "roster_cue": f"decan #{i:02d}",
            "sector_deg": 10,
            "tri_mode": "far-anchor",
            "anchors": "starfield",
        }, far_lat=4.5))
    systems_meta["egyptian-36-decans"] = 36

    # ── Maya 20 (free FAR ring — calendar anchors, equal ecliptic map) ──
    for i, (lon, name) in enumerate(zip(sector_centers(20), MAYA_20)):
        features.append(feat_point(lon, {
            "id": f"zodiac:maya:{name.lower()}",
            "kind": "zodiac-day-sign",
            "system": "maya-tzolkin-20",
            "tradition": "Maya Tzolk'in day signs",
            "name": name,
            "roster_cue": f"maya #{i:02d}",
            "sector_deg": 18,
            "tri_mode": "far-anchor-free",
            "anchors": "calendar+starfield",
        }, far_lat=-5.0))
    systems_meta["maya-tzolkin-20"] = 20

    # ── Aztec 20 ──
    for i, (lon, name) in enumerate(zip(sector_centers(20, start=9.0), AZTEC_20)):
        features.append(feat_point(lon, {
            "id": f"zodiac:aztec:{name.lower()}",
            "kind": "zodiac-day-sign",
            "system": "aztec-tonalpohualli-20",
            "tradition": "Aztec Tōnalpōhualli day signs",
            "name": name,
            "roster_cue": f"aztec #{i:02d}",
            "sector_deg": 18,
            "tri_mode": "far-anchor-free",
            "anchors": "calendar+starfield",
        }, far_lat=5.5))
    systems_meta["aztec-tonalpohualli-20"] = 20

    # Cross-tradition tri: Western sign ↔ Chinese animal at nearest λ
    for name, glyph, lon_w in WESTERN:
        best = min(CHINESE_12, key=lambda c: min(abs(c[3] - lon_w), 360 - abs(c[3] - lon_w)))
        features.append(feat_line(lon_w, best[3], {
            "id": f"cross:west-cn:{name.lower()}-{best[0].lower()}",
            "kind": "zodiac-cross-tri",
            "system": "cross-tradition",
            "name": f"{name} ↔ {best[0]}",
            "tri_mode": "tradition-bridge",
            "law": "FAR free anchors triangulate across traditions",
        }, lat=1.0))

    fc = {
        "type": "FeatureCollection",
        "name": "zodiac-far-anchors",
        "properties": {
            "kind": "zodiac-far-anchors",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Zodiac FAR free anchors · lock orrery↔starfield · before MW edge",
            "continuum": {
                "near": "constellations (season/day · follow ☉☽)",
                "far": "zodiac systems (free anchors)",
                "edge": "Milky Way",
                "far_radius_frac": FAR_RADIUS_FRAC,
            },
            "systems": systems_meta,
            "coord_law": "coordinates=[RA_deg,Dec_deg] from ecliptic λ · FAR β offsets separate rings",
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
        "systems": systems_meta,
        "counts": {"features": len(features), **kinds},
        "far_radius_frac": FAR_RADIUS_FRAC,
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))
    print("→", OUT)


if __name__ == "__main__":
    main()

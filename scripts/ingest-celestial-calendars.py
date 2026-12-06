#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
CELESTIAL CALENDARS — lunar · solar · sidereal almanac for all time.

Next after Luna celestial mirror:
  Astral navigation + planning + ALMANAC for all time via stars & moon phases.

Families:
  SOLAR  — tropical year · equinox · solstice · civil Gregorian/Julian
  LUNAR  — synodic month · phases · Islamic · Hebrew · lunar mansions
  CELESTIAL — sidereal / zodiac · Chinese sexagenary · Maya · Polynesian star time

Ties: ☾ mirror · lunar-distance remote time · Greenwich · Nautical Almanac.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
REAL.mkdir(parents=True, exist_ok=True)
OUT = REAL / "celestial-calendars.geojson"
META = REAL / "celestial-calendars-ingest.json"

# Approximate tropical-year markers for "now" epoch (UTC) — teaching anchors.
# Exact equinox/solstice drift yearly; GIS pins are cultural/observational seats.


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(lon, 5), round(lat, 5)]},
        "properties": {**props, "layer": "celestial-calendars"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [[round(a, 5), round(b, 5)] for a, b in coords],
        },
        "properties": {**props, "layer": "celestial-calendars"},
    }


def circle_ring(lat0: float, lon0: float, radius_km: float, n: int = 64) -> list[list[float]]:
    """Approx small circle around lat0/lon0 (for calendar belt rings)."""
    R = 6371.0088
    out = []
    for i in range(n + 1):
        br = 2 * math.pi * i / n
        d = radius_km / R
        p1 = math.radians(lat0)
        l1 = math.radians(lon0)
        p2 = math.asin(
            math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(br)
        )
        l2 = l1 + math.atan2(
            math.sin(br) * math.sin(d) * math.cos(p1),
            math.cos(d) - math.sin(p1) * math.sin(p2),
        )
        out.append([math.degrees(l2), math.degrees(p2)])
    return out


def main() -> None:
    now = datetime.now(timezone.utc)
    ts = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ── Continuum doctrine ─────────────────────────────────────────
    features.append(
        pt(
            0.0,
            0.0,
            {
                "id": "cal-almanac-law",
                "name": "ALMANAC · lunar · solar · celestial",
                "kind": "calendar-law",
                "family": "continuum",
                "law": "stars + moon phases → almanac for all time · astral nav · plan · remote time",
                "families": ["solar", "lunar", "celestial"],
                "ties": [
                    "luna-celestial-mirror",
                    "zodiac-far-anchors",
                    "solar-celestial-triad",
                    "constellations-myth",
                ],
                "color": "#ffffff",
            },
        )
    )

    # ── SOLAR calendar seats ───────────────────────────────────────
    solar = [
        (-1.8262, 51.1789, "Stonehenge · solstice axis", "solar-observatory", "tropical year · midsummer sunrise"),
        (-88.5678, 20.6843, "Chichén Itzá · Kukulkán equinox", "solar-observatory", "serpent descent · equinox"),
        (31.1342, 29.9792, "Giza · solar / stellar alignments", "solar-observatory", "civil + stellar clock in stone"),
        (-0.0015, 51.4769, "Greenwich · civil solar day", "solar-civil", "mean solar time · GMT · calendar epoch"),
        (12.4964, 41.9028, "Rome · Julian / Gregorian reform", "solar-civil", "calendar reform seats"),
        (139.6917, 35.6895, "Tokyo · modern civil solar", "solar-civil", "metropolis on Gregorian solar year"),
        (0.0, 23.437, "Tropic of Cancer · solar limit", "solar-belt", "Sun zenith June solstice"),
        (0.0, -23.437, "Tropic of Capricorn · solar limit", "solar-belt", "Sun zenith December solstice"),
        (0.0, 66.563, "Arctic Circle · polar day/night", "solar-belt", "solar calendar extreme"),
        (0.0, -66.563, "Antarctic Circle · polar day/night", "solar-belt", "solar calendar extreme"),
    ]
    for lon, lat, name, kind, note in solar:
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": f"cal-{kind}-{abs(hash(name)) % 10**6}",
                    "name": name,
                    "kind": kind,
                    "family": "solar",
                    "note": note,
                    "color": "#f5c542",
                },
            )
        )

    # Solar year path (equinox–solstice teaching meridian strip)
    features.append(
        line(
            [[0.0, -66.563], [0.0, -23.437], [0.0, 0.0], [0.0, 23.437], [0.0, 66.563]],
            {
                "id": "cal-solar-year-meridian",
                "name": "Solar year · tropics · polar circles",
                "kind": "solar-year-path",
                "family": "solar",
                "note": "Tropical year geometry on Earth — almanac skeleton",
                "color": "#f5c542",
            },
        )
    )

    # ── LUNAR calendar seats ───────────────────────────────────────
    lunar = [
        (39.8262, 21.4225, "Mecca · Islamic lunar Hijri", "lunar-calendar", "pure lunar year · months by crescent"),
        (35.2137, 31.7683, "Jerusalem · Hebrew lunisolar", "lunar-calendar", "months by moon · years by sun"),
        (116.4074, 39.9042, "Beijing · Chinese lunisolar", "lunar-calendar", "sexagenary · new moon months"),
        (77.2090, 28.6139, "Delhi · Vedic / Panchang lunar", "lunar-calendar", "tithi · nakshatra · lunisolar"),
        (-90.0622, 15.5010, "Tikal · Maya lunar tables", "lunar-calendar", "Long Count · eclipse tables"),
        (-0.0015, 51.4778, "Greenwich · Nautical Almanac lunar", "lunar-almanac", "lunar distances · remote time at sea"),
        (-84.5431, 42.6890, "Lansing · ☾ phase observer", "lunar-observer", "live moonPhase · mirror seat", True),
    ]
    for row in lunar:
        lon, lat, name, kind, note = row[:5]
        scrub = row[5] if len(row) > 5 else False
        props = {
            "id": f"cal-{kind}-{abs(hash(name)) % 10**6}",
            "name": name,
            "kind": kind,
            "family": "lunar",
            "note": note,
            "color": "#c0c8d4",
        }
        if scrub:
            props["home_scrubbed"] = True
        features.append(pt(lon, lat, props))

    # Eight named phases as a ring around Greenwich (teaching — not sky positions)
    phase_names = [
        ("new", "🌑"),
        ("waxing crescent", "🌒"),
        ("first quarter", "🌓"),
        ("waxing gibbous", "🌔"),
        ("full", "🌕"),
        ("waning gibbous", "🌖"),
        ("last quarter", "🌗"),
        ("waning crescent", "🌘"),
    ]
    for i, (pname, emo) in enumerate(phase_names):
        ang = 2 * math.pi * i / 8
        # small ring ~120 km around Greenwich
        lat0, lon0 = 51.4769, -0.0015
        d = 120 / 6371.0088
        p1 = math.radians(lat0)
        l1 = math.radians(lon0)
        p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(ang))
        l2 = l1 + math.atan2(
            math.sin(ang) * math.sin(d) * math.cos(p1),
            math.cos(d) - math.sin(p1) * math.sin(p2),
        )
        features.append(
            pt(
                math.degrees(l2),
                math.degrees(p2),
                {
                    "id": f"cal-phase-{i}",
                    "name": f"{emo} {pname}",
                    "kind": "lunar-phase",
                    "family": "lunar",
                    "phase": pname,
                    "emoji": emo,
                    "synodic_frac": i / 8,
                    "note": "Synodic phase station · almanac moon",
                    "color": "#7fdbff",
                },
            )
        )

    # ── CELESTIAL / sidereal calendar seats ────────────────────────
    celestial = [
        (31.2001, 30.0444, "Alexandria · sidereal / Ptolemy", "celestial-calendar", "Almagest · star clock · precession"),
        (78.9629, 20.5937, "India · nakshatra celestial", "celestial-calendar", "27–28 lunar mansions on ecliptic"),
        (104.1954, 35.8617, "China · 二十八宿 mansions", "celestial-calendar", "equatorial mansions · sexagenary years"),
        (-89.1178, 20.6296, "Uxmal · Maya celestial", "celestial-calendar", "Venus · zenith · star time"),
        (-149.5665, -17.5516, "Tahiti · Polynesian star calendar", "celestial-calendar", "star paths · season · voyage timing"),
        (-156.3319, 20.7984, "Hawaiʻi · star compass seat", "celestial-calendar", "astral navigation · wayfinding almanac"),
        (24.4539, 54.3773, "Abu Dhabi · Arabic lunar mansions", "celestial-calendar", "manāzil · desert star calendar"),
    ]
    for lon, lat, name, kind, note in celestial:
        features.append(
            pt(
                lon,
                lat,
                {
                    "id": f"cal-{kind}-{abs(hash(name)) % 10**6}",
                    "name": name,
                    "kind": kind,
                    "family": "celestial",
                    "note": note,
                    "color": "#a8c8ff",
                },
            )
        )

    # Astral-nav almanac arc: Greenwich → Cape → Polynesia (remote time + stars)
    features.append(
        line(
            [[-0.0015, 51.4769], [18.4241, -33.9249], [77.5, -20.0], [151.2, -33.87], [-149.57, -17.55]],
            {
                "id": "cal-astral-nav-arc",
                "name": "Astral navigation · almanac sea arc",
                "kind": "astral-nav-path",
                "family": "celestial",
                "note": "Stars + lunar distances + chronometer — plan voyages across time",
                "color": "#58a6ff",
            },
        )
    )

    # Zodiac belt hint (ecliptic teaching line through tropics)
    features.append(
        line(
            [[-180, 0], [-90, 23.4], [0, 0], [90, -23.4], [180, 0]],
            {
                "id": "cal-ecliptic-belt",
                "name": "Ecliptic belt · solar+zodiac year",
                "kind": "celestial-belt",
                "family": "celestial",
                "note": "Where solar tropical year meets celestial zodiac",
                "color": "#f2c85a",
            },
        )
    )

    fc = {
        "type": "FeatureCollection",
        "name": "celestial-calendars",
        "meta": {
            "ts": ts,
            "principle": "Lunar · solar · celestial calendars = almanac for all time",
            "feature_count": len(features),
            "live": "src/client/globe/celestial-calendars.ts moonPhase + tropical markers",
            "ties": [
                "luna-celestial-mirror",
                "zodiac-far-anchors",
                "solar-celestial-triad",
            ],
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":")))
    META.write_text(
        json.dumps(
            {
                "ts": ts,
                "wave": "celestial-calendars-almanac",
                "out": str(OUT.relative_to(ROOT)),
                "features": len(features),
                "families": {
                    "solar": sum(1 for f in features if f["properties"].get("family") == "solar"),
                    "lunar": sum(1 for f in features if f["properties"].get("family") == "lunar"),
                    "celestial": sum(
                        1 for f in features if f["properties"].get("family") == "celestial"
                    ),
                },
                "law": "astral nav + moon phases + solar year = almanac for all time",
            },
            indent=2,
        )
        + "\n"
    )
    print(f"[celestial-calendars] {len(features)} feats → {OUT}")


if __name__ == "__main__":
    main()

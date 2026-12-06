#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
LUNA CELESTIAL MIRROR + SEA NAVIGATION / REMOTE TIMEKEEPING.

Law:
  ☉ illuminates → ⊕ Earth sees → ☾ Luna mirrors (Ptolemy · old mathematicians).
  MW galaxy crescent COUNTER-IMPOSES Luna's lit limb.
  Far-universe rings ALIGN with Luna lit (Sun chain).
  Sea lunar-distance method = mankind's invention of remote timekeeping
  (longitude at sea before / beside the chronometer).

Crescents catalogued:
  · orrery Luna phase bite
  · MW disk limb (galaxy paint)
  · universe/CMB echo limb
  · Fertile Crescent (Earth cultural analog — human-ages)
  · lunar-distance arc Greenwich↔sea
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
REAL.mkdir(parents=True, exist_ok=True)
OUT = REAL / "luna-celestial-mirror.geojson"
META = REAL / "luna-celestial-mirror-ingest.json"


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {**props, "layer": "luna-celestial-mirror"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {**props, "layer": "luna-celestial-mirror"},
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ── Mirror chain seats ─────────────────────────────────────────
    features.append(
        pt(
            31.2,
            30.0,
            {
                "id": "luna-ptolemy-alexandria",
                "name": "Ptolemy · Alexandria",
                "kind": "luna-mirror-math",
                "seat": "luna",
                "note": "Almagest · lunar theory · epicycle mirror of heaven",
                "color": "#c0c8d4",
            },
        )
    )
    features.append(
        pt(
            -0.0015,
            51.4769,
            {
                "id": "luna-greenwich",
                "name": "Greenwich · Prime Meridian",
                "kind": "luna-remote-time",
                "seat": "earth-sea",
                "note": "Longitude zero · remote time reference · lunar tables home",
                "color": "#f2c85a",
            },
        )
    )
    features.append(
        pt(
            -0.0015,
            51.4778,
            {
                "id": "luna-royal-observatory",
                "name": "Royal Observatory · lunar distances",
                "kind": "luna-remote-time",
                "seat": "earth-sea",
                "note": "Nautical Almanac · lunar-distance longitude at sea",
                "color": "#7fdbff",
            },
        )
    )
    features.append(
        pt(
            -2.9916,
            53.4084,
            {
                "id": "luna-harrison-liverpool",
                "name": "Harrison chronometer lineage · sea clock",
                "kind": "luna-remote-time",
                "seat": "earth-sea",
                "note": "Board of Longitude · H4 completes remote time by clock; lunar distance was the sky method",
                "color": "#e67e22",
            },
        )
    )
    features.append(
        pt(
            18.4241,
            -33.9249,
            {
                "id": "luna-cape-sea-route",
                "name": "Cape sea route · longitude ordeal",
                "kind": "luna-sea-nav",
                "seat": "earth-sea",
                "note": "Where remote timekeeping mattered — longitude or wreck",
                "color": "#3498db",
            },
        )
    )
    features.append(
        pt(
            -157.8583,
            21.3069,
            {
                "id": "luna-polynesian-star-nav",
                "name": "Polynesian star · ocean wayfinding",
                "kind": "luna-sea-nav",
                "seat": "earth-sea",
                "note": "Parallel tradition — sky as clock and compass on open sea",
                "color": "#1abc9c",
            },
        )
    )
    features.append(
        pt(
            -84.5431,
            42.6890,
            {
                "id": "luna-mirror-home",
                "name": "Lansing · ☾ mirrors here",
                "kind": "luna-mirror-observer",
                "seat": "luna",
                "note": "Observer seat · ☉→⊕→☾ · same phase drives MW counter-impose",
                "color": "#c0c8d4",
                "home_scrubbed": True,
            },
        )
    )

    # Fertile Crescent tip — Earth cultural crescent (already in human-ages; pin the law)
    features.append(
        pt(
            44.0,
            33.0,
            {
                "id": "luna-fertile-crescent-echo",
                "name": "Fertile Crescent · Earth echo",
                "kind": "luna-earth-crescent",
                "seat": "earth-sea",
                "note": "Land crescent · lunar calendars · agriculture timed by ☾",
                "color": "#e67e22",
            },
        )
    )

    # Lunar-distance arc: Greenwich → mid-Atlantic (teaching ray)
    features.append(
        line(
            [[-0.0015, 51.4769], [-30.0, 35.0], [-60.0, 20.0]],
            {
                "id": "luna-distance-sea-arc",
                "name": "Lunar-distance sea arc · remote time",
                "kind": "luna-remote-time-path",
                "seat": "earth-sea",
                "note": "Angle Moon–star from deck → UTC from tables → longitude = remote timekeeping",
                "color": "#7fdbff",
            },
        )
    )

    # Continuum doctrine pin (null for globe)
    features.append(
        pt(
            0.0,
            0.0,
            {
                "id": "luna-mirror-law",
                "name": "☾ CELESTIAL MIRROR LAW",
                "kind": "luna-mirror-law",
                "seat": "luna",
                "law": "☉→⊕→☾ mirror · MW COUNTER-IMPOSES · universe ALIGNS · sea lunar-distance = remote time",
                "crescents": [
                    "orrery Luna phase bite",
                    "MW galaxy limb (counter)",
                    "universe/CMB echo (align)",
                    "Fertile Crescent (Earth culture)",
                    "lunar-distance sea arc",
                ],
                "color": "#ffffff",
            },
        )
    )

    fc = {
        "type": "FeatureCollection",
        "name": "luna-celestial-mirror",
        "meta": {
            "ts": now,
            "principle": "Luna celestial mirror · Ptolemy · sea remote timekeeping",
            "feature_count": len(features),
            "impose": "MW counter · universe align",
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":")))
    META.write_text(
        json.dumps(
            {
                "ts": now,
                "wave": "luna-celestial-mirror",
                "out": str(OUT.relative_to(ROOT)),
                "features": len(features),
                "law": "☉→⊕→☾ · MW counter-impose · sea lunar-distance = remote time",
            },
            indent=2,
        )
        + "\n"
    )
    print(f"[luna-mirror] {len(features)} feats → {OUT}")


if __name__ == "__main__":
    main()

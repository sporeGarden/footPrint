#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
ONE WATER CYCLE — sea ↔ cloud ↔ rain ↔ geyser ↔ vent · ionosphere · SETI ear.

Law: hot springs and marine vents are ONE water. Follow the sea into the geysers
via clouds and rain. Open meteorology drinks troposphere (Open-Meteo) AND the
ionosphere satellites enter (NOAA SWPC). SETI@home / SETI Institute = listening
outward from the same wet Earth.

Depends on: hydrothermal-earth.geojson (vents · springs) · live-rivers (GOES/SWPC)
"""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "one-water-cycle.geojson"
META = REAL / "one-water-cycle-ingest.json"
HYDRO_IN = REAL / "hydrothermal-earth.geojson"
UA = "FootPrintGaia/1.0 (one-water-cycle; https://primals.eco; water-lock local)"


def get_json(url: str, timeout: float = 20.0) -> dict | list | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except Exception as e:  # noqa: BLE001
        print(f"  FAIL {url}: {e}")
        return None


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {**props, "layer": "one-water-cycle"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {**props, "layer": "one-water-cycle"},
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ── Continuum ──────────────────────────────────────────────────────────
    features.append(
        pt(
            0.0,
            0.0,
            {
                "id": "water:continuum",
                "kind": "one-water-continuum",
                "name": "ONE WATER",
                "family": "continuum",
                "featured": True,
                "law": "sea ↔ vapor ↔ cloud ↔ rain ↔ aquifer ↔ geyser ↔ vent — one molecule cycle",
                "note": "Marine vents and Yellowstone springs are the same water story — different doors.",
            },
        )
    )

    # ── Live open meteorology (troposphere + marine) ───────────────────────
    print("Open-Meteo Yellowstone…")
    ynp = get_json(
        "https://api.open-meteo.com/v1/forecast?"
        "latitude=44.46&longitude=-110.83"
        "&current=temperature_2m,precipitation,cloud_cover,relative_humidity_2m,weather_code,wind_speed_10m"
    )
    print("Open-Meteo marine Lost City…")
    lost_marine = get_json(
        "https://marine-api.open-meteo.com/v1/marine?"
        "latitude=30.12&longitude=-42.12"
        "&current=wave_height,sea_surface_temperature"
    )
    print("Open-Meteo marine Mariana surface…")
    mariana_marine = get_json(
        "https://marine-api.open-meteo.com/v1/marine?"
        "latitude=18.0&longitude=144.0"
        "&current=wave_height,sea_surface_temperature"
    )
    print("Open-Meteo rain gate · Pacific mid…")
    pacific_air = get_json(
        "https://api.open-meteo.com/v1/forecast?"
        "latitude=20.0&longitude=-140.0"
        "&current=temperature_2m,precipitation,cloud_cover,relative_humidity_2m,weather_code"
    )

    # ── Ionosphere / space weather (satellites enter this) ─────────────────
    print("NOAA SWPC scales…")
    scales = get_json("https://services.swpc.noaa.gov/products/noaa-scales.json")
    print("NOAA SWPC Kp…")
    kp = get_json("https://services.swpc.noaa.gov/json/planetary_k_index_1m.json")
    print("GOES X-rays…")
    xrays = get_json("https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json")

    kp_now = None
    if isinstance(kp, list) and kp:
        last = kp[-1]
        kp_now = last.get("kp_index") or last.get("kp")
    scale0 = scales.get("0") if isinstance(scales, dict) else None
    xray_last = xrays[-1] if isinstance(xrays, list) and xrays else None

    # ── Cycle nodes ────────────────────────────────────────────────────────
    # Sea door — vents
    features.append(
        pt(
            -42.12,
            30.12,
            {
                "id": "water:vent:lost-city",
                "kind": "marine-vent",
                "name": "Lost City · Atlantis Massif",
                "family": "sea-door",
                "featured": True,
                "pairs_with": "hydrothermal-earth",
                "note": "Abyssal hydrothermal — seawater into rock into vent fluid. SEA DOOR of one water.",
                "marine": (lost_marine or {}).get("current") if isinstance(lost_marine, dict) else None,
                "feed_url": "https://marine-api.open-meteo.com/v1/marine?latitude=30.12&longitude=-42.12&current=wave_height,sea_surface_temperature",
            },
        )
    )
    features.append(
        pt(
            144.0,
            18.0,
            {
                "id": "water:vent:mariana",
                "kind": "marine-vent",
                "name": "Mariana back-arc vents",
                "family": "sea-door",
                "featured": True,
                "pairs_with": "hydrothermal-earth",
                "note": "Pacific trench door — deepest neighbor water.",
                "marine": (mariana_marine or {}).get("current") if isinstance(mariana_marine, dict) else None,
                "feed_url": "https://marine-api.open-meteo.com/v1/marine?latitude=18.0&longitude=144.0&current=wave_height,sea_surface_temperature",
            },
        )
    )
    features.append(
        pt(
            -129.098,
            47.949,
            {
                "id": "water:vent:endeavour",
                "kind": "marine-vent",
                "name": "Endeavour · Juan de Fuca",
                "family": "sea-door",
                "note": "NE Pacific vent — same ocean that rains on Cascades & Yellowstone weather.",
                "pairs_with": "hydrothermal-earth",
            },
        )
    )

    # Ocean surface / evaporation gate
    features.append(
        pt(
            -140.0,
            20.0,
            {
                "id": "water:evap:pacific",
                "kind": "evaporation-gate",
                "name": "Pacific evaporation gate",
                "family": "vapor",
                "featured": True,
                "note": "Sea → vapor. Open-Meteo watches cloud + rain here — the climb into sky.",
                "meteo": (pacific_air or {}).get("current") if isinstance(pacific_air, dict) else None,
                "feed_url": "https://api.open-meteo.com/v1/forecast?latitude=20.0&longitude=-140.0&current=temperature_2m,precipitation,cloud_cover,relative_humidity_2m,weather_code",
            },
        )
    )

    # Cloud / GOES sky river mouth (pairs live-rivers)
    features.append(
        pt(
            -75.2,
            0.0,
            {
                "id": "water:cloud:goes19",
                "kind": "cloud-eye",
                "name": "GOES-19 · cloud river eye",
                "family": "cloud",
                "featured": True,
                "note": "Weather satellite SEEING the vapor — same water from space. Pairs live-rivers sky.",
                "feed_url": "https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/latest.jpg",
                "pairs_with": "live-rivers",
                "platform": "GOES-19 GEO",
            },
        )
    )

    # Rain → land → geyser door
    features.append(
        pt(
            -110.8281,
            44.4605,
            {
                "id": "water:geyser:old-faithful",
                "kind": "geyser",
                "name": "Old Faithful · rain become plume",
                "family": "land-door",
                "featured": True,
                "pairs_with": "hydrothermal-earth · yellowstone-taq",
                "note": "Cloud → rain → aquifer → magma heat → geyser. THE land door of one water.",
                "meteo": (ynp or {}).get("current") if isinstance(ynp, dict) else None,
                "feed_url": "https://api.open-meteo.com/v1/forecast?latitude=44.46&longitude=-110.83&current=temperature_2m,precipitation,cloud_cover,relative_humidity_2m,weather_code,wind_speed_10m",
            },
        )
    )
    features.append(
        pt(
            -110.8383,
            44.525,
            {
                "id": "water:spring:grand-prismatic",
                "kind": "hot-spring",
                "name": "Grand Prismatic · microbial film",
                "family": "land-door",
                "note": "Hot spring pool — Thermus / Taq story pairs yellowstone-taq.",
                "pairs_with": "yellowstone-taq",
            },
        )
    )
    features.append(
        pt(
            -20.2991,
            64.3104,
            {
                "id": "water:geyser:geysir",
                "kind": "geyser",
                "name": "Geysir · Haukadalur",
                "family": "land-door",
                "note": "Namesake geyser — Atlantic vapor falls on Iceland → plume.",
            },
        )
    )

    # Ionosphere — satellites enter / radio through
    features.append(
        pt(
            -105.2705,
            40.0150,
            {
                "id": "water:iono:swpc",
                "kind": "ionosphere-gate",
                "name": "NOAA SWPC · ionosphere / space weather",
                "family": "ionosphere",
                "featured": True,
                "note": "Open meteorology ABOVE the weather — Kp, R/S/G scales, GOES X-rays. Satellites fly through this plasma ocean.",
                "kp_index": kp_now,
                "noaa_scales": scale0,
                "goes_xray": xray_last,
                "feed_url": "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json",
                "alt_url": "https://services.swpc.noaa.gov/products/noaa-scales.json",
                "xray_url": "https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json",
                "law": "troposphere Open-Meteo · ionosphere NOAA SWPC — both open",
            },
        )
    )
    features.append(
        pt(
            -75.2,
            0.0,
            {
                "id": "water:sat:goes-in-iono",
                "kind": "satellite-in-plasma",
                "name": "GOES · weather sat in GEO (above ionosphere climb)",
                "family": "ionosphere",
                "note": "GOES images clouds (troposphere) while living in space — radio path crosses ionosphere. Dual meteorology.",
                "platform": "GOES-19",
                "pairs_with": "live-rivers · SWPC",
            },
        )
    )

    # SETI ear — listen outward from wet Earth
    features.append(
        pt(
            -122.2578,
            37.8719,
            {
                "id": "water:seti:berkeley",
                "kind": "seti-ear",
                "name": "SETI@home · Berkeley / BOINC",
                "family": "seti",
                "featured": True,
                "note": "Classic SETI@home ear — distributed listen. Site still radiates; science continues via Breakthrough Listen / SETI Institute.",
                "page_url": "https://setiathome.berkeley.edu/",
                "alt_url": "https://boinc.berkeley.edu/",
                "status": "legacy-project · brand + BOINC alive · listen continues elsewhere",
            },
        )
    )
    features.append(
        pt(
            -122.0625,
            37.3861,
            {
                "id": "water:seti:institute",
                "kind": "seti-ear",
                "name": "SETI Institute",
                "family": "seti",
                "featured": True,
                "page_url": "https://www.seti.org/",
                "note": "Institutional ear — Allen Telescope Array ops, research.",
            },
        )
    )
    features.append(
        pt(
            -121.473,
            40.817,
            {
                "id": "water:seti:ata",
                "kind": "seti-ear",
                "name": "Allen Telescope Array · Hat Creek",
                "family": "seti",
                "featured": True,
                "note": "Radio ear in Cascade weather — listens through ionosphere to the sky.",
                "page_url": "https://www.seti.org/ata",
            },
        )
    )
    features.append(
        pt(
            -79.8398,
            38.4331,
            {
                "id": "water:seti:green-bank",
                "kind": "seti-ear",
                "name": "Green Bank Telescope",
                "family": "seti",
                "note": "Breakthrough Listen partner ear — quiet zone.",
                "page_url": "https://greenbankobservatory.org/",
            },
        )
    )
    # milkGate midbrain — organism's planned SETI node (from ecosystem map)
    features.append(
        pt(
            -84.55,
            42.70,  # approx Lansing/garage midbrain culture pin — refine if milk coords known
            {
                "id": "water:seti:milkgate",
                "kind": "seti-ear",
                "name": "milkGate · SETI@home ear (organism)",
                "family": "seti",
                "featured": True,
                "note": "MIDBRAIN RISC-V — mission SETI@home start · GPS/sat eventual. Gaia's own listen node when lit.",
                "gate": "milkGate",
                "role": "MIDBRAIN",
                "status": "plant-move · ear awakening",
                "law": "body listens · BOINC/SETI when fiber lands",
            },
        )
    )

    # ── Paths: follow the sea into the geysers via clouds and rain ─────────
    features.append(
        line(
            [
                [144.0, 18.0],  # Mariana vents
                [-140.0, 20.0],  # Pacific evap
                [-110.8281, 44.4605],  # Old Faithful
            ],
            {
                "id": "water:path:pacific-to-geyser",
                "kind": "one-water-path",
                "name": "Pacific → vapor → Yellowstone geyser",
                "family": "cycle-path",
                "tri_mode": "one-water-path",
                "featured": True,
                "law": "follow the sea into the geysers via clouds and rain",
            },
        )
    )
    features.append(
        line(
            [
                [-42.12, 30.12],  # Lost City
                [-30.0, 40.0],  # mid-Atlantic vapor
                [-20.2991, 64.3104],  # Geysir
            ],
            {
                "id": "water:path:atlantic-to-geysir",
                "kind": "one-water-path",
                "name": "Lost City → Atlantic vapor → Geysir",
                "family": "cycle-path",
                "tri_mode": "one-water-path",
                "law": "vent steam · ocean · Iceland plume — one water",
            },
        )
    )
    features.append(
        line(
            [
                [-110.8281, 44.4605],  # Old Faithful
                [-105.2705, 40.0150],  # SWPC Boulder
                [-75.2, 0.0],  # GOES
            ],
            {
                "id": "water:path:geyser-to-iono",
                "kind": "one-water-path",
                "name": "Geyser plume → weather sat → ionosphere gate",
                "family": "cycle-path",
                "tri_mode": "one-water-path",
                "featured": True,
                "law": "steam rises · GOES sees cloud · SWPC feels plasma — open meteo both layers",
            },
        )
    )
    features.append(
        line(
            [
                [-110.8281, 44.4605],
                [-121.473, 40.817],  # ATA
                [-122.2578, 37.8719],  # SETI@home
            ],
            {
                "id": "water:path:wet-earth-to-seti",
                "kind": "one-water-path",
                "name": "Wet Earth → SETI ear",
                "family": "cycle-path",
                "tri_mode": "one-water-path",
                "law": "from geyser country to the radio ear that listens past the ionosphere",
            },
        )
    )

    # Absorb a few hydrothermal peers as cycle witnesses (dedupe by name)
    if HYDRO_IN.exists():
        hydro = json.loads(HYDRO_IN.read_text())
        want = {
            "TAG hydrothermal mound",
            "East Pacific Rise 9°N",
            "Axial Seamount",
            "Challenger Deep · Mariana",
            "Valley of Geysers · Kamchatka",
            "El Tatio",
            "Rotorua · Pohutu",
        }
        for f in hydro.get("features", []):
            p = f.get("properties") or {}
            name = str(p.get("name") or "")
            if name not in want:
                continue
            g = f.get("geometry")
            if not g or g.get("type") != "Point":
                continue
            lon, lat = g["coordinates"][0], g["coordinates"][1]
            features.append(
                pt(
                    float(lon),
                    float(lat),
                    {
                        "id": f"water:peer:{p.get('id') or name}",
                        "kind": "cycle-peer",
                        "name": name,
                        "family": "sea-door" if p.get("family") == "vent" else "land-door",
                        "from_plate": "hydrothermal-earth",
                        "note": "Peer door on the one-water surface",
                    },
                )
            )

    by_family: dict[str, int] = {}
    for f in features:
        fam = str(f["properties"].get("family") or "other")
        by_family[fam] = by_family.get(fam, 0) + 1

    open_meteo = {
        "troposphere": "https://api.open-meteo.com/ — weather · cloud · rain · humidity",
        "marine": "https://marine-api.open-meteo.com/ — SST · waves over vents",
        "ionosphere_space_weather": "https://services.swpc.noaa.gov/ — Kp · R/S/G scales · GOES X-ray (satellites enter this)",
        "weather_satellites": "GOES GEOCOLOR stills — see clouds from above the climb",
        "answer": "YES — open meteorology for BOTH weather (Open-Meteo) AND the ionosphere/space weather satellites experience (NOAA SWPC).",
    }

    seti = {
        "seti_at_home": "https://setiathome.berkeley.edu/ — classic BOINC ear (legacy; listen continues)",
        "seti_institute": "https://www.seti.org/",
        "ata": "Allen Telescope Array · Hat Creek",
        "green_bank": "Breakthrough Listen partner",
        "milkGate": "organism MIDBRAIN — SETI@home mission when lit",
        "law": "wet Earth listens past the ionosphere",
    }

    fc = {
        "type": "FeatureCollection",
        "name": "one-water-cycle",
        "properties": {
            "kind": "one-water-cycle",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Hot springs + marine vents = ONE WATER · sea→cloud→rain→geyser · open meteo troposphere+ionosphere · SETI ear",
            "law": "follow the sea into the geysers via the clouds and rain",
            "count": len(features),
            "by_family": by_family,
            "open_meteorology": open_meteo,
            "seti": seti,
            "pairs": [
                "hydrothermal-earth",
                "yellowstone-taq",
                "meteorology",
                "live-rivers",
                "solar-celestial-triad",
            ],
            "water_lock": "OSINT pours IN · processing stays local · nothing seeps to provider",
            "live_snap": {
                "yellowstone_meteo": (ynp or {}).get("current") if isinstance(ynp, dict) else None,
                "lost_city_marine": (lost_marine or {}).get("current") if isinstance(lost_marine, dict) else None,
                "mariana_marine": (mariana_marine or {}).get("current") if isinstance(mariana_marine, dict) else None,
                "pacific_air": (pacific_air or {}).get("current") if isinstance(pacific_air, dict) else None,
                "kp_index": kp_now,
                "noaa_scales_now": scale0,
            },
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc))
    META.write_text(
        json.dumps(
            {
                "ts": now,
                "out": str(OUT.relative_to(ROOT)),
                "features": len(features),
                "by_family": by_family,
                "open_meteorology": open_meteo,
                "seti": seti,
                "live_snap": fc["properties"]["live_snap"],
            },
            indent=2,
        )
        + "\n"
    )
    print(json.dumps({"features": len(features), "by_family": by_family, "kp": kp_now}, indent=2))
    print(f"→ {OUT}")


if __name__ == "__main__":
    main()

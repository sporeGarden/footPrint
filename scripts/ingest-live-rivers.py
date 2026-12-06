#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
LIVE RIVERS — modern flowing OSINT (if Wikipedia is the WELL).

Law:
  WELL   = Wikipedia / Wikidata (deep memory · names · culture)
  SURFACE = basemaps · DEM · OSM · admin · coasts · parks (skin of Earth)
  RIVERS = live / near-live feeds that MOVE (cams · sat · telescope · sensors)

Painted Rocks / Munising shoreline cams = stream anchors — locales as eyes.
Satellite + telescope imagery = sky rivers. Sensor APIs = blood rivers.
"""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
REAL.mkdir(parents=True, exist_ok=True)
OUT = REAL / "live-rivers.geojson"
META = REAL / "live-rivers-ingest.json"
HYDRO = REAL / "osint-hydrology.json"
UA = "FootPrintGaia/1.0 (live-rivers; https://primals.eco; water-lock local)"


def pt(lon: float, lat: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {**props, "layer": "live-rivers"},
    }


def line(coords: list[list[float]], props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {**props, "layer": "live-rivers"},
    }


def head_ok(url: str, timeout: float = 8.0) -> dict:
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return {
                "ok": True,
                "status": getattr(r, "status", 200),
                "content_type": r.headers.get("Content-Type"),
                "last_modified": r.headers.get("Last-Modified"),
            }
    except Exception as e:  # noqa: BLE001
        # some CDNs reject HEAD — try GET range
        try:
            req2 = urllib.request.Request(
                url,
                headers={"User-Agent": UA, "Range": "bytes=0-64"},
                method="GET",
            )
            with urllib.request.urlopen(req2, timeout=timeout) as r:
                return {
                    "ok": True,
                    "status": getattr(r, "status", 200),
                    "content_type": r.headers.get("Content-Type"),
                    "last_modified": r.headers.get("Last-Modified"),
                    "note": f"GET-range after HEAD fail: {e}",
                }
        except Exception as e2:  # noqa: BLE001
            return {"ok": False, "error": str(e2)}


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    features: list[dict] = []

    # ── Hydrology doctrine (SURFACE vs WELL vs RIVERS) ─────────────────────
    hydro = {
        "ts": now,
        "identity": "gaia@home",
        "law": "wiki = WELL · basemap/DEM/OSM = SURFACE · live feeds = RIVERS",
        "well": {
            "role": "deep memory — names, culture, history, QIDs",
            "plates": [
                "wikipedia-null-core",
                "wikipedia-deep-well",
                "human-ages",
                "deep-time-earth",
                "unesco-heritage",
                "yakko-nations-poi",
            ],
            "drink": "Wikidata SPARQL + enwiki extracts → intake → masticate local",
        },
        "surface": {
            "role": "Earth's skin — what the eye rests on before rivers move",
            "already_in_body": [
                "basemap-satellite / satellite-HD (Leaflet tiles)",
                "lithosphere-plates",
                "admin-nations / admin-us-states",
                "osm buildings·power·roads",
                "water-flow / hydrosphere-globe",
                "national-parks-world / mi-state-parks",
                "real-coasts-targets",
                "biomes-desert-tundra",
                "street-ground",
            ],
            "next_to_eat": [
                "Natural Earth 10m coastline + land + islands",
                "GEBCO / bathymetry trenches+ridges",
                "NASA GIBS WMTS (MODIS/VIIRS daily) as optional tile river",
                "Sentinel-2 / Landsat STAC browse (not full scenes — water-lock)",
                "OpenStreetMap planet extracts for denser local CAD",
            ],
        },
        "rivers": {
            "role": "live / near-live modern data — MOVE on the surface",
            "families": {
                "locale-eyes": "webcams · RWIS · harbor cams · stream anchors",
                "sky-rivers": "GOES full-disk · CONUS · SDO solar · JWST/Hubble public",
                "blood-rivers": "USGS quakes · NOAA SWPC · Open-Meteo · NWS · ADS-B/AIS",
                "body-rivers": "LAN live-signal-tri · mesh-ears · Pixel outer eye · Brio inner eye (private)",
            },
            "plate": "/data/reality/live-rivers.geojson",
            "stream_anchor_law": "A locale with a live cam is a STREAM ANCHOR — pin the river to place",
        },
        "eat_next_beyond_wiki": [
            {"id": "locale-webcams", "what": "Great Lakes + MDOT RWIS stills as stream anchors", "priority": 1},
            {"id": "goes-sky", "what": "NOAA GOES-East GEOCOLOR latest → sky river thumbnails", "priority": 1},
            {"id": "sdo-sun", "what": "NASA SDO latest AIA channels → solar river", "priority": 1},
            {"id": "usgs-quakes", "what": "USGS 2.5_day GeoJSON into live-rivers pulse", "priority": 2},
            {"id": "swpc-spaceweather", "what": "NOAA planetary K-index / GOES X-ray", "priority": 2},
            {"id": "open-meteo-grid", "what": "Open-Meteo at stream anchors (already have BR meteorology)", "priority": 2},
            {"id": "nasa-gibs", "what": "GIBS WMTS daily MODIS truecolor as optional basemap river", "priority": 3},
            {"id": "jwst-mast", "what": "MAST/JWST public preview gallery pins (not full FITS)", "priority": 3},
            {"id": "adsb-ais", "what": "OpenSky / AIS stream densify over lakes+air", "priority": 4},
            {"id": "nws-alerts", "what": "api.weather.gov alerts polygons", "priority": 3},
        ],
    }
    HYDRO.write_text(json.dumps(hydro, indent=2) + "\n")

    # ── Continuum mouth ────────────────────────────────────────────────────
    features.append(
        pt(
            0.0,
            0.0,
            {
                "id": "river:continuum",
                "kind": "live-river-continuum",
                "name": "LIVE RIVERS mouth",
                "family": "continuum",
                "featured": True,
                "law": "wiki=WELL · basemap=SURFACE · live=RIVERS",
                "note": "Null Island mouth — rivers radiate to locales + sky",
            },
        )
    )

    # ── Locale eyes / stream anchors (Painted Rocks · Great Lakes) ─────────
    # MDOT RWIS 2684 — MiDrive map places it M-28 corridor near Munising / Pictured Rocks approach
    STREAM_ANCHORS = [
        {
            "id": "river:cam:mdot-2684-munising",
            "name": "MDOT RWIS · M-28 near Munising / Pictured Rocks approach",
            "lon": -86.682778,
            "lat": 46.438611,
            "family": "locale-eyes",
            "river_kind": "webcam-still",
            "featured": True,
            "stream_anchor": True,
            "provider": "MDOT MiDrive RWIS",
            "feed_url": "https://mdotjboss.state.mi.us/docs/drive/camfiles/rwis/2684.jpg",
            "page_url": "https://mdotjboss.state.mi.us/MiDrive/map?cameras=true&id=2684&lat=46.438611&lon=-86.682778&zoom=15",
            "note": "Kevin's remembered shoreline eye — Painted Rocks / Pictured Rocks gateway corridor. Still refreshes ≈ hourly. STREAM ANCHOR.",
            "locale": "Munising · Alger Co · Lake Superior",
            "park": "Pictured Rocks National Lakeshore",
        },
        {
            "id": "river:cam:munising-bay",
            "name": "Munising Bay · Pictured Rocks gateway cam",
            "lon": -86.6479,
            "lat": 46.4110,
            "family": "locale-eyes",
            "river_kind": "webcam-page",
            "featured": True,
            "stream_anchor": True,
            "provider": "Explore Munising / Lake Superior Webcams",
            "page_url": "https://www.exploremunising.com/web-cams/",
            "alt_url": "https://www.lakesuperiorwebcams.com/munising-bay-live-webcam/",
            "note": "Harbor / bay mood before cliff cruises — live locale eye on Superior.",
            "locale": "Munising Bay",
            "park": "Pictured Rocks National Lakeshore",
        },
        {
            "id": "river:cam:grand-marais-harbor",
            "name": "Grand Marais Harbor cam",
            "lon": -85.9850,
            "lat": 46.6706,
            "family": "locale-eyes",
            "river_kind": "webcam-page",
            "stream_anchor": True,
            "provider": "Explore Munising",
            "page_url": "https://www.exploremunising.com/web-cams/",
            "note": "East end of Pictured Rocks lakeshore — second Superior eye.",
            "locale": "Grand Marais MI",
        },
        {
            "id": "river:cam:mackinac-bridge",
            "name": "Mackinac Bridge cam",
            "lon": -84.7280,
            "lat": 45.8170,
            "family": "locale-eyes",
            "river_kind": "webcam-page",
            "stream_anchor": True,
            "provider": "MDOT / Explore Munising link",
            "page_url": "https://www.exploremunising.com/web-cams/",
            "note": "LP↔UP spine eye — weather + traffic river.",
            "locale": "Straits of Mackinac",
        },
        {
            "id": "river:cam:soo-locks",
            "name": "Soo Locks live",
            "lon": -84.3500,
            "lat": 46.5030,
            "family": "locale-eyes",
            "river_kind": "webcam-page",
            "stream_anchor": True,
            "provider": "Lake Superior Magazine cams",
            "page_url": "https://www.lakesuperior.com/cams.html",
            "note": "Shipping artery eye — live industrial river on Superior.",
            "locale": "Sault Ste. Marie",
        },
        {
            "id": "river:cam:eagle-harbor",
            "name": "Eagle Harbor · Lake Superior cam",
            "lon": -88.1560,
            "lat": 47.4580,
            "family": "locale-eyes",
            "river_kind": "webcam-page",
            "stream_anchor": True,
            "provider": "Great Lakes Cams / Keweenaw",
            "page_url": "https://lakerart.com/links.htm",
            "note": "Keweenaw open-water eye.",
            "locale": "Eagle Harbor MI",
        },
        {
            "id": "river:cam:detroit-riverwalk",
            "name": "Detroit river / skyline eye (OSINT locale)",
            "lon": -83.0450,
            "lat": 42.3300,
            "family": "locale-eyes",
            "river_kind": "locale-anchor",
            "stream_anchor": True,
            "provider": "seed — wire public cam URL when confirmed",
            "note": "Hindbrain-city stream slot — awaiting verified public feed URL.",
            "locale": "Detroit",
        },
        {
            "id": "river:cam:lansing-br",
            "name": "Lansing / BR · meteorology already flows here",
            "lon": -84.5432722,
            "lat": 42.68860425,
            "family": "locale-eyes",
            "river_kind": "sensor-anchor",
            "stream_anchor": True,
            "provider": "Open-Meteo via FootPrint meteorology",
            "feed_url": "https://api.open-meteo.com/v1/forecast?latitude=42.6886&longitude=-84.5433&current=temperature_2m,cloud_cover,wind_speed_10m,weather_code",
            "note": "Home control — eth-cloud dome already drinks this river.",
            "locale": "Lansing BR",
            "featured": True,
        },
    ]

    for a in STREAM_ANCHORS:
        lon, lat = a.pop("lon"), a.pop("lat")
        features.append(
            pt(
                lon,
                lat,
                {
                    "kind": "stream-anchor",
                    "law": "locale eye · pin the river to place",
                    **a,
                },
            )
        )

    # Path: home → Pictured Rocks (river of attention)
    features.append(
        line(
            [[-84.5432722, 42.68860425], [-86.682778, 46.438611]],
            {
                "id": "river:path:home-to-painted-rocks",
                "kind": "live-river-path",
                "name": "Attention river · home → Pictured Rocks shoreline eye",
                "family": "locale-eyes",
                "tri_mode": "river-path",
                "featured": True,
                "law": "from BR meteorology to Superior stream anchor",
            },
        )
    )

    # ── Sky rivers (satellite + solar telescope) ───────────────────────────
    SKY = [
        {
            "id": "river:sat:goes19-fd",
            "name": "GOES-19 Full Disk GEOCOLOR",
            "lon": -75.2,
            "lat": 0.0,
            "family": "sky-rivers",
            "river_kind": "satellite-still",
            "featured": True,
            "provider": "NOAA NESDIS STAR",
            "feed_url": "https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/latest.jpg",
            "note": "Whole-hemisphere sky river — refresh ~5–15 min. Satellite imagery as flowing still.",
            "platform": "GOES-19",
        },
        {
            "id": "river:sat:goes19-conus",
            "name": "GOES-19 CONUS GEOCOLOR",
            "lon": -97.0,
            "lat": 38.0,
            "family": "sky-rivers",
            "river_kind": "satellite-still",
            "featured": True,
            "provider": "NOAA NESDIS STAR",
            "feed_url": "https://cdn.star.nesdis.noaa.gov/GOES19/ABI/CONUS/GEOCOLOR/latest.jpg",
            "note": "Continental US sky river — weather eye over the organism's nation skin.",
            "platform": "GOES-19",
        },
        {
            "id": "river:sat:gibs-mouth",
            "name": "NASA GIBS · daily MODIS truecolor (tile river)",
            "lon": -100.0,
            "lat": 40.0,
            "family": "sky-rivers",
            "river_kind": "satellite-tiles",
            "provider": "NASA GIBS WMTS",
            "page_url": "https://wiki.earthdata.nasa.gov/display/GIBS",
            "note": "SURFACE+RIVER hybrid — daily satellite tiles as optional basemap. Wire as Leaflet WMTS next.",
            "platform": "Terra/Aqua MODIS",
        },
        {
            "id": "river:tel:sdo-171",
            "name": "NASA SDO · AIA 171Å latest",
            "lon": 0.0,
            "lat": 0.0,
            "family": "sky-rivers",
            "river_kind": "telescope-still",
            "featured": True,
            "provider": "NASA Solar Dynamics Observatory",
            "feed_url": "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0171.jpg",
            "note": "Solar telescope river — the Sun's live face. Orrery-adjacent.",
            "platform": "SDO/AIA",
            "offset_lon": 10.0,  # nudge from continuum for map
        },
        {
            "id": "river:tel:sdo-304",
            "name": "NASA SDO · AIA 304Å latest",
            "lon": 12.0,
            "lat": 2.0,
            "family": "sky-rivers",
            "river_kind": "telescope-still",
            "provider": "NASA Solar Dynamics Observatory",
            "feed_url": "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg",
            "note": "Chromosphere river — second solar channel.",
            "platform": "SDO/AIA",
        },
        {
            "id": "river:tel:jwst-gallery",
            "name": "JWST public gallery · telescope river mouth",
            "lon": -104.0,
            "lat": 32.5,  # near STScI / deep-sky culture pin (approx NM/JSC culture) — use Baltimore STScI
            "family": "sky-rivers",
            "river_kind": "telescope-gallery",
            "provider": "STScI / Webb",
            "page_url": "https://webbtelescope.org/news/news-releases",
            "alt_url": "https://www.stsci.edu/",
            "note": "Not a live feed — public release river. Pin for deep-sky drinks (FITS later, water-lock).",
            "platform": "JWST",
            "lon_fix": -76.6235,
            "lat_fix": 39.3320,
        },
        {
            "id": "river:tel:hubble-esa",
            "name": "Hubble ESA/NASA image river",
            "lon": -76.6235,
            "lat": 39.3320,
            "family": "sky-rivers",
            "river_kind": "telescope-gallery",
            "provider": "ESA/Hubble",
            "page_url": "https://esahubble.org/images/",
            "note": "Archive river of deep sky — pairs with JWST gallery.",
            "platform": "HST",
        },
    ]

    for s in SKY:
        lon = float(s.pop("lon_fix", s.get("lon")))
        lat = float(s.pop("lat_fix", s.get("lat")))
        s.pop("lon", None)
        s.pop("lat", None)
        s.pop("offset_lon", None)
        if s["id"] == "river:tel:sdo-171":
            lon, lat = 8.0, 1.5
        features.append(
            pt(
                lon,
                lat,
                {
                    "kind": "sky-river",
                    "law": "satellite / telescope imagery as flowing sky",
                    **s,
                },
            )
        )

    # ── Blood rivers (sensor APIs) ─────────────────────────────────────────
    BLOOD = [
        {
            "id": "river:sensor:usgs-quakes",
            "name": "USGS earthquakes · 2.5_day",
            "lon": -77.016,
            "lat": 38.895,  # USGS HQ Reston-ish / DC culture
            "family": "blood-rivers",
            "river_kind": "sensor-geojson",
            "featured": True,
            "provider": "USGS",
            "feed_url": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
            "note": "Lithosphere already drinks quakes — this pin marks the river mouth.",
            "pairs_with": "lithosphere-plates",
        },
        {
            "id": "river:sensor:swpc-kp",
            "name": "NOAA SWPC · planetary K-index",
            "lon": -105.2705,
            "lat": 40.0150,  # Boulder
            "family": "blood-rivers",
            "river_kind": "sensor-json",
            "featured": True,
            "provider": "NOAA SWPC",
            "feed_url": "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json",
            "note": "Space-weather blood — ionosphere breath for Klein/Anderson.",
            "alt_url": "https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json",
        },
        {
            "id": "river:sensor:open-meteo-munising",
            "name": "Open-Meteo · Munising / Pictured Rocks",
            "lon": -86.65,
            "lat": 46.41,
            "family": "blood-rivers",
            "river_kind": "sensor-json",
            "provider": "Open-Meteo",
            "feed_url": "https://api.open-meteo.com/v1/forecast?latitude=46.41&longitude=-86.65&current=temperature_2m,cloud_cover,wind_speed_10m,weather_code",
            "note": "Weather blood at the shoreline eye — pairs with MDOT still.",
            "stream_anchor_id": "river:cam:mdot-2684-munising",
        },
        {
            "id": "river:sensor:nws-alerts",
            "name": "NWS alerts API",
            "lon": -77.0,
            "lat": 38.9,
            "family": "blood-rivers",
            "river_kind": "sensor-json",
            "provider": "api.weather.gov",
            "feed_url": "https://api.weather.gov/alerts/active?status=actual&message_type=alert",
            "note": "Warning polygons river — next to wire as overlay.",
        },
        {
            "id": "river:sensor:adsb-opensky",
            "name": "OpenSky ADS-B · air river",
            "lon": 8.55,
            "lat": 47.38,  # OpenSky / ETH Zurich culture
            "family": "blood-rivers",
            "river_kind": "sensor-api",
            "provider": "OpenSky Network",
            "page_url": "https://opensky-network.org/",
            "note": "Aircraft as moving particles — densify later (rate-limit careful).",
        },
    ]

    for b in BLOOD:
        lon, lat = b.pop("lon"), b.pop("lat")
        features.append(
            pt(
                lon,
                lat,
                {
                    "kind": "blood-river",
                    "law": "sensor APIs · blood of the modern",
                    **b,
                },
            )
        )

    # ── Probe featured feed_urls (alive?) ──────────────────────────────────
    probes: dict[str, dict] = {}
    for f in features:
        p = f["properties"]
        url = p.get("feed_url")
        if not url or not p.get("featured"):
            continue
        print(f"probe {p['id']}…")
        info = head_ok(str(url))
        probes[str(p["id"])] = info
        p["feed_alive"] = bool(info.get("ok"))
        if info.get("last_modified"):
            p["feed_last_modified"] = info["last_modified"]
        if info.get("content_type"):
            p["feed_content_type"] = info["content_type"]

    by_family: dict[str, int] = {}
    for f in features:
        fam = str(f["properties"].get("family") or "other")
        by_family[fam] = by_family.get(fam, 0) + 1

    fc = {
        "type": "FeatureCollection",
        "name": "live-rivers",
        "properties": {
            "kind": "live-rivers",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Wikipedia is the WELL · live modern data are the RIVERS · basemap is the SURFACE",
            "law": "stream anchors pin rivers to locales · sat/telescope = sky rivers · sensors = blood",
            "count": len(features),
            "by_family": by_family,
            "hydrology": "/data/reality/osint-hydrology.json",
            "featured_stream_anchor": "MDOT RWIS 2684 · Munising / Pictured Rocks approach",
            "water_lock": "OSINT pours IN · processing stays local · nothing seeps to provider",
            "probes": probes,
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
                "probes_ok": sum(1 for v in probes.values() if v.get("ok")),
                "probes": probes,
                "law": "WELL · SURFACE · RIVERS",
            },
            indent=2,
        )
        + "\n"
    )
    print(json.dumps({"features": len(features), "by_family": by_family, "probes_ok": sum(1 for v in probes.values() if v.get("ok"))}, indent=2))
    print(f"→ {OUT}")
    print(f"→ {HYDRO}")


if __name__ == "__main__":
    main()

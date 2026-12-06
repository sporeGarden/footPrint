#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Yakko nations POI triangulation — geographic roll call → globe GIS.

Uses the classic Animaniacs "nations of the world" *roster of place names*
(public geographic facts; no song lyrics) as the country order. Each matched
nation gets 3–5 POIs (capital · city · mountain · park · geo-extreme) and
in-country triangulation edges so the globe can lock shape by nation.

Law: SHAPE via triangles · song order is a WAN path of capitals · house private never.
"""
from __future__ import annotations

import json
import math
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
OUT = REAL / "yakko-nations-poi.geojson"
META = REAL / "yakko-nations-poi-ingest.json"

# Credit only — place names / roster order. No copyrighted lyric text.
CREDIT = "inspired by Yakko's World · Animaniacs · Warner Bros."
CREDIT_SHORT = "Yakko's World · Animaniacs · WB"

# Geographic names in classic Yakko order (1993 roster + common modern aliases).
# Not lyrics — place names only. Obsolete names map via ALIAS.
YAKKO_ORDER: list[str] = [
    "United States", "Canada", "Mexico", "Panama", "Haiti", "Jamaica", "Peru",
    "Dominican Republic", "Cuba", "Greenland", "El Salvador", "Puerto Rico",
    "Colombia", "Venezuela", "Honduras", "Guyana", "Guatemala", "Bolivia",
    "Argentina", "Ecuador", "Chile", "Brazil", "Costa Rica", "Belize",
    "Nicaragua", "Bermuda", "Bahamas", "Trinidad and Tobago", "Paraguay",
    "Uruguay", "Suriname", "French Guiana", "Barbados", "Guam",
    "Norway", "Sweden", "Iceland", "Finland", "Germany", "Switzerland",
    "Austria", "Czechia", "Slovakia", "Italy", "Turkey", "Greece", "Poland",
    "Romania", "United Kingdom", "Albania", "Ireland", "Russia", "Oman",
    "Bulgaria", "Saudi Arabia", "Hungary", "Cyprus", "Iraq", "Iran", "Syria",
    "Lebanon", "Israel", "Jordan", "Yemen", "Kuwait", "Bahrain", "Netherlands",
    "Luxembourg", "Belgium", "Portugal", "France", "Denmark", "Spain",
    "India", "Pakistan", "Myanmar", "Afghanistan", "Thailand", "Nepal",
    "Bhutan", "Cambodia", "Malaysia", "Bangladesh", "China", "South Korea",
    "North Korea", "Japan", "Mongolia", "Laos", "Indonesia", "Philippines",
    "Taiwan", "Sri Lanka", "Papua New Guinea", "New Zealand", "Vietnam",
    "Tunisia", "Morocco", "Uganda", "Angola", "Zimbabwe", "Djibouti",
    "Botswana", "Mozambique", "Zambia", "Eswatini", "Gambia", "Guinea",
    "Algeria", "Ghana", "Burundi", "Lesotho", "Malawi", "Togo", "Niger",
    "Nigeria", "Chad", "Liberia", "Egypt", "Benin", "Gabon", "Tanzania",
    "Somalia", "Kenya", "Mali", "Sierra Leone", "Namibia", "Senegal", "Libya",
    "Cameroon", "Republic of the Congo", "Democratic Republic of the Congo",
    "Ethiopia", "Guinea-Bissau", "Madagascar", "Rwanda", "Mauritania",
    "Monaco", "Liechtenstein", "Malta", "Palestine", "Fiji", "Australia",
    "Sudan",
    # post-1993 successors often sung in updates — keep for full globe lock
    "South Africa", "Georgia", "Moldova", "Latvia", "Belarus", "Azerbaijan",
    "Uzbekistan", "Kazakhstan", "Tajikistan", "Turkmenistan", "Kyrgyzstan",
    "Armenia", "Lithuania", "Serbia", "Kosovo", "Ukraine", "Estonia",
    "North Macedonia", "Montenegro", "Bosnia and Herzegovina", "Croatia",
    "Slovenia", "Eritrea", "South Sudan", "Cabo Verde", "Andorra",
    "Solomon Islands", "United Arab Emirates", "Brunei", "Tonga", "Palau",
]

# Song-era / alternate labels → modern admin-nations / wiki country names
ALIAS: dict[str, str] = {
    "united states of america": "United States",
    "usa": "United States",
    "u.s.a.": "United States",
    "u.s.": "United States",
    "republic dominican": "Dominican Republic",
    "dominican rep.": "Dominican Republic",
    "tobago": "Trinidad and Tobago",
    "trinidad": "Trinidad and Tobago",
    "san juan": "Puerto Rico",
    "czechoslovakia": "Czechia",
    "czech republic": "Czechia",
    "england": "United Kingdom",
    "scotland": "United Kingdom",
    "great britain": "United Kingdom",
    "britain": "United Kingdom",
    "burma": "Myanmar",
    "kampuchea": "Cambodia",
    "korea": "South Korea",
    "republic of korea": "South Korea",
    "dprk": "North Korea",
    "north korea": "North Korea",
    "south korea": "South Korea",
    "new guinea": "Papua New Guinea",
    "swaziland": "Eswatini",
    "dahomey": "Benin",
    "zaire": "Democratic Republic of the Congo",
    "congo": "Republic of the Congo",
    "dem. rep. congo": "Democratic Republic of the Congo",
    "democratic republic of the congo": "Democratic Republic of the Congo",
    "drc": "Democratic Republic of the Congo",
    "both yemens": "Yemen",
    "north yemen": "Yemen",
    "south yemen": "Yemen",
    "algiers": "Algeria",
    "abu dhabi": "United Arab Emirates",
    "uae": "United Arab Emirates",
    "dubai": "United Arab Emirates",
    "ivory coast": "Côte d'Ivoire",
    "cote d'ivoire": "Côte d'Ivoire",
    "cape verde": "Cabo Verde",
    "macedonia": "North Macedonia",
    "fyrom": "North Macedonia",
    "holland": "Netherlands",
    "the netherlands": "Netherlands",
    "russia": "Russia",
    "russian federation": "Russia",
    "bosnia": "Bosnia and Herzegovina",
    "bosnia herzegovina": "Bosnia and Herzegovina",
    "east timor": "Timor-Leste",
    "vatican": "Vatican City",
    "holy see": "Vatican City",
    "palestine": "Palestine",
    "west bank": "Palestine",
    "hong kong": "China",
    "macau": "China",
    "macao": "China",
    "tibet": "China",
    "sumatra": "Indonesia",
    "borneo": "Indonesia",
    "crete": "Greece",
    "transylvania": "Romania",
    "caribbean": "Jamaica",  # already covered; roster skip if duplicate
    "asia": "China",
    "spanish sahara": "Morocco",
    "western sahara": "Morocco",
    "mayotte": "France",
    "mahore": "France",
    "cayman": "Serbia",
    "cayman and montenegro": "Serbia",
    "cayman, fed. rep.": "Serbia",
}


def norm(s: str) -> str:
    s = s.strip().lower()
    s = s.replace("’", "'").replace("`", "'")
    s = re.sub(r"\s+", " ", s)
    return s


def resolve_name(raw: str) -> str:
    n = norm(raw)
    if n in ALIAS:
        return ALIAS[n]
    for k, v in ALIAS.items():
        if n == norm(k):
            return v
    # title-case passthrough from roster
    for yak in YAKKO_ORDER:
        if norm(yak) == n:
            return yak
    return raw.strip()


def haversine_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    lon1, lat1 = a
    lon2, lat2 = b
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    x = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(x)))


def bearing_deg(a: tuple[float, float], b: tuple[float, float]) -> float:
    lon1, lat1 = map(math.radians, (a[0], a[1]))
    lon2, lat2 = map(math.radians, (b[0], b[1]))
    dl = lon2 - lon1
    y = math.sin(dl) * math.cos(lat2)
    x = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def walk_coords(geom: dict, out: list[tuple[float, float]]) -> None:
    if not geom:
        return
    t = geom.get("type")
    c = geom.get("coordinates")
    if t == "Point":
        out.append((float(c[0]), float(c[1])))
    elif t in ("MultiPoint", "LineString"):
        for p in c:
            out.append((float(p[0]), float(p[1])))
    elif t in ("MultiLineString", "Polygon"):
        for ring in c:
            for p in ring:
                out.append((float(p[0]), float(p[1])))
    elif t == "MultiPolygon":
        for poly in c:
            for ring in poly:
                for p in ring:
                    out.append((float(p[0]), float(p[1])))
    elif t == "GeometryCollection":
        for g in geom.get("geometries") or []:
            walk_coords(g, out)


def poly_extremes(geom: dict) -> dict[str, tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    walk_coords(geom, pts)
    if not pts:
        return {}
    lon = sum(p[0] for p in pts) / len(pts)
    lat = sum(p[1] for p in pts) / len(pts)
    north = max(pts, key=lambda p: p[1])
    south = max(pts, key=lambda p: -p[1])
    east = max(pts, key=lambda p: p[0])
    west = max(pts, key=lambda p: -p[0])
    return {
        "centroid": (lon, lat),
        "north": north,
        "south": south,
        "east": east,
        "west": west,
   }


def load_fc(path: Path) -> list[dict]:
    if not path.exists():
        return []
    d = json.loads(path.read_text())
    if d.get("type") == "FeatureCollection":
        return list(d.get("features") or [])
    return []


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    nations = load_fc(REAL / "admin-nations.geojson")
    wiki = load_fc(REAL / "wikipedia-null-core.geojson")
    parks = load_fc(REAL / "national-parks-world.geojson")
    world = load_fc(REAL / "world-cad.geojson")
    unesco = load_fc(REAL / "unesco-heritage-cad.geojson")

    nation_by: dict[str, dict] = {}
    for f in nations:
        p = f.get("properties") or {}
        name = resolve_name(str(p.get("name") or ""))
        if name:
            nation_by[norm(name)] = f

    # wiki buckets by country
    caps: dict[str, list[dict]] = {}
    cities: dict[str, list[dict]] = {}
    mountains: dict[str, list[dict]] = {}
    for f in wiki:
        p = f.get("properties") or {}
        country = resolve_name(str(p.get("country") or ""))
        if not country:
            continue
        key = norm(country)
        wc = p.get("wiki_class") or p.get("kind")
        if wc == "capital":
            caps.setdefault(key, []).append(f)
        elif wc == "city":
            cities.setdefault(key, []).append(f)
        elif wc == "mountain":
            mountains.setdefault(key, []).append(f)

    # parks / world-cad / unesco — weak country field; use nearest capital later
    park_pts = []
    for f in parks:
        g = f.get("geometry") or {}
        if g.get("type") != "Point":
            continue
        c = g["coordinates"]
        park_pts.append((float(c[0]), float(c[1]), f))

    world_pts = []
    for f in world:
        p = f.get("properties") or {}
        wk = p.get("world_kind") or p.get("kind") or ""
        if wk not in ("world-mountain", "world-lake", "world-park", "world-cave", "world-city", "mountain", "lake", "park", "cave", "city"):
            # also accept stripped kinds
            if not any(x in str(wk) for x in ("mountain", "lake", "park", "cave", "city")):
                continue
        g = f.get("geometry") or {}
        if g.get("type") != "Point":
            continue
        c = g["coordinates"]
        world_pts.append((float(c[0]), float(c[1]), str(wk), f))

    unesco_pts = []
    for f in unesco:
        g = f.get("geometry") or {}
        if g.get("type") != "Point":
            continue
        c = g["coordinates"]
        unesco_pts.append((float(c[0]), float(c[1]), f))

    features: list[dict] = []
    matched: list[str] = []
    missed: list[str] = []
    song_hubs: list[tuple[str, float, float]] = []  # order, lon, lat for path

    # dedupe roster while preserving order
    seen_roster: set[str] = set()
    roster: list[str] = []
    for raw in YAKKO_ORDER:
        name = resolve_name(raw)
        if norm(name) in seen_roster:
            continue
        seen_roster.add(norm(name))
        roster.append(name)

    # Territories often absent from Natural Earth admin_0 — hard geo anchors
    TERRITORY_SEED: dict[str, list[tuple[str, str, float, float]]] = {
        "Bermuda": [
            ("capital", "Hamilton", -64.7814, 32.2949),
            ("heritage", "Historic Town of St George", -64.6778, 32.3817),
            ("geo-south", "Bermuda · south reef", -64.83, 32.25),
            ("park", "Cooper's Island Nature Reserve", -64.66, 32.35),
            ("geo-north", "Bermuda · north shore", -64.75, 32.39),
        ],
        "French Guiana": [
            ("capital", "Cayenne", -52.3333, 4.9333),
            ("city", "Kourou", -52.6500, 5.1583),
            ("heritage", "Salvation Islands", -52.5833, 5.2833),
            ("geo-south", "French Guiana · south", -53.2, 2.1),
            ("park", "Amazonian Park gate", -53.0, 3.5),
        ],
        "Guam": [
            ("capital", "Hagåtña", 144.7540, 13.4750),
            ("city", "Dededo", 144.8361, 13.5178),
            ("heritage", "Ritidian Point", 144.8980, 13.6500),
            ("geo-south", "Guam · Merizo", 144.6720, 13.2680),
            ("park", "War in the Pacific NHP", 144.6920, 13.3900),
        ],
    }

    for order_i, country in enumerate(roster):
        key = norm(country)
        nat = nation_by.get(key)
        # fuzzy: startswith / contains
        if nat is None:
            for nk, f in nation_by.items():
                if key in nk or nk in key:
                    nat = f
                    key = nk
                    country = resolve_name((f.get("properties") or {}).get("name") or country)
                    break
        territory = TERRITORY_SEED.get(country)
        if nat is None and key not in caps and not territory:
            missed.append(country)
            continue

        pois: list[dict] = []  # {role, name, lon, lat, source}

        def add_poi(role: str, name: str, lon: float, lat: float, source: str, extra: dict | None = None) -> None:
            if len(pois) >= 5:
                return
            # dedupe near-duplicates (<25 km)
            for q in pois:
                if haversine_km((q["lon"], q["lat"]), (lon, lat)) < 25:
                    return
            pois.append({
                "role": role,
                "name": name,
                "lon": lon,
                "lat": lat,
                "source": source,
                "extra": extra or {},
            })

        # Territory seed (Bermuda · French Guiana · Guam)
        if territory:
            for role, name, lon, lat in territory:
                add_poi(role, name, lon, lat, "territory-seed")

        # 1) capital
        for f in caps.get(key, [])[:2]:
            p = f.get("properties") or {}
            c = f["geometry"]["coordinates"]
            add_poi("capital", str(p.get("name") or f"{country} capital"), float(c[0]), float(c[1]), "wikipedia-null-core", {"qid": p.get("qid")})

        # 2) major city (not capital)
        for f in cities.get(key, [])[:4]:
            p = f.get("properties") or {}
            c = f["geometry"]["coordinates"]
            add_poi("city", str(p.get("name") or "city"), float(c[0]), float(c[1]), "wikipedia-null-core")

        # 3) mountain
        for f in mountains.get(key, [])[:3]:
            p = f.get("properties") or {}
            c = f["geometry"]["coordinates"]
            add_poi("mountain", str(p.get("name") or "mountain"), float(c[0]), float(c[1]), "wikipedia-null-core")

        # hub for nearest-search
        hub = None
        if pois:
            hub = (pois[0]["lon"], pois[0]["lat"])
        elif nat:
            ex = poly_extremes(nat.get("geometry") or {})
            if "centroid" in ex:
                hub = ex["centroid"]

        if hub:
            # nearest park
            park_pts.sort(key=lambda t: haversine_km(hub, (t[0], t[1])))
            for lon, lat, f in park_pts[:3]:
                if haversine_km(hub, (lon, lat)) > 1800:
                    break
                p = f.get("properties") or {}
                add_poi("park", str(p.get("name") or p.get("label") or "park"), lon, lat, "national-parks-world")
            # nearest world-cad nature/city
            world_pts.sort(key=lambda t: haversine_km(hub, (t[0], t[1])))
            for lon, lat, wk, f in world_pts[:6]:
                if haversine_km(hub, (lon, lat)) > 1500:
                    break
                role = "mountain" if "mountain" in wk else "lake" if "lake" in wk else "park" if "park" in wk else "cave" if "cave" in wk else "city"
                p = f.get("properties") or {}
                add_poi(role, str(p.get("name") or p.get("label") or wk), lon, lat, "world-cad")
            # nearest unesco
            unesco_pts.sort(key=lambda t: haversine_km(hub, (t[0], t[1])))
            for lon, lat, f in unesco_pts[:3]:
                if haversine_km(hub, (lon, lat)) > 1200:
                    break
                p = f.get("properties") or {}
                add_poi("heritage", str(p.get("name") or p.get("label") or "heritage"), lon, lat, "unesco-heritage-cad")

        # 4–5) polygon extremes as geo anchors when still short
        if nat and len(pois) < 3:
            ex = poly_extremes(nat.get("geometry") or {})
            for role in ("centroid", "north", "south", "east", "west"):
                if role not in ex:
                    continue
                lon, lat = ex[role]
                add_poi(f"geo-{role}", f"{country} · {role}", lon, lat, "admin-nations")

        # ensure minimum 3 with extremes even if we have some
        if nat and len(pois) < 3:
            ex = poly_extremes(nat.get("geometry") or {})
            for role in ("north", "south", "east"):
                if len(pois) >= 3:
                    break
                if role in ex:
                    lon, lat = ex[role]
                    add_poi(f"geo-{role}", f"{country} · {role}", lon, lat, "admin-nations")

        if len(pois) < 3:
            missed.append(country)
            continue

        # trim to 5
        pois = pois[:5]
        matched.append(country)
        iso = ((nat or {}).get("properties") or {}).get("iso_a3") if nat else None
        continent = ((nat or {}).get("properties") or {}).get("continent") if nat else None

        poi_ids: list[str] = []
        cue = f"roster #{order_i:03d}"
        for j, q in enumerate(pois):
            pid = f"yakko:{norm(country).replace(' ', '-')}:{q['role']}:{j}"
            poi_ids.append(pid)
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [round(q["lon"], 5), round(q["lat"], 5)]},
                "properties": {
                    "id": pid,
                    "kind": "yakko-poi",
                    "layer": "yakko-nations-poi",
                    "name": q["name"],
                    "label": f"{cue} · {country}" if q["role"] == "capital" else f"{cue} · {q['role']}",
                    "roster_cue": cue,
                    "role": q["role"],
                    "country": country,
                    "yakko_order": order_i,
                    "iso_a3": iso,
                    "continent": continent,
                    "source": q["source"],
                    "tri_mode": "nation-poi",
                    "credit": CREDIT,
                    "law": "Yakko roster · 3–5 POI/nation · triangulate into globe",
                },
            })

        # in-country triangulation: ring + hub spokes (capital/first = hub)
        hub_id = poi_ids[0]
        hub_xy = (pois[0]["lon"], pois[0]["lat"])
        song_hubs.append((country, pois[0]["lon"], pois[0]["lat"]))

        # triangle / fan among first 3
        for a, b in ((0, 1), (1, 2), (2, 0)):
            if b >= len(pois):
                break
            pa, pb = pois[a], pois[b]
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": [
                        [round(pa["lon"], 5), round(pa["lat"], 5)],
                        [round(pb["lon"], 5), round(pb["lat"], 5)],
                    ],
                },
                "properties": {
                    "id": f"yakko-tri:{norm(country).replace(' ', '-')}:{a}-{b}",
                    "kind": "yakko-tri-edge",
                    "layer": "yakko-nations-poi",
                    "name": f"{country} tri {pois[a]['role']}↔{pois[b]['role']}",
                    "label": f"{cue} · tri",
                    "roster_cue": cue,
                    "country": country,
                    "yakko_order": order_i,
                    "tri_mode": "in-nation",
                    "from_role": pois[a]["role"],
                    "to_role": pois[b]["role"],
                    "dist_km": round(haversine_km((pa["lon"], pa["lat"]), (pb["lon"], pb["lat"])), 1),
                    "bearing_deg": round(bearing_deg((pa["lon"], pa["lat"]), (pb["lon"], pb["lat"])), 1),
                    "credit": CREDIT,
                },
            })
        # extra spokes from hub to POI 3 and 4
        for j in range(3, len(pois)):
            pb = pois[j]
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": [
                        [round(hub_xy[0], 5), round(hub_xy[1], 5)],
                        [round(pb["lon"], 5), round(pb["lat"], 5)],
                    ],
                },
                "properties": {
                    "id": f"yakko-spoke:{norm(country).replace(' ', '-')}:0-{j}",
                    "kind": "yakko-tri-edge",
                    "layer": "yakko-nations-poi",
                    "name": f"{country} spoke → {pb['role']}",
                    "label": f"{cue} · spoke",
                    "roster_cue": cue,
                    "country": country,
                    "yakko_order": order_i,
                    "tri_mode": "hub-spoke",
                    "from_id": hub_id,
                    "to_role": pb["role"],
                    "dist_km": round(haversine_km(hub_xy, (pb["lon"], pb["lat"])), 1),
                    "bearing_deg": round(bearing_deg(hub_xy, (pb["lon"], pb["lat"])), 1),
                    "credit": CREDIT,
                },
            })

    # Song-order capital path (WAN trace of the roster — place names only)
    for i in range(len(song_hubs) - 1):
        a_name, a_lon, a_lat = song_hubs[i]
        b_name, b_lon, b_lat = song_hubs[i + 1]
        cue_a = f"roster #{i:03d}"
        cue_b = f"roster #{i + 1:03d}"
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(a_lon, 5), round(a_lat, 5)],
                    [round(b_lon, 5), round(b_lat, 5)],
                ],
            },
            "properties": {
                "id": f"yakko-path:{i}",
                "kind": "yakko-song-path",
                "layer": "yakko-nations-poi",
                "name": f"{a_name} → {b_name}",
                "label": f"{cue_a} → {cue_b}",
                "roster_cue": cue_a,
                "roster_cue_to": cue_b,
                "tri_mode": "roster-path",
                "from_country": a_name,
                "to_country": b_name,
                "yakko_order": i,
                "dist_km": round(haversine_km((a_lon, a_lat), (b_lon, b_lat)), 1),
                "bearing_deg": round(bearing_deg((a_lon, a_lat), (b_lon, b_lat)), 1),
                "credit": CREDIT,
                "law": "roster order capital path · geographic roll call",
            },
        })

    # Credit pin at Null Island portal — scrub start of the roll call
    features.append({
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
        "properties": {
            "id": "yakko:credit:null-island",
            "kind": "yakko-credit",
            "layer": "yakko-nations-poi",
            "name": CREDIT_SHORT,
            "label": "cue · START",
            "roster_cue": "roster #000",
            "tri_mode": "credit",
            "credit": CREDIT,
            "law": "credit only · no lyric text · place-name roster",
        },
    })

    fc = {
        "type": "FeatureCollection",
        "name": "yakko-nations-poi",
        "properties": {
            "kind": "yakko-nations-poi",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Yakko geographic roster · 3–5 POI/nation · triangulate into globe GIS",
            "credit": CREDIT,
            "credit_short": CREDIT_SHORT,
            "nations_matched": len(matched),
            "nations_missed": len(missed),
            "poi_target": "3–5 per nation",
            "source": "place-name roster inspired by Yakko's World (Animaniacs · WB) + local OSINT plates · no lyric text",
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, indent=2) + "\n")

    poi_n = sum(1 for f in features if (f.get("properties") or {}).get("kind") == "yakko-poi")
    edge_n = sum(1 for f in features if (f.get("properties") or {}).get("kind") == "yakko-tri-edge")
    path_n = sum(1 for f in features if (f.get("properties") or {}).get("kind") == "yakko-song-path")
    meta = {
        "ts": now,
        "out": str(OUT.relative_to(ROOT)),
        "nations_matched": matched,
        "nations_missed": missed,
        "counts": {
            "nations": len(matched),
            "poi": poi_n,
            "tri_edges": edge_n,
            "roster_path_edges": path_n,
            "features": len(features),
            "avg_poi_per_nation": round(poi_n / max(1, len(matched)), 2),
        },
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta["counts"], indent=2))
    print("missed", len(missed), missed[:20])
    print("→", OUT)


if __name__ == "__main__":
    main()

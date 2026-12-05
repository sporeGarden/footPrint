#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Wikipedia NULL CENTER — every national capital + every state/province capital.

Eats Wikidata (coords) + English Wikipedia article links.
Traces every capital BACK to NULL CENTER = Earth's core = Wikipedia null-space.

  NULL CENTER mouth on the map = Null Island (0°, 0°) — portal into the core.
  Law: Wikipedia lives at the CENTER CORE of the Earth; names radiate OUT;
       capitals TRACE IN along the spokes.
"""
from __future__ import annotations

import json
import math
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality"
OUT.mkdir(parents=True, exist_ok=True)
EXISTING = OUT / "wikipedia-null-core.geojson"

SPARQL = "https://query.wikidata.org/sparql"
UA = "FootPrintGaia/1.0 (sovereign OSINT null-core capitals; https://primals.eco; water-lock local)"
POINT_RE = re.compile(r"Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)")

# Surface mouth of Earth's null-core (Wikipedia) — Null Island portal
NULL_CENTER_LON = 0.0
NULL_CENTER_LAT = 0.0
NULL_CENTER_WIKI = "https://en.wikipedia.org/wiki/Wikipedia"
NULL_CENTER_QID = "Q52"  # Wikipedia


def sparql(query: str, retries: int = 4) -> list[dict]:
    data = urllib.parse.urlencode({"format": "json", "query": query}).encode()
    req = urllib.request.Request(
        SPARQL,
        data=data,
        headers={"User-Agent": UA, "Accept": "application/sparql-results+json"},
        method="POST",
    )
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                payload = json.loads(r.read().decode())
            return payload.get("results", {}).get("bindings", [])
        except Exception as e:  # noqa: BLE001
            last_err = e
            time.sleep(2.0 * (attempt + 1))
    raise RuntimeError(f"SPARQL failed: {last_err}")


def parse_point(wkt: str) -> tuple[float, float] | None:
    m = POINT_RE.search(wkt or "")
    if not m:
        return None
    lon, lat = float(m.group(1)), float(m.group(2))
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        return None
    return lon, lat


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


# ── SPARQL: national capitals (sovereign states) ────────────────────────────
Q_NATIONAL = """
SELECT DISTINCT ?item ?itemLabel ?coord ?article ?country ?countryLabel ?iso WHERE {
  ?country wdt:P31 wd:Q6256;
           wdt:P36 ?item.
  OPTIONAL { ?country wdt:P297 ?iso. }
  ?item wdt:P625 ?coord.
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
"""

# First-level admin capitals for a VALUES batch of countries (avoids 504)
Q_STATE_BATCH = """
SELECT DISTINCT ?item ?itemLabel ?coord ?article ?admin ?adminLabel ?country ?countryLabel WHERE {{
  VALUES ?country {{ {countries} }}
  ?admin wdt:P31/wdt:P279* wd:Q10864048;
         wdt:P17 ?country;
         wdt:P36 ?item.
  ?item wdt:P625 ?coord.
  OPTIONAL {{
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
}}
"""

# US states explicitly (belt-and-suspenders — Q35657)
Q_US_STATE = """
SELECT DISTINCT ?item ?itemLabel ?coord ?article ?admin ?adminLabel WHERE {
  ?admin wdt:P31 wd:Q35657;
         wdt:P36 ?item.
  ?item wdt:P625 ?coord.
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  BIND(wd:Q30 AS ?country)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
"""


def country_qids_from_existing(feats: list[dict]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for f in feats:
        p = f.get("properties") or {}
        if p.get("wiki_class") != "country":
            continue
        q = str(p.get("qid") or "")
        if q.startswith("Q") and q not in seen:
            seen.add(q)
            out.append(q)
    return out


def fetch_state_capitals_batched(country_qids: list[str], batch_size: int = 12) -> list[dict]:
    """World state/province capitals — batched SPARQL to dodge gateway timeouts."""
    feats: list[dict] = []
    have: set[str] = set()
    if not country_qids:
        print("  no country QIDs for state batch")
        return feats
    batches = [
        country_qids[i : i + batch_size] for i in range(0, len(country_qids), batch_size)
    ]
    print(f"SPARQL state-capital · {len(country_qids)} countries · {len(batches)} batches…")
    for bi, batch in enumerate(batches, 1):
        values = " ".join(f"wd:{q}" for q in batch)
        query = Q_STATE_BATCH.format(countries=values)
        try:
            rows = sparql(query)
        except Exception as e:  # noqa: BLE001
            print(f"  batch {bi}/{len(batches)} FAIL: {e}")
            time.sleep(1.5)
            # retry once with half batch
            mid = max(1, len(batch) // 2)
            for half in (batch[:mid], batch[mid:]):
                if not half:
                    continue
                values = " ".join(f"wd:{q}" for q in half)
                try:
                    rows = sparql(Q_STATE_BATCH.format(countries=values))
                except Exception as e2:  # noqa: BLE001
                    print(f"    half-FAIL: {e2}")
                    continue
                for row in rows:
                    feat = capital_feature("state-capital", row)
                    if not feat:
                        continue
                    key = feat["properties"]["id"]
                    if key in have:
                        continue
                    have.add(key)
                    feats.append(feat)
            time.sleep(0.5)
            continue
        n = 0
        for row in rows:
            feat = capital_feature("state-capital", row)
            if not feat:
                continue
            key = feat["properties"]["id"]
            if key in have:
                continue
            have.add(key)
            feats.append(feat)
            n += 1
        print(f"  batch {bi}/{len(batches)} +{n} (raw {len(rows)}) · total {len(feats)}")
        time.sleep(0.55)
    return feats


def capital_feature(
    kind: str,
    row: dict,
    *,
    country_fallback: str | None = None,
) -> dict | None:
    item = row.get("item", {}).get("value")
    label = row.get("itemLabel", {}).get("value")
    coord = row.get("coord", {}).get("value")
    if not item or not label or not coord:
        return None
    pt = parse_point(coord)
    if not pt:
        return None
    lon, lat = pt
    article = row.get("article", {}).get("value")
    props: dict = {
        "id": f"wiki-{qid(item)}",
        "qid": qid(item),
        "name": label,
        "kind": "wikipedia-place",
        "wiki_class": kind,
        "null_core": True,
        "null_center_trace": True,
        "t": 0,
        "layer": "wikipedia-null-core",
        "source": "Wikidata SPARQL + English Wikipedia",
        "law": "capital → NULL CENTER (Earth core · Wikipedia)",
    }
    if article:
        props["wikipedia"] = article
        props["wiki_title"] = urllib.parse.unquote(article.rsplit("/", 1)[-1].replace("_", " "))
    country = row.get("countryLabel", {}).get("value") or country_fallback
    if country:
        props["country"] = country
    if "iso" in row:
        props["iso"] = row["iso"]["value"]
    if "adminLabel" in row:
        props["admin"] = row["adminLabel"]["value"]
        props["admin_qid"] = qid(row.get("admin", {}).get("value", "")) if row.get("admin") else None
    # bearing / distance to null center (great-circle approx)
    props["null_bearing_deg"] = round(bearing_deg(lat, lon, NULL_CENTER_LAT, NULL_CENTER_LON), 2)
    props["null_dist_km"] = round(haversine_km(lat, lon, NULL_CENTER_LAT, NULL_CENTER_LON), 1)
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": props,
    }


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    φ1, φ2 = math.radians(lat1), math.radians(lat2)
    Δλ = math.radians(lon2 - lon1)
    y = math.sin(Δλ) * math.cos(φ2)
    x = math.cos(φ1) * math.sin(φ2) - math.sin(φ1) * math.cos(φ2) * math.cos(Δλ)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def null_center_feature(now: str) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [NULL_CENTER_LON, NULL_CENTER_LAT]},
        "properties": {
            "id": "wiki-null-center",
            "qid": NULL_CENTER_QID,
            "name": "NULL CENTER · Wikipedia",
            "kind": "wikipedia-place",
            "wiki_class": "null-center",
            "null_core": True,
            "null_center": True,
            "t": 0,
            "depth": "Earth core",
            "portal": "Null Island (0°,0°) · mouth into the core",
            "wikipedia": NULL_CENTER_WIKI,
            "wiki_title": "Wikipedia",
            "layer": "wikipedia-null-core",
            "source": "Earth core · Wikipedia null-space",
            "law": "Wikipedia is the NULL SPACE at the CENTER CORE of the Earth — all names radiate OUT; capitals TRACE IN",
            "updated": now,
        },
    }


def trace_feature(cap: dict) -> dict:
    p = cap["properties"]
    lon, lat = cap["geometry"]["coordinates"]
    return {
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [[lon, lat], [NULL_CENTER_LON, NULL_CENTER_LAT]],
        },
        "properties": {
            "id": f"wiki-null-trace-{p['qid']}",
            "qid": p["qid"],
            "name": f"{p['name']} → NULL CENTER",
            "kind": "wikipedia-null-trace",
            "wiki_class": "null-trace",
            "null_core": True,
            "from_class": p.get("wiki_class"),
            "from_name": p.get("name"),
            "country": p.get("country"),
            "admin": p.get("admin"),
            "wikipedia": p.get("wikipedia"),
            "null_bearing_deg": p.get("null_bearing_deg"),
            "null_dist_km": p.get("null_dist_km"),
            "t": 0,
            "layer": "wikipedia-null-core",
            "source": "capital → Earth core (Wikipedia)",
            "law": "trace IN to NULL CENTER",
        },
    }


PRIORITY = {
    "null-center": 100,
    "null-trace": 5,
    "capital": 80,
    "state-capital": 70,
    "country": 60,
    "continent": 55,
    "heritage": 40,
    "city": 30,
    "mountain": 20,
    "unesco-bridge": 25,
}


def merge_features(existing: list[dict], incoming: list[dict]) -> list[dict]:
    by_id: dict[str, dict] = {}
    for f in existing:
        pid = str((f.get("properties") or {}).get("id") or "")
        if pid:
            by_id[pid] = f
    for f in incoming:
        p = f.get("properties") or {}
        pid = str(p.get("id") or "")
        if not pid:
            continue
        if pid not in by_id:
            by_id[pid] = f
            continue
        old = by_id[pid]
        op = old.get("properties") or {}
        old_p = PRIORITY.get(str(op.get("wiki_class")), 0)
        new_p = PRIORITY.get(str(p.get("wiki_class")), 0)
        if new_p >= old_p:
            # keep richer wiki link
            if op.get("wikipedia") and not p.get("wikipedia"):
                p["wikipedia"] = op["wikipedia"]
                p["wiki_title"] = op.get("wiki_title")
            by_id[pid] = f
        elif p.get("wikipedia") and not op.get("wikipedia"):
            op["wikipedia"] = p["wikipedia"]
            op["wiki_title"] = p.get("wiki_title")
            old["properties"] = op
    return list(by_id.values())


def fetch_kind(kind: str, query: str, country_fallback: str | None = None) -> list[dict]:
    print(f"SPARQL {kind}…")
    rows = sparql(query)
    feats: list[dict] = []
    seen: set[str] = set()
    for row in rows:
        feat = capital_feature(kind, row, country_fallback=country_fallback)
        if not feat:
            continue
        key = feat["properties"]["id"]
        if key in seen:
            continue
        seen.add(key)
        feats.append(feat)
    print(f"  +{len(feats)} (raw {len(rows)})")
    return feats


def main() -> None:
    now = datetime.now(timezone.utc).isoformat()
    existing_feats: list[dict] = []
    existing_meta: dict = {}
    if EXISTING.exists():
        old = json.loads(EXISTING.read_text())
        existing_feats = list(old.get("features") or [])
        existing_meta = dict(old.get("properties") or {})
        print(f"loaded existing {len(existing_feats)} features")

    capitals: list[dict] = []
    try:
        capitals.extend(fetch_kind("capital", Q_NATIONAL))
    except Exception as e:  # noqa: BLE001
        print(f"  FAIL national: {e}")
    time.sleep(0.8)

    # Prefer country QIDs from national capital rows + existing plate
    country_qids = country_qids_from_existing(existing_feats)
    for f in capitals:
        # national query doesn't put country QID on capital — fill from existing
        pass
    # also pull country QIDs mentioned on existing capital features via iso plate
    if not country_qids:
        # fallback hard list of big federations if plate empty
        country_qids = [
            "Q30", "Q16", "Q155", "Q414", "Q96", "Q668", "Q252", "Q833", "Q869",
            "Q148", "Q159", "Q183", "Q142", "Q145", "Q38", "Q29", "Q55", "Q408",
            "Q17", "Q884", "Q865", "Q928", "Q843", "Q794", "Q794", "Q258", "Q1033",
        ]
    try:
        states = fetch_state_capitals_batched(country_qids, batch_size=10)
        have = {f["properties"]["id"] for f in capitals}
        for f in states:
            if f["properties"]["id"] not in have:
                capitals.append(f)
                have.add(f["properties"]["id"])
    except Exception as e:  # noqa: BLE001
        print(f"  FAIL state-batched: {e}")
    time.sleep(0.5)
    try:
        us = fetch_kind("state-capital", Q_US_STATE, country_fallback="United States")
        have = {f["properties"]["id"] for f in capitals}
        for f in us:
            if f["properties"]["id"] not in have:
                capitals.append(f)
                have.add(f["properties"]["id"])
        print(f"  US belt merged · state-capital total {sum(1 for f in capitals if f['properties']['wiki_class']=='state-capital')}")
    except Exception as e:  # noqa: BLE001
        print(f"  FAIL us-state: {e}")

    # Drop old null-center / null-traces so we rebuild them clean
    existing_feats = [
        f
        for f in existing_feats
        if str((f.get("properties") or {}).get("wiki_class"))
        not in {"null-center", "null-trace"}
        and str((f.get("properties") or {}).get("kind")) != "wikipedia-null-trace"
    ]

    center = null_center_feature(now)
    traces = [trace_feature(c) for c in capitals]

    incoming = [center, *capitals, *traces]
    merged = merge_features(existing_feats, incoming)

    by_class: dict[str, int] = {}
    for f in merged:
        wc = str((f.get("properties") or {}).get("wiki_class") or "other")
        by_class[wc] = by_class.get(wc, 0) + 1

    n_cap = by_class.get("capital", 0)
    n_state = by_class.get("state-capital", 0)
    n_trace = by_class.get("null-trace", 0)

    gj = {
        "type": "FeatureCollection",
        "name": "wikipedia-null-core",
        "properties": {
            **existing_meta,
            "kind": "wikipedia-null-core",
            "updated": now,
            "principle": "Wikipedia is the NULL CORE / NULL SPACE at the CENTER of the Earth",
            "null_center": {
                "lon": NULL_CENTER_LON,
                "lat": NULL_CENTER_LAT,
                "portal": "Null Island",
                "depth": "Earth core",
                "wikipedia": NULL_CENTER_WIKI,
                "qid": NULL_CENTER_QID,
            },
            "law": "capitals TRACE IN → NULL CENTER · names radiate OUT from Wikipedia",
            "golden_rule": "AU",
            "time_null": 0,
            "count": len(merged),
            "by_class": by_class,
            "national_capitals": n_cap,
            "state_capitals": n_state,
            "null_traces": n_trace,
            "with_wikipedia": sum(
                1 for f in merged if (f.get("properties") or {}).get("wikipedia")
            ),
            "osint": [
                "Wikidata Query Service (SPARQL) — national P36 · state/province P36",
                "English Wikipedia article links",
                "NULL CENTER = Earth core = Wikipedia (Q52) via Null Island portal",
            ],
            "water_lock": "OSINT pours IN · processing stays local · nothing seeps to provider",
        },
        "features": merged,
    }
    EXISTING.write_text(json.dumps(gj))
    print(
        f"wrote {EXISTING} · {len(merged)} places · "
        f"national={n_cap} state={n_state} traces={n_trace} · null-center ON"
    )

    plate = {
        "kind": "wikipedia-null-core-plate",
        "updated": now,
        "count": len(merged),
        "by_class": by_class,
        "national_capitals": n_cap,
        "state_capitals": n_state,
        "null_traces": n_trace,
        "hud": "NULL CENTER · Wikipedia @ Earth core · capitals TRACE IN",
        "law": "Wikipedia is the NULL SPACE at the CENTER CORE of the Earth",
    }
    (OUT / "wikipedia-null-core-plate.json").write_text(json.dumps(plate, indent=2))


if __name__ == "__main__":
    main()

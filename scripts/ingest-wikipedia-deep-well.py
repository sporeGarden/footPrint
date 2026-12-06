#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Wikipedia DEEP WELL — the well Gaia drinks from.

Law: Wikipedia is the deep well. Null-core is the mouth (t=0). Deep-well expands
OUTWARD through Wikidata P625 + enwiki sitelinks, then pours article extracts
into HUD intake for local mastication (water lock — nothing seeps out).

Resume-safe: state file tracks completed waves; re-runs add missing classes.
Shards live under public/data/reality/wikipedia-deep-well/ · merged plate for GIS.
"""
from __future__ import annotations

import sys
try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REAL = ROOT / "public" / "data" / "reality"
SHARD_DIR = REAL / "wikipedia-deep-well"
OUT = REAL / "wikipedia-deep-well.geojson"
META = REAL / "wikipedia-deep-well-ingest.json"
STATE = REAL / "wikipedia-deep-well-state.json"
NULL_CORE = REAL / "wikipedia-null-core.geojson"

ECO = ROOT.parents[1]
INTAKE = ECO / "infra" / "hud" / "site" / "public" / "data" / "intake"
INTAKE.mkdir(parents=True, exist_ok=True)
SHARD_DIR.mkdir(parents=True, exist_ok=True)
REAL.mkdir(parents=True, exist_ok=True)

SPARQL = "https://query.wikidata.org/sparql"
MW = "https://en.wikipedia.org/w/api.php"
UA = "FootPrintGaia/1.0 (sovereign Wikipedia deep-well; https://primals.eco; water-lock local)"
POINT_RE = re.compile(r"Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)")

# Wave catalog — geolocated enwiki. Limits keep WDQS alive; raise over time.
WAVES: list[tuple[str, str, int]] = [
    # (wiki_class, SPARQL body without SELECT wrapper extras, LIMIT)
    (
        "city-mid",
        """
SELECT ?item ?itemLabel ?coord ?article ?pop WHERE {
  ?item wdt:P31 wd:Q515;
        wdt:P625 ?coord;
        wdt:P1082 ?pop.
  FILTER(?pop >= 100000 && ?pop < 1000000)
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        8000,
    ),
    (
        "city-small",
        """
SELECT ?item ?itemLabel ?coord ?article ?pop WHERE {
  ?item wdt:P31 wd:Q515;
        wdt:P625 ?coord;
        wdt:P1082 ?pop.
  FILTER(?pop >= 50000 && ?pop < 100000)
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        6000,
    ),
    (
        "town",
        """
SELECT ?item ?itemLabel ?coord ?article ?pop WHERE {
  ?item wdt:P31 wd:Q3957;
        wdt:P625 ?coord.
  OPTIONAL { ?item wdt:P1082 ?pop. }
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "village",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q532;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "river",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q4022;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "lake",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q23397;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "island",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q23442;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "volcano",
        """
SELECT ?item ?itemLabel ?coord ?article ?elev WHERE {
  ?item wdt:P31 wd:Q8072;
        wdt:P625 ?coord.
  OPTIONAL { ?item wdt:P2044 ?elev. }
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "mountain-mid",
        """
SELECT ?item ?itemLabel ?coord ?article ?elev WHERE {
  ?item wdt:P31 wd:Q8502;
        wdt:P625 ?coord;
        wdt:P2044 ?elev.
  FILTER(?elev >= 2000 && ?elev < 5000)
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "archaeological",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q839954;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        5000,
    ),
    (
        "battle",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q178561;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "university",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q3918;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "airport",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q1248784;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "museum",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q33506;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3500,
    ),
    (
        "castle",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q23413;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "forest",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q4421;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "desert",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q8514;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        1500,
    ),
    (
        "glacier",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q35666;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2000,
    ),
    (
        "sea",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q165;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        800,
    ),
    (
        "bay",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q39594;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2000,
    ),
    (
        "waterfall",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q34038;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2000,
    ),
    (
        "cave",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q35509;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2000,
    ),
    (
        "dam",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q12323;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "bridge",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q12280;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "port",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q44782;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "railway-station",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q55488;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "library",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q7075;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "hospital",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q16917;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "temple",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q44539;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "church",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q16970;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        4000,
    ),
    (
        "mosque",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q32815;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "synagogue",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q34627;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        1500,
    ),
    (
        "park",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q22698;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3500,
    ),
    (
        "nature-reserve",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q179049;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "crater",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q204963;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        1500,
    ),
    (
        "mine",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q820477;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "power-station",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q159719;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "stadium",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q483110;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        3000,
    ),
    (
        "lighthouse",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q39715;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2500,
    ),
    (
        "peninsula",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q34763;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        1500,
    ),
    (
        "canal",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q12284;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        2000,
    ),
    (
        "shipwreck",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q852190;
        wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        1500,
    ),
    (
        "human-ages-bridge",
        """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  VALUES ?item {
    wd:Q83267 wd:Q3519 wd:Q5684 wd:Q168757 wd:Q41229 wd:Q42614
    wd:Q43332 wd:Q172978 wd:Q79876 wd:Q48294 wd:Q1297 wd:Q84
    wd:Q90 wd:Q220 wd:Q406 wd:Q1519 wd:Q956 wd:Q61
    wd:Q65 wd:Q270 wd:Q64 wd:Q2807 wd:Q1355 wd:Q1490
  }
  ?item wdt:P625 ?coord.
  ?article schema:about ?item;
           schema:isPartOf <https://en.wikipedia.org/>.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
        100,
    ),
]


def sparql(query: str, retries: int = 2) -> list[dict]:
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
            with urllib.request.urlopen(req, timeout=90) as r:
                payload = json.loads(r.read().decode())
            return payload.get("results", {}).get("bindings", [])
        except Exception as e:  # noqa: BLE001
            last_err = e
            time.sleep(2.5 * (attempt + 1))
    raise RuntimeError(f"SPARQL failed: {last_err}")


def mw_get(params: dict, retries: int = 3) -> dict:
    q = urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(
        f"{MW}?{q}",
        headers={"User-Agent": UA},
        method="GET",
    )
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode())
        except Exception as e:  # noqa: BLE001
            last_err = e
            time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"MediaWiki failed: {last_err}")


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


def load_state() -> dict:
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {"completed_waves": [], "failed_waves": {}, "qid_count": 0}


def save_state(state: dict) -> None:
    STATE.write_text(json.dumps(state, indent=2) + "\n")


def row_feature(kind: str, row: dict) -> dict | None:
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
        "deep_well": True,
        "layer": "wikipedia-deep-well",
        "source": "Wikidata SPARQL + English Wikipedia",
        "law": "deep well · drink · build",
    }
    if article:
        props["wikipedia"] = article
        props["wiki_title"] = urllib.parse.unquote(article.rsplit("/", 1)[-1].replace("_", " "))
    if "pop" in row:
        try:
            props["population"] = int(float(row["pop"]["value"]))
        except ValueError:
            pass
    if "elev" in row:
        try:
            props["elev_m"] = float(row["elev"]["value"])
        except ValueError:
            pass
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": props,
    }


def seed_from_null_core(seen: set[str], feats: list[dict]) -> int:
    if not NULL_CORE.exists():
        return 0
    core = json.loads(NULL_CORE.read_text())
    n = 0
    for f in core.get("features", []):
        p = f.get("properties") or {}
        q = str(p.get("qid") or p.get("id") or "")
        if not q or q in seen:
            continue
        # skip traces for the deep-well plate (spokes stay in null-core)
        if p.get("wiki_class") == "null-trace":
            continue
        g = f.get("geometry")
        if not g or g.get("type") != "Point":
            continue
        seen.add(q if q.startswith("Q") else q.replace("wiki-", ""))
        key = p.get("qid") or (q[5:] if q.startswith("wiki-") else q)
        seen.add(str(key))
        props = {
            **{k: v for k, v in p.items() if k not in ("layer",)},
            "layer": "wikipedia-deep-well",
            "deep_well": True,
            "from_null_core": True,
            "wiki_class": p.get("wiki_class") or "null-core",
            "kind": "wikipedia-place",
        }
        if "qid" in props:
            seen.add(str(props["qid"]))
        feats.append({"type": "Feature", "geometry": g, "properties": props})
        n += 1
    return n


def run_wave(kind: str, body: str, limit: int) -> list[dict]:
    q = body.strip()
    if "LIMIT" not in q.upper():
        q = q.rstrip() + f"\nLIMIT {limit}\n"
    rows = sparql(q)
    out: list[dict] = []
    for row in rows:
        feat = row_feature(kind, row)
        if feat:
            out.append(feat)
    return out


def pour_intake(titles: list[str], tag: str) -> int:
    """Pull article extracts into HUD intake — drink into the water lock."""
    poured = 0
    # batch up to 20 titles
    for i in range(0, len(titles), 20):
        batch = titles[i : i + 20]
        try:
            data = mw_get(
                {
                    "action": "query",
                    "prop": "extracts|coordinates|info|pageprops",
                    "exintro": "1",
                    "explaintext": "1",
                    "exlimit": "20",
                    "inprop": "url",
                    "titles": "|".join(batch),
                    "redirects": "1",
                }
            )
        except Exception as e:  # noqa: BLE001
            print(f"  intake FAIL {tag}: {e}")
            continue
        pages = (data.get("query") or {}).get("pages") or {}
        ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        for page in pages.values():
            if "missing" in page or page.get("pageid", -1) < 0:
                continue
            title = page.get("title") or "unknown"
            extract = (page.get("extract") or "").strip()
            if len(extract) < 40:
                continue
            safe = re.sub(r"[^a-zA-Z0-9._-]+", "_", title)[:80]
            path = INTAKE / f"wikipedia-{tag}-{safe}-{ts}.json"
            payload = {
                "ts": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "source": "en.wikipedia.org",
                "blackhole": "wikipedia-deep-well",
                "title": title,
                "pageid": page.get("pageid"),
                "url": page.get("fullurl") or f"https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
                "extract": extract[:8000],
                "coordinates": page.get("coordinates"),
                "water_lock": "OSINT IN · process local · never seep",
            }
            path.write_text(json.dumps(payload, indent=2) + "\n")
            poured += 1
        time.sleep(0.4)
    return poured


def pour_random_intake(n: int = 40) -> int:
    poured = 0
    for _ in range(max(1, n // 10)):
        try:
            data = mw_get(
                {
                    "action": "query",
                    "generator": "random",
                    "grnnamespace": "0",
                    "grnlimit": "10",
                    "prop": "extracts|coordinates|info",
                    "exintro": "1",
                    "explaintext": "1",
                    "exlimit": "10",
                    "inprop": "url",
                }
            )
        except Exception as e:  # noqa: BLE001
            print(f"  random intake FAIL: {e}")
            break
        pages = (data.get("query") or {}).get("pages") or {}
        ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        for page in pages.values():
            title = page.get("title") or "unknown"
            extract = (page.get("extract") or "").strip()
            if len(extract) < 40:
                continue
            safe = re.sub(r"[^a-zA-Z0-9._-]+", "_", title)[:80]
            path = INTAKE / f"wikipedia-random-{safe}-{ts}.json"
            if path.exists():
                continue
            path.write_text(
                json.dumps(
                    {
                        "ts": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                        "source": "en.wikipedia.org",
                        "blackhole": "wikipedia-deep-well",
                        "mode": "random",
                        "title": title,
                        "pageid": page.get("pageid"),
                        "url": page.get("fullurl"),
                        "extract": extract[:8000],
                        "coordinates": page.get("coordinates"),
                        "water_lock": "OSINT IN · process local · never seep",
                    },
                    indent=2,
                )
                + "\n"
            )
            poured += 1
        time.sleep(0.5)
    return poured


def continuum_feature(count: int, by_class: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
        "properties": {
            "id": "wiki-deep-well-continuum",
            "kind": "wikipedia-deep-well-continuum",
            "name": "Wikipedia deep well",
            "wiki_class": "deep-well-mouth",
            "featured": True,
            "layer": "wikipedia-deep-well",
            "count": count,
            "by_class": by_class,
            "law": "THE DEEP WELL WE DRINK FROM · null-core mouth · expand forever",
            "wikipedia": "https://en.wikipedia.org/wiki/Wikipedia",
            "qid": "Q52",
        },
    }


def main() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    state = load_state()
    completed = set(state.get("completed_waves") or [])
    failed = dict(state.get("failed_waves") or {})

    feats: list[dict] = []
    seen: set[str] = set()
    by_class: Counter[str] = Counter()

    def absorb_feature(f: dict) -> bool:
        p = f.get("properties") or {}
        if p.get("kind") == "wikipedia-deep-well-continuum":
            return False
        q = str(p.get("qid") or "")
        if q and q in seen:
            return False
        if q:
            seen.add(q)
        feats.append(f)
        by_class[str(p.get("wiki_class") or "unknown")] += 1
        return True

    # Load prior plate if present (resume accumulate)
    if OUT.exists():
        prev = json.loads(OUT.read_text())
        for f in prev.get("features", []):
            absorb_feature(f)
        print(f"resume prior plate · {len(feats)} features")
    else:
        # recover shards after mid-run kill
        for shard in sorted(SHARD_DIR.glob("*.geojson")):
            data = json.loads(shard.read_text())
            n = 0
            for f in data.get("features", []):
                if absorb_feature(f):
                    n += 1
            print(f"resume shard {shard.name} · +{n}")

    seeded = seed_from_null_core(seen, feats)
    if seeded:
        by_class["from-null-core"] += seeded
        print(f"seeded null-core · +{seeded}")

    wave_results: dict[str, int] = {}
    for kind, body, limit in WAVES:
        if kind in completed and (SHARD_DIR / f"{kind}.geojson").exists():
            print(f"skip {kind} (done)")
            continue
        print(f"WAVE {kind} LIMIT {limit}…")
        try:
            got = run_wave(kind, body, limit)
        except Exception as e:  # noqa: BLE001
            print(f"  FAIL {kind}: {e}")
            failed[kind] = str(e)
            save_state({**state, "completed_waves": sorted(completed), "failed_waves": failed, "qid_count": len(seen)})
            time.sleep(2.0)
            continue
        added = 0
        shard_feats: list[dict] = []
        for feat in got:
            q = feat["properties"]["qid"]
            if q in seen:
                continue
            seen.add(q)
            feats.append(feat)
            shard_feats.append(feat)
            by_class[kind] += 1
            added += 1
        (SHARD_DIR / f"{kind}.geojson").write_text(
            json.dumps(
                {
                    "type": "FeatureCollection",
                    "name": f"wikipedia-deep-well:{kind}",
                    "properties": {"wiki_class": kind, "ts": now, "count": len(shard_feats)},
                    "features": shard_feats,
                }
            )
        )
        completed.add(kind)
        failed.pop(kind, None)
        wave_results[kind] = added
        print(f"  +{added} (raw {len(got)}) · well={len(seen)}")
        save_state(
            {
                "ts": now,
                "completed_waves": sorted(completed),
                "failed_waves": failed,
                "qid_count": len(seen),
                "last_wave": kind,
            }
        )
        time.sleep(0.8)

    # Continuum mouth
    feats = [f for f in feats if (f.get("properties") or {}).get("kind") != "wikipedia-deep-well-continuum"]
    feats.insert(0, continuum_feature(len(feats), dict(by_class)))

    with_wiki = sum(1 for f in feats if (f.get("properties") or {}).get("wikipedia"))
    gj = {
        "type": "FeatureCollection",
        "name": "wikipedia-deep-well",
        "properties": {
            "kind": "wikipedia-deep-well",
            "ts": now,
            "identity": "gaia@home",
            "principle": "Wikipedia is the DEEP WELL we drink from — expand · pour · masticate local",
            "law": "null-core = mouth · deep-well = ocean · intake = drink · ollama = build",
            "count": len(feats),
            "by_class": dict(by_class),
            "with_wikipedia": with_wiki,
            "waves_done": sorted(completed),
            "waves_failed": failed,
            "null_core": "/data/reality/wikipedia-null-core.geojson",
            "shards": "/data/reality/wikipedia-deep-well/",
            "water_lock": "OSINT pours IN · processing stays local · nothing seeps to provider",
            "osint": [
                "Wikidata Query Service (SPARQL P625 + enwiki)",
                "MediaWiki API extracts → HUD intake",
                "null-core seed",
            ],
        },
        "features": feats,
    }
    OUT.write_text(json.dumps(gj))
    print(f"→ {OUT} · {len(feats)} features")

    # Drink: curated human-ages/history titles + random pour
    drink_titles = [
        "Human_evolution",
        "Out_of_Africa_theory",
        "Fertile_Crescent",
        "Epic_of_Gilgamesh",
        "Uruk",
        "Bronze_Age",
        "Iron_Age",
        "Neolithic",
        "Sumer",
        "Mesopotamia",
        "Ancient_Egypt",
        "Indus_Valley_Civilisation",
        "Shang_dynasty",
        "Classical_antiquity",
        "Middle_Ages",
        "Age_of_Discovery",
        "Columbian_exchange",
        "Industrial_Revolution",
        "Information_Age",
        "Wikipedia",
        "Wikidata",
        "Null_Island",
        "Pangaea",
        "Chicxulub_crater",
        "Plate_tectonics",
        "Homo_sapiens",
        "Writing_system",
        "Library_of_Alexandria",
        "Silk_Road",
        "Printing_press",
        "Internet",
        "World_Wide_Web",
    ]
    print("pour intake (curated)…")
    poured_c = pour_intake(drink_titles, "well")
    print(f"  curated +{poured_c}")
    print("pour intake (random)…")
    poured_r = pour_random_intake(50)
    print(f"  random +{poured_r}")

    meta = {
        "ts": now,
        "out": str(OUT.relative_to(ROOT)),
        "features": len(feats),
        "by_class": dict(by_class),
        "waves_done": sorted(completed),
        "waves_failed": failed,
        "wave_added": wave_results,
        "intake_poured": {"curated": poured_c, "random": poured_r},
        "law": "THE DEEP WELL WE DRINK FROM",
    }
    META.write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps({"features": len(feats), "intake": poured_c + poured_r, "waves": len(completed)}, indent=2))


if __name__ == "__main__":
    main()

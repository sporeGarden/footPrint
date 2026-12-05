#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Wikipedia NULL CORE of the globe — names · cultural heritage · enwiki links.

OSINT pour-IN via Wikidata SPARQL (coords) + English Wikipedia articles.
t = 0 naming layer: every place Gaia knows starts as a wiki name.
"""
from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality"
OUT.mkdir(parents=True, exist_ok=True)

SPARQL = "https://query.wikidata.org/sparql"
UA = "FootPrintGaia/1.0 (sovereign OSINT null-core; https://primals.eco; water-lock local)"

POINT_RE = re.compile(r"Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)")


def sparql(query: str, retries: int = 3) -> list[dict]:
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
            with urllib.request.urlopen(req, timeout=120) as r:
                payload = json.loads(r.read().decode())
            return payload.get("results", {}).get("bindings", [])
        except Exception as e:  # noqa: BLE001 — network ingest
            last_err = e
            time.sleep(1.5 * (attempt + 1))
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


QUERIES: dict[str, str] = {
    "country": """
SELECT ?item ?itemLabel ?coord ?article ?iso WHERE {
  ?item wdt:P31 wd:Q6256;
        wdt:P625 ?coord.
  OPTIONAL { ?item wdt:P297 ?iso. }
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
    "capital": """
SELECT ?item ?itemLabel ?coord ?article ?countryLabel WHERE {
  ?country wdt:P31 wd:Q6256;
           wdt:P36 ?item.
  ?item wdt:P625 ?coord.
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
    # Prefer scripts/ingest-wikipedia-capitals-null.py for full state capitals + NULL CENTER traces
    "state-capital": """
SELECT DISTINCT ?item ?itemLabel ?coord ?article ?adminLabel ?countryLabel WHERE {
  ?admin wdt:P31 wd:Q35657;   # US states (full world = capitals-null batched ingest)
         wdt:P36 ?item.
  ?item wdt:P625 ?coord.
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
    "city": """
SELECT ?item ?itemLabel ?coord ?article ?pop WHERE {
  ?item wdt:P31/wdt:P279* wd:Q515;
        wdt:P625 ?coord;
        wdt:P1082 ?pop.
  FILTER(?pop >= 1000000)
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
    "heritage": """
SELECT ?item ?itemLabel ?coord ?article ?unesco WHERE {
  ?item wdt:P1435 ?status;
        wdt:P625 ?coord.
  VALUES ?status { wd:Q9259 wd:Q43113623 wd:Q180685 }  # World Heritage / cultural property / heritage
  OPTIONAL { ?item wdt:P757 ?unesco. }
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 2500
""",
    "mountain": """
SELECT ?item ?itemLabel ?coord ?article ?elev WHERE {
  ?item wdt:P31/wdt:P279* wd:Q8502;
        wdt:P625 ?coord;
        wdt:P2044 ?elev.
  FILTER(?elev >= 5000)
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 800
""",
    "continent": """
SELECT ?item ?itemLabel ?coord ?article WHERE {
  ?item wdt:P31 wd:Q5107;
        wdt:P625 ?coord.
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""",
}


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
        "null_core": True,
        "t": 0,
        "layer": "wikipedia-null-core",
        "source": "Wikidata SPARQL + English Wikipedia",
    }
    if article:
        props["wikipedia"] = article
        props["wiki_title"] = urllib.parse.unquote(article.rsplit("/", 1)[-1].replace("_", " "))
    if "iso" in row:
        props["iso"] = row["iso"]["value"]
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
    if "unesco" in row:
        props["unesco_id"] = row["unesco"]["value"]
    if "countryLabel" in row:
        props["country"] = row["countryLabel"]["value"]
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": props,
    }


def main() -> None:
    now = datetime.now(timezone.utc).isoformat()
    feats: list[dict] = []
    seen: set[str] = set()
    by_class: dict[str, int] = {}

    for kind, query in QUERIES.items():
        print(f"SPARQL {kind}…")
        try:
            rows = sparql(query)
        except Exception as e:  # noqa: BLE001
            print(f"  FAIL {kind}: {e}")
            continue
        n = 0
        for row in rows:
            feat = row_feature(kind, row)
            if not feat:
                continue
            key = feat["properties"]["id"]
            # allow same QID under richer class? keep first; prefer heritage over city later
            if key in seen:
                continue
            seen.add(key)
            feats.append(feat)
            n += 1
        by_class[kind] = n
        print(f"  +{n} (raw {len(rows)})")
        time.sleep(0.6)

    # Prefer heritage if we skipped — second pass merge wikipedia onto UNESCO local plate
    unesco_path = OUT / "unesco-heritage-cad.geojson"
    wiki_by_unesco: dict[str, str] = {}
    wiki_by_name: dict[str, str] = {}
    for f in feats:
        p = f["properties"]
        if p.get("unesco_id"):
            wiki_by_unesco[str(p["unesco_id"])] = p.get("wikipedia") or ""
        if p.get("wikipedia"):
            wiki_by_name[str(p["name"]).lower()] = p["wikipedia"]

    linked = 0
    if unesco_path.exists():
        un = json.loads(unesco_path.read_text())
        for f in un.get("features", []):
            p = f.get("properties") or {}
            uid = str(p.get("unesco_id") or "")
            name = str(p.get("name") or "").lower()
            url = wiki_by_unesco.get(uid) or wiki_by_name.get(name)
            if url and not p.get("wikipedia"):
                # emit bridge feature at same point
                g = f.get("geometry")
                if not g or g.get("type") != "Point":
                    continue
                q = {
                    "id": f"wiki-unesco-{uid or name[:40]}",
                    "name": p.get("name"),
                    "kind": "wikipedia-place",
                    "wiki_class": "unesco-bridge",
                    "null_core": True,
                    "t": 0,
                    "unesco_id": p.get("unesco_id"),
                    "wikipedia": url,
                    "category": p.get("category"),
                    "country": p.get("country"),
                    "layer": "wikipedia-null-core",
                    "source": "UNESCO plate × Wikidata/enwiki",
                }
                key = q["id"]
                if key not in seen:
                    seen.add(key)
                    feats.append({"type": "Feature", "geometry": g, "properties": q})
                    linked += 1
        by_class["unesco-bridge"] = linked
        print(f"UNESCO bridges +{linked}")

    gj = {
        "type": "FeatureCollection",
        "name": "wikipedia-null-core",
        "properties": {
            "kind": "wikipedia-null-core",
            "updated": now,
            "principle": "Wikipedia is the NULL CORE of the globe — names · culture · heritage · t=0",
            "golden_rule": "AU",
            "time_null": 0,
            "count": len(feats),
            "by_class": by_class,
            "with_wikipedia": sum(1 for f in feats if f["properties"].get("wikipedia")),
            "osint": [
                "Wikidata Query Service (SPARQL)",
                "English Wikipedia article links",
                "UNESCO bridge from local heritage plate",
            ],
            "water_lock": "OSINT pours IN · processing stays local · nothing seeps to provider",
        },
        "features": feats,
    }
    out = OUT / "wikipedia-null-core.geojson"
    out.write_text(json.dumps(gj))
    print(f"wrote {out} · {len(feats)} places · classes {by_class}")

    plate = {
        "kind": "wikipedia-null-core-plate",
        "updated": now,
        "count": len(feats),
        "by_class": by_class,
        "hud": "NULL CORE · Wikipedia names · cultural heritage · t=0",
        "law": "Every GIS name grounds in enwiki when known",
    }
    (OUT / "wikipedia-null-core-plate.json").write_text(json.dumps(plate, indent=2))


if __name__ == "__main__":
    main()

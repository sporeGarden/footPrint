#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Intergalactic targets — Andromeda + furthest Wikipedia/OSINT-mapped points.
Merges Wikidata SPARQL into public/data/reality/intergalactic-targets.geojson
so the orrery can expand to GALAXY view.

Keys by QID (never invents igal-Q* duplicates). Rejects Wikidata label-service
garbage (wrong sitelinks / random labels) and keeps curated seed names.
"""
from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "reality" / "intergalactic-targets.geojson"
SPARQL = "https://query.wikidata.org/sparql"
UA = "FootPrintGaia/1.0 (intergalactic OSINT; https://primals.eco; water-lock local)"
POINT_RE = re.compile(r"Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)")

# qid → (stable_id, igal_class, dist_ly, curated_name)
SEED: dict[str, tuple[str, str, float, str]] = {
    "Q193645": ("igal-sgr-a", "mw-center", 26_000, "Sagittarius A*"),
    "Q11901": ("igal-lmc", "local-group", 163_000, "Large Magellanic Cloud"),
    "Q12067": ("igal-smc", "local-group", 200_000, "Small Magellanic Cloud"),
    "Q2469": ("igal-m31", "andromeda", 2_540_000, "Andromeda Galaxy · M31"),
    "Q2467": ("igal-m33", "local-group", 2_730_000, "Triangulum Galaxy · M33"),
    "Q13954": ("igal-m81", "nearby", 12_000_000, "Bode's Galaxy · M81"),
    "Q14325": ("igal-m51", "nearby", 23_000_000, "Whirlpool Galaxy · M51"),
    "Q13935": ("igal-m87", "cluster", 53_000_000, "Messier 87 · Virgo A"),
    "Q745250": ("igal-coma", "cluster", 320_000_000, "Coma Cluster"),
    "Q18613073": ("igal-gnz11", "furthest", 13_400_000_000, "GN-z11"),
    "Q110291152": ("igal-hd1", "furthest", 13_400_000_000, "HD1"),
    "Q105099234": ("igal-j0313", "furthest", 13_000_000_000, "J0313−1806"),
    "Q111025483": ("igal-earendel", "furthest", 12_800_000_000, "Earendel · WHL0137-LS"),
    "Q164071": ("igal-cmb", "horizon", 46_500_000_000, "CMB last-scattering surface"),
}

# Tokens that must appear in Wikipedia URL path for a label to be trusted
WIKI_HINTS: dict[str, tuple[str, ...]] = {
    "Q2469": ("Andromeda",),
    "Q2467": ("Triangulum",),
    "Q11901": ("Magellanic", "Large_Magellanic"),
    "Q12067": ("Magellanic", "Small_Magellanic"),
    "Q193645": ("Sagittarius_A", "Sagittarius_A*"),
    "Q13954": ("Messier_81", "Bode"),
    "Q14325": ("Whirlpool", "Messier_51"),
    "Q13935": ("Messier_87",),
    "Q745250": ("Coma_Cluster",),
    "Q18613073": ("GN-z11",),
    "Q110291152": ("HD1",),
    "Q105099234": ("J0313",),
    "Q111025483": ("WHL0137", "Earendel"),
    "Q164071": ("Cosmic_microwave", "CMB"),
}


def sparql(query: str) -> list[dict]:
    data = urllib.parse.urlencode({"format": "json", "query": query}).encode()
    req = urllib.request.Request(
        SPARQL,
        data=data,
        headers={"User-Agent": UA, "Accept": "application/sparql-results+json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode()).get("results", {}).get("bindings", [])


def parse_point(wkt: str) -> tuple[float, float] | None:
    m = POINT_RE.search(wkt or "")
    if not m:
        return None
    return float(m.group(1)), float(m.group(2))


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


def label_ok(q: str, label: str, article: str | None) -> bool:
    """Reject Wikidata label-service / sitelink glitches."""
    if not label or label == q or label.startswith("Q"):
        return False
    curated = SEED[q][3]
    # Accept if label shares a strong token with curated name
    cur_tok = re.findall(r"[A-Za-z0-9−-]{3,}", curated)
    lab_l = label.lower()
    if any(t.lower() in lab_l for t in cur_tok if len(t) >= 3):
        return True
    if article:
        hints = WIKI_HINTS.get(q, ())
        if any(h.lower() in article.lower() for h in hints):
            return True
    return False


Q_GALAXIES = """
SELECT DISTINCT ?item ?itemLabel ?coord ?dist ?z ?article WHERE {
  VALUES ?item {
    wd:Q2469 wd:Q2467 wd:Q11901 wd:Q12067 wd:Q193645
    wd:Q13954 wd:Q14325 wd:Q13935 wd:Q745250
    wd:Q18613073 wd:Q110291152 wd:Q105099234 wd:Q111025483
    wd:Q164071
  }
  OPTIONAL { ?item wdt:P625 ?coord. }
  OPTIONAL { ?item wdt:P2583 ?dist. }
  OPTIONAL { ?item wdt:P1096 ?z. }
  OPTIONAL {
    ?article schema:about ?item;
             schema:isPartOf <https://en.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
"""


def main() -> None:
    now = datetime.now(timezone.utc).isoformat()
    # Index by QID — stable curated ids only
    by_qid: dict[str, dict] = {}
    if OUT.exists():
        old = json.loads(OUT.read_text())
        for f in old.get("features", []):
            props = f.get("properties") or {}
            q = str(props.get("qid") or "")
            pid = str(props.get("id") or "")
            if pid.startswith("igal-Q"):
                continue  # drop prior duplicate keys
            if q in SEED:
                by_qid[q] = f
            elif q and props.get("kind") == "intergalactic-target":
                by_qid[q] = f

    # Ensure every seed exists
    for q, (pid, cls, dist, name) in SEED.items():
        if q in by_qid:
            continue
        by_qid[q] = {
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
            "properties": {
                "id": pid,
                "qid": q,
                "name": name,
                "kind": "intergalactic-target",
                "igal_class": cls,
                "dist_ly": dist,
                "dist_mly": round(dist / 1e6, 3),
                "ra": 0.0,
                "dec": 0.0,
                "source": "seed plate",
            },
        }

    print("SPARQL named intergalactic anchors…")
    try:
        rows = sparql(Q_GALAXIES)
        print(f"  raw {len(rows)}")
    except Exception as e:  # noqa: BLE001
        print(f"  FAIL {e} — keeping seed plate")
        rows = []

    for row in rows:
        item = row.get("item", {}).get("value")
        if not item:
            continue
        q = qid(item)
        if q not in SEED:
            continue
        pid, cls, seed_dist, curated_name = SEED[q]
        label = row.get("itemLabel", {}).get("value") or curated_name
        article = row.get("article", {}).get("value")
        if not label_ok(q, label, article):
            label = curated_name
            print(f"  reject label for {q} → keep {curated_name!r}")

        dist = seed_dist
        if "dist" in row:
            try:
                raw = float(row["dist"]["value"])
                # P2583 distance from Earth — units messy; only trust if near seed order
                cand = None
                if raw > 1e6:
                    cand = raw * 3.26156  # pc → ly
                elif raw > 100:
                    cand = raw * 1e6 * 3.26156  # Mpc → ly
                else:
                    cand = raw * 1e6 * 3.26156
                if cand and 0.2 * seed_dist <= cand <= 5 * seed_dist:
                    dist = cand
            except ValueError:
                pass

        prev = by_qid.get(q, {})
        prev_props = (prev.get("properties") or {}) if prev else {}
        lon = float(prev_props.get("ra") or 0.0)
        lat = float(prev_props.get("dec") or 0.0)
        coord = row.get("coord", {}).get("value")
        # Celestial objects rarely have P625 Earth coords — only adopt if RA-like
        # Prefer keeping curated RA/Dec already on plate
        if coord and lon == 0.0 and lat == 0.0:
            pt = parse_point(coord)
            if pt:
                # Ignore Earth-place coords (e.g. Nassau) for sky targets
                clon, clat = pt
                if abs(clon) <= 360 and abs(clat) <= 90:
                    # Heuristic: seed RA/Dec on plate already; skip terrestrial sitelink traps
                    pass

        z = prev_props.get("redshift")
        if "z" in row:
            try:
                z = float(row["z"]["value"])
            except ValueError:
                pass

        wiki = prev_props.get("wikipedia")
        if article and any(
            h.lower() in article.lower() for h in WIKI_HINTS.get(q, (curated_name.split()[0],))
        ):
            wiki = article

        props = {
            "id": pid,
            "qid": q,
            "name": curated_name if not label_ok(q, label, article) else label,
            "kind": "intergalactic-target",
            "igal_class": cls,
            "dist_ly": dist,
            "dist_mly": round(dist / 1e6, 3),
            "ra": float(prev_props.get("ra") or lon),
            "dec": float(prev_props.get("dec") or lat),
            "source": "Wikidata SPARQL + English Wikipedia · curated seed",
            "updated": now,
        }
        # Prefer curated display name always for anchors
        props["name"] = curated_name
        if wiki:
            props["wikipedia"] = wiki
        if z is not None:
            props["redshift"] = z
        if prev_props.get("note"):
            props["note"] = prev_props["note"]
        if prev_props.get("size_deg") is not None:
            props["size_deg"] = prev_props["size_deg"]

        by_qid[q] = {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [props["ra"], props["dec"]],
            },
            "properties": props,
        }

    # Stable order: seed order then extras
    feats: list[dict] = []
    seen: set[str] = set()
    for q in SEED:
        if q in by_qid:
            feats.append(by_qid[q])
            seen.add(q)
    for q, f in by_qid.items():
        if q not in seen:
            feats.append(f)

    gj = {
        "type": "FeatureCollection",
        "name": "intergalactic-targets",
        "properties": {
            "kind": "intergalactic-targets",
            "updated": now,
            "principle": "Orrery → GALAXY · Andromeda + furthest Wikipedia/OSINT points",
            "scale": "log light-years from Sol",
            "home": "Sol · Milky Way",
            "count": len(feats),
            "osint": ["Wikidata", "English Wikipedia", "NASA/ESA catalog names"],
            "water_lock": "OSINT pours IN · local paint · nothing seeps out",
        },
        "features": feats,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(gj, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {OUT} · {len(feats)} targets")


if __name__ == "__main__":
    main()

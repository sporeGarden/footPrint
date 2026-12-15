#!/usr/bin/env python3
"""FootPrint provision mouth.

The thin page sends a viewport. This process returns one cell: the places
inside it, the corpus links those places already carry, and a receipt that
keeps advertised, available, authorized, executed, and validated apart.

Only an opted-in locator image is rendered. Live weather, terrain and CAD are refused. The browser does not
receive those engines.
"""

from __future__ import annotations

import argparse
import hashlib
import os
import sqlite3
import subprocess
import time
from contextlib import closing
import json
import math
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
CACHE = ROOT / "cache" / "provision" / "slices.sqlite3"
LAND = PUBLIC / "data" / "reality" / "admin-nations.geojson"
RENDER = ROOT / "scripts" / "provision_locator.mjs"
PLACES = PUBLIC / "atlas" / "places.json"
NEON = PUBLIC / "atlas" / "neon-sites.json"
NWS = PUBLIC / "atlas" / "nws-stations-sample.json"

ADVERTISED = ("places", "neon", "nws", "globe", "orrery", "cad", "terrain", "live-weather")
REFUSED = {
    "globe": "Locator is off on this provider.",
    "terrain": "Terrain renderer unavailable.",
    "orrery": "The orrery stays a separate branch.",
    "cad": "CAD stays off the front page.",
    "live-weather": "No live observation is attached.",
}
SEAT = "footprint-provision"


# Partial deployments should still serve the existing geographic layers.
try:
    if __package__:
        from . import right_foot
    else:
        import right_foot
except ImportError:
    right_foot = None


def tile_of(lat: float, lon: float, zoom: int) -> tuple[int, int, int]:
    lat = max(min(lat, 85.05112878), -85.05112878)
    n = 2**zoom
    x = int((lon + 180.0) / 360.0 * n)
    rad = math.radians(lat)
    y = int((1.0 - math.log(math.tan(rad) + 1.0 / math.cos(rad)) / math.pi) / 2.0 * n)
    return zoom, max(0, min(n - 1, x)), max(0, min(n - 1, y))


def inside(lat: float, lon: float, west: float, south: float, east: float, north: float) -> bool:
    return south <= lat <= north and (west <= lon <= east if west <= east else lon >= west or lon <= east)


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def build_slice(west, south, east, north, zoom, layers, cell, key, version, center_lon, center_lat, locator):
    catalog = load_json(PLACES)
    left = []
    unlocated = []
    right = []
    for place in catalog.get("places", []):
        lat, lon = place.get("lat"), place.get("lon")
        if lat is None or lon is None:
            continue
        if "places" in layers and inside(float(lat), float(lon), west, south, east, north):
            item = {
                "id": place.get("id"),
                "name": place.get("name"),
                "lat": lat,
                "lon": lon,
                "kind": place.get("kind"),
            }
            left.append(item)
            if place.get("href"):
                right.append({"id": place["id"], "href": place["href"], "role": "record"})
    for place in catalog.get("unlocated", []):
        lat = place.get("lat")
        if lat is None or not (south <= float(lat) <= north):
            continue
        unlocated.append(
            {
                "id": place.get("id"),
                "name": place.get("name"),
                "lat": lat,
                "lon": None,
                "reason": "longitude is absent",
            }
        )
        # Latitude alone cannot establish membership in this viewport.

    neon_count = 0
    if "neon" in layers and NEON.is_file():
        for site in load_json(NEON).get("sites", []):
            lat, lon = site.get("latitude"), site.get("longitude")
            if lat is None or lon is None:
                continue
            if inside(float(lat), float(lon), west, south, east, north):
                # The thin map already marks some NEON sites. Match identity AND coordinates.
                code = site.get("siteCode", "")
                existing = next((p for p in left if p["id"] == "neon-" + code.lower()
                                 and p["lat"] == lat and p["lon"] == lon), None)
                record = site.get("deimsId", "")
                if isinstance(record, str) and record.startswith("https://deims.org/"):
                    right.append({"id": existing["id"] if existing else code, "name": site.get("siteName"),
                                  "href": record, "role": "field-site"})
                neon_count += 1
                if existing:
                    existing["also_in"] = "neon"
                    continue
                left.append(
                    {
                        "id": site.get("siteCode"),
                        "name": site.get("siteName"),
                        "lat": lat,
                        "lon": lon,
                        "kind": "neon",
                    }
                )

    nws_doc = load_json(NWS) if NWS.is_file() else {}
    nws_authorized = bool(nws_doc.get("execution_authorized"))

    if len(left) > 128:
        raise ValueError("feature budget exceeded")
    available = ["places"]
    executed = ["places"]
    refused = []
    if NEON.is_file():
        available.append("neon")
    if NWS.is_file():
        available.append("nws-sample")
    if locator:
        available.append("globe")
    image = None
    for name in sorted(layers - {"places"}):
        if name == "neon" and NEON.is_file():
            executed.append("neon")
            continue
        reason = REFUSED.get(name, "Catalog unavailable")
        if name == "nws":
            reason = "Station sample only. No observation execution."
        if name == "globe" and locator:
            try:
                run = subprocess.run(
                    ["node", str(RENDER), str(center_lon), str(center_lat)],
                    capture_output=True, timeout=2, check=True,
                )
                if not run.stdout.startswith(b"<svg ") or len(run.stdout) > 121000:
                    raise ValueError("invalid locator")
                image = {"svg": run.stdout.decode("ascii"), "center": [center_lon, center_lat],
                         "source": "Natural Earth 110m", "projection": "orthographic locator"}
                executed.append("globe")
                continue
            except (OSError, ValueError, subprocess.SubprocessError):
                reason = "Locator temporarily unavailable"
        refused.append({"class": name, "reason": reason})
    return {
        "cell": cell, "slice": key, "source_version": version, "created": int(time.time()),
        "viewport": {"west": west, "south": south, "east": east, "north": north, "zoom": zoom},
        "advertised": list(ADVERTISED), "requested": sorted(layers),
        "available": available, "authorized": sorted(layers.intersection(available)),
        "drawn": executed, "validated": False, "refused": refused,
        "nws": {"requested": "nws" in layers, "execution_authorized": nws_authorized,
                "executed": False, "note": "Static sample only"},
        "left_foot": {"places": left, "unlocated": unlocated, "neon_in_cell": neon_count,
                      "globe": image}, "right_foot": right,
    }


def compose(west: float, south: float, east: float, north: float, zoom: int, layers: set[str]) -> dict:
    if not all(math.isfinite(v) for v in (west, south, east, north)):
        raise ValueError("nonfinite viewport")
    if not (-90 <= south < north <= 90 and -180 <= west <= 180 and -180 <= east <= 180):
        raise ValueError("viewport outside geographic limits")
    if west == east or (west == 180 and east == -180) or not 0 <= zoom <= 12:
        raise ValueError("invalid span or zoom")
    if layers.difference(ADVERTISED):
        raise ValueError("unknown layer")
    layers = layers | {"places"}
    center_lon = (west + ((east + 360 if east < west else east) - west)/2 + 180) % 360 - 180
    center_lat = (south + north)/2
    cell = "/".join(map(str, tile_of(center_lat, center_lon, zoom)))
    locator = os.environ.get("FOOTPRINT_LOCATOR") == "1" and LAND.is_file() and RENDER.is_file()
    sources = [PLACES, NEON, NWS, Path(__file__)]
    if right_foot is not None:
        sources.extend([Path(right_foot.__file__), right_foot.INDEX])
    if locator and "globe" in layers:
        sources.extend([LAND, RENDER])
    version = digest([digest(p.read_bytes()) if p.is_file() else None for p in sources])
    key = digest([version, [float(v) for v in (west, south, east, north)], zoom, sorted(layers)])
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(CACHE, timeout=2.5)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS slices(k TEXT PRIMARY KEY, cell TEXT, used INTEGER, payload TEXT)")
        db.execute("BEGIN IMMEDIATE")
        hit = db.execute("SELECT payload FROM slices WHERE k=?", (key,)).fetchone()
        if hit:
            result = json.loads(hit[0])
            db.execute("UPDATE slices SET used=? WHERE k=?", (time.time_ns(), key))
        else:
            result = build_slice(west, south, east, north, zoom, layers, cell, key, version,
                                 center_lon, center_lat, locator)
            if right_foot is None:
                result["corpus"] = {"state": "unavailable"}
            else:
                right_foot.attach(result, west, south, east, north, inside)
            payload = json.dumps(result)
            if len(payload)>150000 and "corpus" in result:
                result["right_foot"] = [r for r in result["right_foot"] if r["role"] != "publication"]
                result["corpus"] = {"state": "unavailable"}
                payload = json.dumps(result)
            if len(payload) > 150000:
                raise ValueError("slice exceeds byte budget")
            if not (locator and "globe" in layers and not result["left_foot"]["globe"]):
                db.execute("INSERT INTO slices VALUES(?,?,?,?)", (key, cell, time.time_ns(), payload))
                db.execute("DELETE FROM slices WHERE k IN (SELECT k FROM slices ORDER BY used DESC LIMIT -1 OFFSET 96)")
        count, total = db.execute("SELECT COUNT(DISTINCT cell),COUNT(*) FROM slices").fetchone()
    result.update(seat=SEAT, warm=bool(hit), coverage_cells=count, cached_slices=total,
                  executed=[] if hit else result["drawn"])
    result["bytes"] = 0
    while result["bytes"] != len(json.dumps(result)):
        result["bytes"] = len(json.dumps(result))
    return result


def digest(value) -> str:
    return hashlib.sha256(value if isinstance(value, bytes) else json.dumps(value).encode()).hexdigest()


LOCK = threading.Lock()


def compose_locked(**kwargs) -> dict:
    if not LOCK.acquire(timeout=0.2):
        raise OSError("Provider busy")
    try:
        return compose(**kwargs)
    finally:
        LOCK.release()


class Handler(BaseHTTPRequestHandler):
    server_version = "footprint-provision/1"

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        if path in ("/provision", "/footprint/provision"):
            if len(parsed.query) > 512:
                self.send_error(400, "Request too long")
                return
            self.respond_provision(parse_qs(parsed.query, keep_blank_values=True))
            return
        self.respond_file(path)

    def respond_provision(self, query: dict) -> None:
        try:
            if set(query).difference({"west","south","east","north","z","layers"}) or any(
                len(v) != 1 or len(v[0]) > 96 for v in query.values()
            ):
                raise ValueError("invalid provision parameters")
            west = float(query.get("west", ["-180"])[0])
            south = float(query.get("south", ["-85"])[0])
            east = float(query.get("east", ["180"])[0])
            north = float(query.get("north", ["85"])[0])
            zoom = int(query.get("z", ["2"])[0])
            raw_layers = query.get("layers", ["places"])[0]
            layers = {part.strip() for part in raw_layers.split(",") if part.strip()}
            layers.add("places")
            receipt = compose_locked(
                west=west, south=south, east=east, north=north, zoom=zoom, layers=layers
            )
        except (OSError, sqlite3.Error):
            body = b'{"error":"Provider unavailable","executed":[],"validated":false}'
            self.send_response(503)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        except (TypeError, ValueError) as exc:
            body = json.dumps({"error": str(exc), "executed": [], "validated": False}).encode("utf-8")
            self.send_response(400)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        body = json.dumps(receipt).encode("utf-8")
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.send_header("cache-control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def respond_file(self, path: str) -> None:
        rel = path[len("/footprint") :] if path.startswith("/footprint") else path
        rel = rel.lstrip("/")
        if rel in ("", "membrane"):
            rel = "membrane.html"
        candidate = (PUBLIC / rel).resolve()
        if not candidate.is_relative_to(PUBLIC.resolve()) or not candidate.is_file():
            body = b"missing\n"
            self.send_response(404)
            self.send_header("content-type", "text/plain")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        data = candidate.read_bytes()
        kind = "application/octet-stream"
        if candidate.suffix == ".html":
            kind = "text/html; charset=utf-8"
        elif candidate.suffix == ".js":
            kind = "application/javascript; charset=utf-8"
        elif candidate.suffix == ".css":
            kind = "text/css; charset=utf-8"
        elif candidate.suffix == ".json":
            kind = "application/json"
        elif candidate.suffix == ".svg":
            kind = "image/svg+xml"
        elif candidate.suffix == ".png":
            kind = "image/png"
        self.send_response(200)
        self.send_header("content-type", kind)
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt: str, *args) -> None:
        return


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("once", "serve"))
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8793)
    parser.add_argument("--west", type=float, default=-180)
    parser.add_argument("--south", type=float, default=-85)
    parser.add_argument("--east", type=float, default=180)
    parser.add_argument("--north", type=float, default=85)
    parser.add_argument("--z", type=int, default=2)
    parser.add_argument("--layers", default="places")
    parser.add_argument("--seat", default="")
    args = parser.parse_args()
    if args.seat:
        global SEAT
        SEAT = args.seat
    if args.mode == "once":
        layers = {part.strip() for part in args.layers.split(",") if part.strip()}
        layers.add("places")
        try:
            receipt = compose_locked(west=args.west, south=args.south, east=args.east,
                                     north=args.north, zoom=args.z, layers=layers)
        except ValueError as exc:
            parser.error(str(exc))
        print(json.dumps(receipt))
        return
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"provision mouth http://{args.host}:{args.port}/footprint/", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()

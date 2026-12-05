// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Moving compass + axis poles + equator split + Antarctica hatch.
 */
import { destinationPoint, sunAltAz } from '../astro.js';
import { GEO_NORTH, GEO_SOUTH, HOME, MAG_NORTH, MAG_SOUTH } from './constants.js';
import { lonLatToVec, project, rad, toView } from './math.js';
import type { GlobePaintBag } from './paint-types.js';

export function createCompassPainters(g: GlobePaintBag) {
  function ctxOrNull(): CanvasRenderingContext2D | null {
    return g.ctx;
  }

function cardinalScreenAxes(
  lon0: number,
  lat0: number,
  cx: number,
  cy: number,
  r: number,
): { nx: number; ny: number; ex: number; ey: number; ok: boolean } {
  const origin = project(toView(lonLatToVec(lon0, lat0), lon0, lat0), cx, cy, r);
  const nGeo = destinationPoint(lat0, lon0, 0, 800);
  const eGeo = destinationPoint(lat0, lon0, 90, 800);
  const nP = project(toView(lonLatToVec(nGeo.lon, nGeo.lat), lon0, lat0), cx, cy, r);
  const eP = project(toView(lonLatToVec(eGeo.lon, eGeo.lat), lon0, lat0), cx, cy, r);
  let nx = nP.sx - origin.sx;
  let ny = nP.sy - origin.sy;
  let ex = eP.sx - origin.sx;
  let ey = eP.sy - origin.sy;
  const nLen = Math.hypot(nx, ny) || 1;
  const eLen = Math.hypot(ex, ey) || 1;
  nx /= nLen;
  ny /= nLen;
  ex /= eLen;
  ey /= eLen;
  // near poles destination math collapses — fall back to projected poles
  if (!nP.front || nLen < 0.5 || Math.abs(lat0) > 80) {
    const nPole = project(toView(lonLatToVec(0, 90), lon0, lat0), cx, cy, r);
    const sPole = project(toView(lonLatToVec(0, -90), lon0, lat0), cx, cy, r);
    if (nPole.front || sPole.front) {
      const ax = (nPole.front ? nPole.sx : origin.sx) - (sPole.front ? sPole.sx : origin.sx);
      const ay = (nPole.front ? nPole.sy : origin.sy) - (sPole.front ? sPole.sy : origin.sy);
      const aLen = Math.hypot(ax, ay) || 1;
      nx = ax / aLen;
      ny = ay / aLen;
      ex = -ny;
      ey = nx;
    }
  }
  return { nx, ny, ex, ey, ok: true };
}

/** Axis poles — GEO straight · MAG bent toward Greenland · Polaris out. */
function drawAxisPoles(lon0: number, lat0: number, cx: number, cy: number, r: number): void {
  const ctx = g.ctx;
  if (!ctx) return;
  const nPole = project(toView(lonLatToVec(GEO_NORTH.lon, GEO_NORTH.lat), lon0, lat0), cx, cy, r);
  const sPole = project(toView(lonLatToVec(GEO_SOUTH.lon, GEO_SOUTH.lat), lon0, lat0), cx, cy, r);
  const magN = project(toView(lonLatToVec(MAG_NORTH.lon, MAG_NORTH.lat), lon0, lat0), cx, cy, r);
  const magS = project(toView(lonLatToVec(MAG_SOUTH.lon, MAG_SOUTH.lat), lon0, lat0), cx, cy, r);
  const home = project(toView(lonLatToVec(HOME.lon, HOME.lat), lon0, lat0), cx, cy, r);

  // GEO spin axis — straight through (Antarctica under S · Arctic/Greenland under N)
  if (nPole.front && sPole.front) {
    ctx.beginPath();
    ctx.moveTo(nPole.sx, nPole.sy);
    ctx.lineTo(sPole.sx, sPole.sy);
    ctx.strokeStyle = 'rgba(242,200,90,0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // MAG axis — BENT (not the same line) · cant toward Greenland
  if (magN.front || magS.front) {
    ctx.beginPath();
    if (magS.front && magN.front) {
      ctx.moveTo(magS.sx, magS.sy);
      ctx.lineTo(magN.sx, magN.sy);
    } else if (magN.front) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(magN.sx, magN.sy);
    } else if (magS.front) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(magS.sx, magS.sy);
    }
    ctx.strokeStyle = 'rgba(255,110,140,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Polaris ray — out from GEO N along the geo axis (Little Dipper / true sky north)
  if (nPole.front) {
    let dx = nPole.sx - (sPole.front ? sPole.sx : cx);
    let dy = nPole.sy - (sPole.front ? sPole.sy : cy);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const px = nPole.sx + dx * 28;
    const py = nPole.sy + dy * 28;
    ctx.beginPath();
    ctx.moveTo(nPole.sx, nPole.sy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = 'rgba(200,220,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#e8f0ff';
    ctx.fill();
    ctx.fillStyle = 'rgba(200,220,255,0.95)';
    ctx.font = '9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Polaris', px + dx * 16, py + dy * 16);
  }

  if (nPole.front && home.front) {
    ctx.beginPath();
    ctx.moveTo(home.sx, home.sy);
    ctx.lineTo(nPole.sx, nPole.sy);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const pin = (
    p: { sx: number; sy: number; front: boolean },
    other: { sx: number; sy: number; front: boolean },
    label: string,
    color: string,
    rPin = 3.5,
  ): void => {
    if (!p.front) return;
    let dx = 0;
    let dy = -1;
    if (other.front) {
      dx = p.sx - other.sx;
      dy = p.sy - other.sy;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
    }
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rPin, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.sx, p.sy);
    ctx.lineTo(p.sx + dx * 14, p.sy + dy * 14);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.sx + dx * 24, p.sy + dy * 24);
  };

  pin(nPole, sPole, 'GEO N', '#f2c85a');
  pin(sPole, nPole, 'GEO S', '#a8d4ff');
  pin(magN, magS.front ? magS : nPole, 'MAG N', '#ff6b8a', 4.2);
  if (magN.front) {
    ctx.fillStyle = 'rgba(255,140,160,0.9)';
    ctx.font = '8px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('→ Greenland', magN.sx, magN.sy + 18);
  }
}

/**
 * COMPASS rose — N/S track globe rotation; ☉ sits on the ring so E/W follows the sun.
 */
function drawMovingCompass(lon0: number, lat0: number, cx: number, cy: number, r: number): void {
  const ctx = g.ctx;
    if (!ctx) return;
  const { canvas, dust, skyYear, lookAlt, lookAz, whenMa, landPlate, arcs, pins } = g;
  const { nx, ny, ex, ey } = cardinalScreenAxes(lon0, lat0, cx, cy, r);
  const rr = r * 1.08;
  const sun = sunAltAz(HOME.lat, HOME.lon, new Date());

  // ring
  ctx.beginPath();
  ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(242,200,90,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const place = (ux: number, uy: number, label: string, color: string, bold = false): void => {
    const px = cx + ux * rr;
    const py = cy + uy * rr;
    ctx.beginPath();
    ctx.moveTo(cx + ux * (rr - 8), cy + uy * (rr - 8));
    ctx.lineTo(px, py);
    ctx.strokeStyle = color;
    ctx.lineWidth = bold ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = bold ? 'bold 12px ui-monospace, monospace' : '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx + ux * (rr + 12), cy + uy * (rr + 12));
  };

  // N / S — geographic, moves with rotation
  place(nx, ny, 'N', '#f2c85a', true);
  place(-nx, -ny, 'S', '#a8d4ff', true);
  // E / W — from local east axis (sun finds them)
  place(ex, ey, 'E', 'rgba(230,180,100,0.85)');
  place(-ex, -ey, 'W', 'rgba(180,200,220,0.85)');

  // thick N needle through center (compass)
  ctx.beginPath();
  ctx.moveTo(cx - nx * rr * 0.55, cy - ny * rr * 0.55);
  ctx.lineTo(cx + nx * rr * 0.85, cy + ny * rr * 0.85);
  ctx.strokeStyle = 'rgba(242,200,90,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // arrow head at N
  const hx = cx + nx * rr * 0.85;
  const hy = cy + ny * rr * 0.85;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - nx * 10 - ey * 5, hy - ny * 10 + ex * 5);
  ctx.lineTo(hx - nx * 10 + ey * 5, hy - ny * 10 - ex * 5);
  ctx.closePath();
  ctx.fillStyle = '#f2c85a';
  ctx.fill();

  // ☉ on compass ring at sun azimuth (from N toward E) → finds E/W
  const az = rad(sun.azDeg);
  const sunUx = nx * Math.cos(az) + ex * Math.sin(az);
  const sunUy = ny * Math.cos(az) + ey * Math.sin(az);
  const sx = cx + sunUx * rr;
  const sy = cy + sunUy * rr;
  ctx.beginPath();
  ctx.arc(sx, sy, sun.altDeg > 0 ? 6 : 4, 0, Math.PI * 2);
  ctx.fillStyle = sun.altDeg > 0 ? '#f5c542' : 'rgba(245,197,66,0.35)';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(245,197,66,0.95)';
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☉', sx + sunUx * 14, sy + sunUy * 14);

  ctx.textBaseline = 'alphabetic';
}

/** Equator = split plane · lon ticks · lat/lon labels. */
function drawEquatorSplit(lon0: number, lat0: number, cx: number, cy: number, r: number): void {
  const ctx = g.ctx;
  if (!ctx) return;
  ctx.beginPath();
  let started = false;
  for (let lon = -180; lon <= 180; lon += 3) {
    const p = project(toView(lonLatToVec(lon, 0), lon0, lat0), cx, cy, r);
    if (!p.front) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(p.sx, p.sy);
      started = true;
    } else ctx.lineTo(p.sx, p.sy);
  }
  ctx.strokeStyle = 'rgba(242,200,90,0.85)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([]);
  ctx.stroke();
  // soft twin dash = mirror seam
  ctx.beginPath();
  started = false;
  for (let lon = -180; lon <= 180; lon += 3) {
    const p = project(toView(lonLatToVec(lon, 0), lon0, lat0), cx, cy, r * 1.01);
    if (!p.front) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(p.sx, p.sy);
      started = true;
    } else ctx.lineTo(p.sx, p.sy);
  }
  ctx.strokeStyle = 'rgba(168,212,255,0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Longitude labels along the equator
  ctx.font = '9px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let lon = -180; lon < 180; lon += 30) {
    const p = project(toView(lonLatToVec(lon, 0), lon0, lat0), cx, cy, r);
    if (!p.front) continue;
    const label = lon === 0 ? '0°' : lon > 0 ? `${String(lon)}°E` : `${String(-lon)}°W`;
    ctx.fillStyle = 'rgba(242,200,90,0.9)';
    ctx.fillText(label, p.sx, p.sy + 10);
  }
  // Latitude labels on prime meridian (when front)
  for (const lat of [-60, -30, 30, 60]) {
    const p = project(toView(lonLatToVec(0, lat), lon0, lat0), cx, cy, r);
    if (!p.front) continue;
    const label = lat > 0 ? `${String(lat)}°N` : `${String(-lat)}°S`;
    ctx.fillStyle = 'rgba(168,212,255,0.9)';
    ctx.fillText(label, p.sx + 12, p.sy);
  }
  ctx.fillStyle = 'rgba(242,200,90,0.75)';
  const eq = project(toView(lonLatToVec(lon0, 0), lon0, lat0), cx, cy, r);
  if (eq.front) ctx.fillText('EQUATOR', eq.sx, eq.sy - 12);
}

/** Hatch pattern inside a limb-clipped projected ring (ice patterning). */
function hatchRing(
  ring: readonly (readonly [number, number])[],
  lon0: number,
  lat0: number,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  const ctx = g.ctx;
  if (!ctx || ring.length < 3) return;
  const FRONT = -0.02;
  const closed =
    ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
  const raw = closed ? ring.slice(0, -1) : ring;
  const vs = raw.map(([lon, lat]) => toView(lonLatToVec(lon, lat), lon0, lat0));
  const n = vs.length;
  if (n < 3) return;

  type P = { sx: number; sy: number };
  const chains: P[][] = [];
  let chain: P[] = [];
  const projV = (v: (typeof vs)[0]): P => ({ sx: cx + v.y * r, sy: cy - v.z * r });
  const limbCut = (a: (typeof vs)[0], b: (typeof vs)[0]): P | null => {
    const denom = a.x - b.x;
    if (Math.abs(denom) < 1e-9) return null;
    const t = (a.x - FRONT) / denom;
    if (t < 0 || t > 1) return null;
    return {
      sx: cx + (a.y + (b.y - a.y) * t) * r,
      sy: cy - (a.z + (b.z - a.z) * t) * r,
    };
  };
  for (let i = 0; i < n; i++) {
    const a = vs[i]!;
    const b = vs[(i + 1) % n]!;
    const af = a.x > FRONT;
    const bf = b.x > FRONT;
    if (af) chain.push(projV(a));
    if (af !== bf) {
      const cut = limbCut(a, b);
      if (cut) chain.push(cut);
      if (af && !bf) {
        if (chain.length >= 2) chains.push(chain);
        chain = [];
      }
    }
  }
  if (chain.length >= 2) chains.push(chain);
  if (chains.length >= 2 && vs[0]!.x <= FRONT) {
    const first = chains[0]!;
    const last = chains[chains.length - 1]!;
    chains[0] = last.concat(first);
    chains.pop();
  }
  if (chains.length === 0) return;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const ch of chains) {
    for (const p of ch) {
      if (p.sx < minX) minX = p.sx;
      if (p.sx > maxX) maxX = p.sx;
      if (p.sy < minY) minY = p.sy;
      if (p.sy > maxY) maxY = p.sy;
    }
  }
  ctx.save();
  ctx.beginPath();
  for (const ch of chains) {
    if (ch.length < 2) continue;
    ctx.moveTo(ch[0]!.sx, ch[0]!.sy);
    for (let i = 1; i < ch.length; i++) ctx.lineTo(ch[i]!.sx, ch[i]!.sy);
    ctx.closePath();
  }
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  const step = 5;
  for (let x = minX - (maxY - minY); x < maxX + (maxY - minY); x += step) {
    ctx.beginPath();
    ctx.moveTo(x, minY);
    ctx.lineTo(x + (maxY - minY), maxY);
    ctx.stroke();
  }
  ctx.restore();
}


  return { cardinalScreenAxes, drawAxisPoles, drawMovingCompass, drawEquatorSplit, hatchRing };
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Full-screen celestial field — starfield · constellations · galaxies ·
 * Milky Way edge · zodiac · back-sky invert (look from behind Earth).
 */
import { precessRaDec, precessionDegFromJ2000, ZODIAC_SIGNS } from '../astro.js';
import {
  eclipticToRaDec,
  GALAXIES,
  milkyWayEdges,
  milkyWaySpine,
  STARS,
} from './celestial.js';
import { CONSTELLATIONS, DIPPER_TO_POLARIS, CONSTELLATION_STARS } from './constellations.js';
import { lonLatToVec, project, toView, wrapLon } from './math.js';
import type { GlobePaintBag } from './paint-types.js';

function catalogStars() {
  const byName = new Map<string, { ra: number; dec: number; mag: number; name?: string }>();
  for (const s of STARS) byName.set(s.name ?? `${s.ra}`, s);
  for (const s of Object.values(CONSTELLATION_STARS)) byName.set(s.name, s);
  return [...byName.values()];
}

/**
 * Project RA/Dec onto the celestial sphere around Earth.
 * backInvert: map the FAR hemisphere onto the visible outer field (look from behind).
 */
function skyPoint(
  ra: number,
  dec: number,
  lon0: number,
  lat0: number,
  cx: number,
  cy: number,
  rOuter: number,
  rEarth: number,
  backInvert: boolean,
): { sx: number; sy: number; behind: boolean } | null {
  const p = project(toView(lonLatToVec(wrapLon(ra - 180), dec), lon0, lat0), cx, cy, rOuter);
  const behind = !p.front;
  if (!behind) {
    if (Math.hypot(p.sx - cx, p.sy - cy) < rEarth * 0.97) return null; // occluded by Earth
    return { sx: p.sx, sy: p.sy, behind: false };
  }
  if (!backInvert) return null;
  // Invert: fold the back sky around the limb onto the outer field
  const dx = p.sx - cx;
  const dy = p.sy - cy;
  const len = Math.hypot(dx, dy) || 1;
  const rim = rEarth + (rOuter - rEarth) * 0.55;
  return {
    sx: cx - (dx / len) * rim,
    sy: cy - (dy / len) * rim,
    behind: true,
  };
}

function strokeSkyPath(
  ctx: CanvasRenderingContext2D,
  pts: ({ sx: number; sy: number; behind: boolean } | null)[],
  stroke: string,
  width: number,
  dash?: number[],
): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  let started = false;
  ctx.beginPath();
  for (const q of pts) {
    if (!q) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(q.sx, q.sy);
      started = true;
    } else ctx.lineTo(q.sx, q.sy);
  }
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

export function drawFullSkyField(
  g: GlobePaintBag,
  lon0: number,
  lat0: number,
  cx: number,
  cy: number,
  rOuter: number,
  rEarth: number,
  opts: { backInvert?: boolean } = {},
): void {
  const ctx = g.ctx;
  if (!ctx) return;
  const { canvas, dust, skyYear } = g;
  const W = canvas.width;
  const H = canvas.height;
  const backInvert = opts.backInvert ?? true;
  const prec = precessionDegFromJ2000(skyYear);

  // Full-canvas night (not just the ring)
  const night = ctx.createRadialGradient(cx, cy, rEarth * 0.2, cx, cy, Math.max(W, H) * 0.72);
  night.addColorStop(0, 'rgba(8,14,28,0.35)');
  night.addColorStop(0.35, '#070b18');
  night.addColorStop(1, '#010208');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, W, H);

  // Dense starfield across the WHOLE screen
  for (const d of dust) {
    const px = d.x * W;
    const py = d.y * H;
    const dist = Math.hypot(px - cx, py - cy);
    if (dist < rEarth * 0.92) continue; // leave Earth disk clear
    ctx.fillStyle = `rgba(210,220,255,${0.12 + d.s * 0.18})`;
    ctx.fillRect(px, py, d.s * 0.85, d.s * 0.85);
  }

  // —— Milky Way band (soft glow) + EDGE ridges ——
  {
    const spine = milkyWaySpine(3).map((p) => {
      const pr = precessRaDec(p.ra, p.dec, skyYear);
      return skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    });
    const { north, south } = milkyWayEdges(4);
    const northPts = north.map((p) => {
      const pr = precessRaDec(p.ra, p.dec, skyYear);
      return skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    });
    const southPts = south.map((p) => {
      const pr = precessRaDec(p.ra, p.dec, skyYear);
      return skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    });

    // soft fill band between N/S edges where both visible
    ctx.save();
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < northPts.length - 1; i++) {
      const n0 = northPts[i];
      const n1 = northPts[i + 1];
      const s0 = southPts[i];
      const s1 = southPts[i + 1];
      if (!n0 || !n1 || !s0 || !s1) continue;
      if (n0.behind && n1.behind && s0.behind && s1.behind) continue;
      const gFill = ctx.createLinearGradient(n0.sx, n0.sy, s0.sx, s0.sy);
      gFill.addColorStop(0, 'rgba(140,160,220,0)');
      gFill.addColorStop(0.5, 'rgba(200,210,255,0.85)');
      gFill.addColorStop(1, 'rgba(140,160,220,0)');
      ctx.fillStyle = gFill;
      ctx.beginPath();
      ctx.moveTo(n0.sx, n0.sy);
      ctx.lineTo(n1.sx, n1.sy);
      ctx.lineTo(s1.sx, s1.sy);
      ctx.lineTo(s0.sx, s0.sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    strokeSkyPath(ctx, spine, 'rgba(210,220,255,0.38)', 2.2);
    strokeSkyPath(ctx, northPts, 'rgba(180,200,255,0.55)', 1.3, [3, 4]);
    strokeSkyPath(ctx, southPts, 'rgba(180,200,255,0.55)', 1.3, [3, 4]);

    const gcPr = precessRaDec(266.405, -28.936, skyYear);
    const gcQ = skyPoint(gcPr.ra, gcPr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (gcQ && !gcQ.behind) {
      ctx.fillStyle = 'rgba(220,200,255,0.85)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MILKY WAY · EDGE', gcQ.sx, gcQ.sy - 14);
      ctx.fillStyle = 'rgba(200,180,255,0.7)';
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText('galactic center', gcQ.sx, gcQ.sy + 16);
    }
  }

  // —— Galaxies / Magellanic Clouds ——
  for (const gal of GALAXIES) {
    const pr = precessRaDec(gal.ra, gal.dec, skyYear);
    const q = skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (!q) continue;
    const glowR = Math.max(4, gal.sizeDeg * 3.2);
    const alpha = q.behind ? 0.22 : 0.55;
    const blob = ctx.createRadialGradient(q.sx, q.sy, 0, q.sx, q.sy, glowR);
    blob.addColorStop(0, `rgba(${gal.tint},${alpha})`);
    blob.addColorStop(0.45, `rgba(${gal.tint},${alpha * 0.35})`);
    blob.addColorStop(1, `rgba(${gal.tint},0)`);
    ctx.fillStyle = blob;
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, glowR, 0, Math.PI * 2);
    ctx.fill();
    // core
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, Math.max(1.4, glowR * 0.18), 0, Math.PI * 2);
    ctx.fillStyle = q.behind ? `rgba(${gal.tint},0.35)` : `rgba(${gal.tint},0.95)`;
    ctx.fill();
    if (!q.behind) {
      ctx.fillStyle = `rgba(${gal.tint},0.85)`;
      ctx.font = '9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(gal.name, q.sx, q.sy - glowR - 4);
    }
  }

  // Zodiac ecliptic belt
  ctx.strokeStyle = 'rgba(242,200,90,0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  let zStarted = false;
  for (let λ = 0; λ <= 360; λ += 3) {
    const { ra, dec } = eclipticToRaDec(λ - prec);
    const q = skyPoint(ra, dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (!q) {
      zStarted = false;
      continue;
    }
    if (!zStarted) {
      ctx.moveTo(q.sx, q.sy);
      zStarted = true;
    } else ctx.lineTo(q.sx, q.sy);
  }
  ctx.stroke();

  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (const sign of ZODIAC_SIGNS) {
    const { ra, dec } = eclipticToRaDec(sign.lon0 - prec);
    const q = skyPoint(ra, dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (!q) continue;
    ctx.fillStyle = q.behind ? 'rgba(242,200,90,0.45)' : 'rgba(242,200,90,0.9)';
    ctx.fillText(`${sign.glyph}`, q.sx, q.sy);
  }

  // Constellations
  for (const con of CONSTELLATIONS) {
    const pts: ({ sx: number; sy: number; behind: boolean } | null)[] = con.stars.map((s) => {
      const pr = precessRaDec(s.ra, s.dec, skyYear);
      return skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    });
    ctx.strokeStyle = 'rgba(168,200,255,0.55)';
    ctx.lineWidth = 1.2;
    for (const [ia, ib] of con.lines) {
      const a = pts[ia];
      const b = pts[ib];
      if (!a || !b) continue;
      ctx.globalAlpha = a.behind || b.behind ? 0.35 : 0.75;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const labelAt = pts.find((p) => p && !p.behind) ?? pts.find((p) => p);
    if (labelAt) {
      ctx.fillStyle = 'rgba(180,210,255,0.75)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(con.name, labelAt.sx, labelAt.sy - 10);
    }
    for (let i = 0; i < con.stars.length; i++) {
      const s = con.stars[i]!;
      const q = pts[i];
      if (!q) continue;
      const size = Math.max(1.2, 3.6 - s.mag * 0.55);
      ctx.beginPath();
      ctx.arc(q.sx, q.sy, size, 0, Math.PI * 2);
      ctx.fillStyle = q.behind ? 'rgba(200,210,240,0.4)' : 'rgba(255,248,220,0.95)';
      ctx.fill();
    }
  }

  // Dipper → Polaris pointer
  {
    const [merak, dubhe, polaris] = DIPPER_TO_POLARIS;
    const prA = precessRaDec(merak.ra, merak.dec, skyYear);
    const prB = precessRaDec(dubhe.ra, dubhe.dec, skyYear);
    const prC = precessRaDec(polaris.ra, polaris.dec, skyYear);
    const a = skyPoint(prA.ra, prA.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    const b = skyPoint(prB.ra, prB.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    const c = skyPoint(prC.ra, prC.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (a && b && c) {
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(242,200,90,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Bright catalog stars
  for (const star of catalogStars()) {
    const pr = precessRaDec(star.ra, star.dec, skyYear);
    const q = skyPoint(pr.ra, pr.dec, lon0, lat0, cx, cy, rOuter, rEarth, backInvert);
    if (!q) continue;
    const size = Math.max(1.1, 3.8 - star.mag);
    const isPolaris = star.name === 'Polaris';
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, isPolaris ? size + 1.5 : size, 0, Math.PI * 2);
    ctx.fillStyle = isPolaris
      ? '#f2c85a'
      : q.behind
        ? 'rgba(200,210,240,0.35)'
        : 'rgba(255,248,220,0.92)';
    ctx.fill();
    if (isPolaris && !q.behind) {
      ctx.fillStyle = 'rgba(242,200,90,0.95)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('★ POLARIS', q.sx, q.sy - 8);
    } else if (star.name && star.mag <= 0.5 && !q.behind) {
      ctx.fillStyle = 'rgba(255,248,220,0.55)';
      ctx.font = '8px ui-monospace, monospace';
      ctx.fillText(star.name, q.sx, q.sy - size - 4);
    }
  }
}

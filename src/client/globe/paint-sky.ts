// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Sky member paint — dome · zodiac · Polaris · moving compass · ☉.
 */
import {
  altAzFromRaDec,
  julianDate,
  moonAltAz,
  sunAltAz,
  precessionDegFromJ2000,
  precessRaDec,
  ZODIAC_SIGNS,
} from '../astro.js';
import {
  eclipticToRaDec,
  formatSkyYear,
  GALAXIES,
  milkyWayEdges,
  milkyWaySpine,
  STARS,
} from './celestial.js';
import { CONSTELLATIONS, CONSTELLATION_STARS } from './constellations.js';
import { skyProject } from './math.js';
import type { GlobePaintBag } from './paint-types.js';

export function drawSky(g: GlobePaintBag, lat0: number, lon0: number): void {
  const ctx = g.ctx;
  if (!ctx) return;
  const { canvas, dust, skyYear, lookAlt, lookAz, whenMa, landPlate, arcs, pins } = g;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const r = W * 0.42;
  const now = new Date();
  // TIME slider sets sky epoch; wall-clock for LST within that year approximation
  const epoch = new Date(now);
  epoch.setUTCFullYear(Math.max(1, Math.min(9999, Math.abs(skyYear) || 1)));
  if (skyYear < 0) epoch.setUTCFullYear(1); // JD helpers need Gregorian; precession carries BCE
  const jd = julianDate(epoch);
  const prec = precessionDegFromJ2000(skyYear);

  ctx.clearRect(0, 0, W, H);
  const night = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r + 12);
  night.addColorStop(0, '#1a2744');
  night.addColorStop(0.7, '#080c18');
  night.addColorStop(1, '#02040a');
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
  ctx.fillStyle = night;
  ctx.fill();

  for (const d of dust) {
    const p = skyProject(d.y * 88, d.x * 360, lookAlt, lookAz, cx, cy, r);
    if (!p || !p.front) continue;
    ctx.fillStyle = `rgba(230,235,255,${0.25 + d.s * 0.2})`;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, d.s * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Milky Way band + edges on sky dome
  {
    const strokePath = (pts: ({ sx: number; sy: number } | null)[], stroke: string, w: number, dash?: number[]) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      if (dash) ctx.setLineDash(dash);
      let started = false;
      ctx.beginPath();
      for (const p of pts) {
        if (!p) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p.sx, p.sy);
          started = true;
        } else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
      if (dash) ctx.setLineDash([]);
    };
    const projectGal = (ra: number, dec: number) => {
      const pr = precessRaDec(ra, dec, skyYear);
      const aa = altAzFromRaDec(lat0, lon0, pr.ra, pr.dec, jd);
      return skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    };
    const spine = milkyWaySpine(4).map((p) => projectGal(p.ra, p.dec));
    const { north, south } = milkyWayEdges(5);
    strokePath(spine, 'rgba(210,220,255,0.4)', 2.4);
    strokePath(
      north.map((p) => projectGal(p.ra, p.dec)),
      'rgba(180,200,255,0.55)',
      1.2,
      [3, 4],
    );
    strokePath(
      south.map((p) => projectGal(p.ra, p.dec)),
      'rgba(180,200,255,0.55)',
      1.2,
      [3, 4],
    );
    const gc = projectGal(266.405, -28.936);
    if (gc) {
      ctx.fillStyle = 'rgba(220,200,255,0.9)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MILKY WAY · EDGE', gc.sx, gc.sy - 12);
    }
  }

  // Galaxies
  for (const gal of GALAXIES) {
    const pr = precessRaDec(gal.ra, gal.dec, skyYear);
    const aa = altAzFromRaDec(lat0, lon0, pr.ra, pr.dec, jd);
    const p = skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    if (!p) continue;
    const glowR = Math.max(5, gal.sizeDeg * 4);
    const blob = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
    blob.addColorStop(0, `rgba(${gal.tint},0.55)`);
    blob.addColorStop(0.5, `rgba(${gal.tint},0.2)`);
    blob.addColorStop(1, `rgba(${gal.tint},0)`);
    ctx.fillStyle = blob;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${gal.tint},0.9)`;
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gal.name, p.sx, p.sy - glowR - 2);
  }

  // Zodiac belt on outer sky dome (GIS through human history)
  ctx.strokeStyle = 'rgba(242,200,90,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  let zStarted = false;
  for (let λ = 0; λ <= 360; λ += 3) {
    const { ra, dec } = eclipticToRaDec(λ - prec);
    const aa = altAzFromRaDec(lat0, lon0, ra, dec, jd);
    const p = skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    if (!p) {
      zStarted = false;
      continue;
    }
    if (!zStarted) {
      ctx.moveTo(p.sx, p.sy);
      zStarted = true;
    } else ctx.lineTo(p.sx, p.sy);
  }
  ctx.stroke();

  ctx.font = '12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (const sign of ZODIAC_SIGNS) {
    const { ra, dec } = eclipticToRaDec(sign.lon0 - prec);
    const aa = altAzFromRaDec(lat0, lon0, ra, dec, jd);
    const p = skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    if (!p) continue;
    ctx.fillStyle = 'rgba(242,200,90,0.9)';
    ctx.fillText(`${sign.glyph} ${sign.name.slice(0, 3)}`, p.sx, p.sy);
  }

  // Orion · Dippers lines on the sky dome
  for (const con of CONSTELLATIONS) {
    const pts = con.stars.map((s) => {
      const pr = precessRaDec(s.ra, s.dec, skyYear);
      const aa = altAzFromRaDec(lat0, lon0, pr.ra, pr.dec, jd);
      return skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    });
    ctx.strokeStyle = 'rgba(168,200,255,0.6)';
    ctx.lineWidth = 1.3;
    for (const [ia, ib] of con.lines) {
      const a = pts[ia];
      const b = pts[ib];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    const labelAt = pts.find((p) => p);
    if (labelAt) {
      ctx.fillStyle = 'rgba(180,210,255,0.8)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(con.name, labelAt.sx, labelAt.sy - 10);
    }
  }

  const skyStars = [
    ...STARS,
    ...Object.values(CONSTELLATION_STARS).filter((s) => !STARS.some((t) => t.name === s.name)),
  ];
  for (const star of skyStars) {
    const pr = precessRaDec(star.ra, star.dec, skyYear);
    const aa = altAzFromRaDec(lat0, lon0, pr.ra, pr.dec, jd);
    const p = skyProject(aa.altDeg, aa.azDeg, lookAlt, lookAz, cx, cy, r);
    if (!p) continue;
    const size = Math.max(1.2, 4.2 - star.mag);
    const isPolaris = star.name === 'Polaris';
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, isPolaris ? size + 2 : size, 0, Math.PI * 2);
    ctx.fillStyle = isPolaris ? '#f2c85a' : 'rgba(255,248,220,0.95)';
    ctx.fill();
    if (isPolaris) {
      ctx.fillStyle = '#f2c85a';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('★ POLARIS · N', p.sx, p.sy - 10);
    }
  }

  // Sky COMPASS — N/S/E/W move with lookAz spin; ☉ finds E/W
  const sun = sunAltAz(lat0, lon0, now);
  const moon = moonAltAz(lat0, lon0, now);
  const card = [
    { az: 0, label: 'N', color: '#f2c85a', bold: true },
    { az: 90, label: 'E', color: 'rgba(230,180,100,0.9)', bold: false },
    { az: 180, label: 'S', color: '#a8d4ff', bold: true },
    { az: 270, label: 'W', color: 'rgba(180,200,220,0.9)', bold: false },
  ];
  for (const c of card) {
    const p = skyProject(2, c.az, lookAlt, lookAz, cx, cy, r);
    if (!p) continue;
    ctx.fillStyle = c.color;
    ctx.font = c.bold ? 'bold 14px ui-monospace, monospace' : '12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, p.sx, p.sy);
  }
  // N needle from center toward az 0
  const nTip = skyProject(8, 0, lookAlt, lookAz, cx, cy, r * 0.92);
  const sTip = skyProject(8, 180, lookAlt, lookAz, cx, cy, r * 0.92);
  if (nTip && sTip) {
    ctx.beginPath();
    ctx.moveTo(sTip.sx, sTip.sy);
    ctx.lineTo(nTip.sx, nTip.sy);
    ctx.strokeStyle = 'rgba(242,200,90,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (const body of [
    { name: '☉', alt: sun.altDeg, az: sun.azDeg, color: '#f5c542', r: 7 },
    { name: '☾', alt: moon.altDeg, az: moon.azDeg, color: '#c0c8d4', r: 5 },
  ]) {
    const p = skyProject(body.alt, body.az, lookAlt, lookAz, cx, cy, r);
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, body.r, 0, Math.PI * 2);
    ctx.fillStyle = body.color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText(body.name, p.sx + 10, p.sy - 6);
  }

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120,160,220,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(230,225,215,0.9)';
  ctx.font = '13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `SKY COMPASS · ☉ az ${sun.azDeg.toFixed(0)}° · N/S track spin · TIME ${formatSkyYear(skyYear)}`,
    cx,
    cy + r + 28,
  );
}

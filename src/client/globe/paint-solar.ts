// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Orrery member paint — ☉ · ☾ · 9 planets (Schlyter = HUD gaiaSky).
 * Log-AU stage so Mercury…Pluto share one desk. Enmesh target: hud.primals.eco.
 */
import { moonAltAz, moonPhase, sunAltAz } from '../astro.js';
import { HOME } from './constants.js';
import { mapAuRadius, orreryAt, type OrreryBody } from './orrery.js';
import type { GlobePaintBag } from './paint-types.js';

const OUTER_AU = 40;
const FORESHORT = 0.88;

function bodyRadiusPx(id: OrreryBody['id'], stageR: number): number {
  switch (id) {
    case 'sun':
      return Math.max(11, stageR * 0.055);
    case 'jupiter':
      return Math.max(7, stageR * 0.028);
    case 'saturn':
      return Math.max(6, stageR * 0.024);
    case 'uranus':
    case 'neptune':
      return Math.max(4.5, stageR * 0.018);
    case 'earth':
      return Math.max(5, stageR * 0.016);
    case 'venus':
    case 'mars':
      return Math.max(4, stageR * 0.014);
    case 'mercury':
    case 'pluto':
      return Math.max(3, stageR * 0.011);
    case 'moon':
      return Math.max(2.2, stageR * 0.008);
    default:
      return 4;
  }
}

export function drawSolar(g: GlobePaintBag): void {
  const ctx = g.ctx;
  if (!ctx) return;
  const { canvas, dust, lookAz } = g;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2 - 8;
  const R = Math.min(W, H) * 0.42;
  ctx.clearRect(0, 0, W, H);

  const spaceGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.45);
  spaceGrad.addColorStop(0, '#1a1208');
  spaceGrad.addColorStop(0.35, '#080c14');
  spaceGrad.addColorStop(1, '#02040a');
  ctx.fillStyle = spaceGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2);
  ctx.fill();

  for (const s of dust) {
    ctx.fillStyle = `rgba(220,230,255,${0.18 + s.s * 0.12})`;
    ctx.fillRect(cx - R * 1.25 + s.x * R * 2.5, cy - R * 1.25 + s.y * R * 2.5, s.s * 0.75, s.s * 0.75);
  }

  const now = new Date();
  const bodies = orreryAt(now);
  const spin = (lookAz * Math.PI) / 180;
  const phase = moonPhase(now);
  const sunLocal = sunAltAz(HOME.lat, HOME.lon, now);
  const moonLocal = moonAltAz(HOME.lat, HOME.lon, now);

  const toXY = (xAu: number, yAu: number): { x: number; y: number } => {
    const au = Math.hypot(xAu, yAu);
    const ang = Math.atan2(yAu, xAu) + spin;
    const rr = mapAuRadius(au, OUTER_AU) * R * 0.94;
    return { x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr * FORESHORT };
  };

  const strokeMeanOrbit = (meanAu: number, color: string, label: string): void => {
    if (meanAu <= 0) return;
    const rr = mapAuRadius(meanAu, OUTER_AU) * R * 0.94;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rr, rr * FORESHORT, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = meanAu >= 5 ? 1.1 : 1.4;
    ctx.globalAlpha = meanAu >= 5 ? 0.35 : 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.font = `${Math.max(9, Math.round(R * 0.028))}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.globalAlpha = 0.7;
    ctx.fillText(label, cx + rr * 0.68, cy - rr * FORESHORT * 0.68 - 2);
    ctx.globalAlpha = 1;
  };

  // Orbit guides — all 9
  strokeMeanOrbit(0.387, 'rgba(176,184,192,0.5)', '☿ 0.39');
  strokeMeanOrbit(0.723, 'rgba(232,200,120,0.5)', '♀ 0.72');
  strokeMeanOrbit(1.0, 'rgba(46,204,113,0.55)', '⊕ 1.00 AU');
  strokeMeanOrbit(1.524, 'rgba(231,76,60,0.5)', '♂ 1.52');
  strokeMeanOrbit(5.203, 'rgba(224,168,106,0.45)', '♃ 5.2');
  strokeMeanOrbit(9.555, 'rgba(240,208,144,0.4)', '♄ 9.6');
  strokeMeanOrbit(19.182, 'rgba(126,200,224,0.4)', '♅ 19');
  strokeMeanOrbit(30.058, 'rgba(65,105,225,0.4)', '♆ 30');
  strokeMeanOrbit(39.482, 'rgba(196,168,130,0.4)', '♇ 39');

  const byId = new Map(bodies.map((b) => [b.id, b]));
  const sun = byId.get('sun')!;
  const earth = byId.get('earth')!;
  const moon = byId.get('moon')!;

  // Sun
  const sunR = bodyRadiusPx('sun', R);
  const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, sunR * 2.6);
  sg.addColorStop(0, '#fff8d0');
  sg.addColorStop(0.35, '#f5c542');
  sg.addColorStop(1, 'rgba(245,197,66,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(cx, cy, sunR * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5c542';
  ctx.beginPath();
  ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = `${Math.round(R * 0.045)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('☉ Sun', cx, cy - sunR - 6);

  // Planets (not moon — drawn on Earth)
  const planetIds: OrreryBody['id'][] = [
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'pluto',
  ];
  for (const id of planetIds) {
    const b = byId.get(id);
    if (!b) continue;
    const p = toXY(b.xAu, b.yAu);
    const rPin = bodyRadiusPx(id, R);

    if (id === 'saturn') {
      ctx.strokeStyle = 'rgba(240,208,144,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rPin * 2.1, rPin * 0.7, 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rPin, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (id === 'earth') {
      // night hemisphere away from sun
      const away = Math.atan2(p.y - cy, p.x - cx);
      ctx.fillStyle = 'rgba(5,8,14,0.5)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPin, away - Math.PI / 2, away + Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = '#58a6ff';
      ctx.beginPath();
      ctx.arc(p.x - rPin * 0.25, p.y - rPin * 0.15, rPin * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = b.color;
    ctx.font = `${Math.max(9, Math.round(R * 0.032))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`${b.glyph} ${b.name}`, p.x, p.y + rPin + 12);
    ctx.fillStyle = 'rgba(200,210,220,0.65)';
    ctx.font = `${Math.max(8, Math.round(R * 0.026))}px ui-monospace, monospace`;
    ctx.fillText(`${b.au.toFixed(b.au < 2 ? 2 : 1)} AU`, p.x, p.y + rPin + 24);
  }

  // Moon — exaggerated local orbit around Earth so ☾ is visible on log stage
  {
    const e = toXY(earth.xAu, earth.yAu);
    const eR = bodyRadiusPx('earth', R);
    const moonOrbit = Math.max(eR + 10, mapAuRadius(0.15, OUTER_AU) * R * 0.12);
    const mAng = Math.atan2(moon.yAu - earth.yAu, moon.xAu - earth.xAu) + spin;
    const mx = e.x + Math.cos(mAng) * moonOrbit;
    const my = e.y + Math.sin(mAng) * moonOrbit * FORESHORT;
    ctx.strokeStyle = 'rgba(192,200,212,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, moonOrbit, moonOrbit * FORESHORT, 0, 0, Math.PI * 2);
    ctx.stroke();
    const mR = bodyRadiusPx('moon', R);
    ctx.fillStyle = '#c0c8d4';
    ctx.beginPath();
    ctx.arc(mx, my, mR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,10,16,0.8)';
    ctx.beginPath();
    ctx.arc(mx + (0.5 - phase.fraction) * mR * 2, my, mR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(192,200,212,0.9)';
    ctx.font = `${Math.max(8, Math.round(R * 0.026))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`☾ ${phase.emoji}`, mx, my - mR - 4);
  }

  // Earth–Moon true-ratio inset
  const insetCx = cx - R * 0.78;
  const insetCy = cy + R * 0.82;
  const insetE = 10;
  const insetMoonOrbit = insetE * 60.3 * 0.085;
  ctx.fillStyle = 'rgba(8,12,20,0.78)';
  ctx.strokeStyle = 'rgba(127,219,255,0.45)';
  ctx.lineWidth = 1;
  ctx.fillRect(insetCx - 58, insetCy - 38, 118, 76);
  ctx.strokeRect(insetCx - 58, insetCy - 38, 118, 76);
  ctx.fillStyle = '#2a6db0';
  ctx.beginPath();
  ctx.arc(insetCx - 18, insetCy, insetE, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(192,200,212,0.5)';
  ctx.beginPath();
  ctx.arc(insetCx - 18, insetCy, insetMoonOrbit, 0, Math.PI * 2);
  ctx.stroke();
  const mAng2 = Math.atan2(moon.yAu - earth.yAu, moon.xAu - earth.xAu) + spin;
  const imx = insetCx - 18 + Math.cos(mAng2) * insetMoonOrbit;
  const imy = insetCy + Math.sin(mAng2) * insetMoonOrbit;
  ctx.fillStyle = '#c0c8d4';
  ctx.beginPath();
  ctx.arc(imx, imy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fdbff';
  ctx.font = `${Math.max(9, Math.round(R * 0.028))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('☾ 384e3 km', insetCx + 28, insetCy - 10);
  ctx.fillText('60.3 R⊕ true', insetCx + 28, insetCy + 6);
  ctx.fillText(`${phase.emoji} ${(phase.fraction * 100).toFixed(0)}%`, insetCx + 28, insetCy + 22);

  // Legend strip — 9 planets
  const legendY = cy + R * 1.08;
  ctx.fillStyle = 'rgba(242,200,90,0.95)';
  ctx.font = `${Math.round(R * 0.036)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('ORRERY · ☉ ☾ · 9 planets · Schlyter = HUD gaiaSky', cx, legendY);
  ctx.fillStyle = 'rgba(230,225,215,0.85)';
  ctx.font = `${Math.round(R * 0.03)}px ui-monospace, monospace`;
  ctx.fillText(
    `log-AU → ♇ ${OUTER_AU} · Lansing ☉ ${sunLocal.altDeg.toFixed(0)}° ☾ ${moonLocal.altDeg.toFixed(0)}° · ${phase.name} · → hud.primals.eco`,
    cx,
    legendY + R * 0.08,
  );

  void sun;
}

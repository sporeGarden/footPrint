// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Orrery member paint — ☉ · ☾ · 9 planets (Schlyter = HUD gaiaSky).
 * Log-AU stage so Mercury…Pluto share one desk. Enmesh target: hud.primals.eco.
 * Focus ring = walkable body (☾ ♂ ☿ ♆ ☉) — Skellig sun-dancer dive.
 *
 * LUNA hugs ⊕ — true ~0.00257 AU (closest satellite). Never fake her out to
 * planet-scale rings; she is the cislunar baseline that triangulates the rest.
 */
import { moonAltAz, moonPhase, sunAltAz } from '../astro.js';
import { HOME } from './constants.js';
import { mapAuRadius, orreryAt, type OrreryBody } from './orrery.js';
import { getFocusedBody, isWalkBody } from './planet-bodies.js';
import {
  moonAngle,
  moonCountByParent,
  moonRingScale,
  moonsOf,
  SOLAR_MOONS,
  type MoonParent,
} from './solar-moons.js';
import type { GlobePaintBag } from './paint-types.js';

const OUTER_AU = 40;
const FORESHORT = 0.88;

/** Last orrery pin screen positions (CSS px) for click hit-tests. */
let lastPins = new Map<string, { x: number; y: number; r: number }>();
let lastBodies: OrreryBody[] = [];
let lastDpr = 1;

export function lastOrreryPins(): ReadonlyMap<string, { x: number; y: number; r: number }> {
  return lastPins;
}

export function lastOrreryBodies(): readonly OrreryBody[] {
  return lastBodies;
}

export function lastOrreryDpr(): number {
  return lastDpr;
}

/** True mean Earth–Moon distance (AU). Physics lives in orrery.ts; paint keeps her close. */
export const LUNA_MEAN_AU = 0.00257;

/**
 * Cislunar ring in stage pixels — just outside Earth pin.
 * Was wrongly `mapAuRadius(0.15 AU)` which threw Luna out toward Venus scale.
 */
export function lunaOrbitPx(earthPinR: number): number {
  return Math.max(earthPinR + 7, earthPinR * 2.55);
}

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
  const dpr = Math.max(1, W / Math.max(1, parseFloat(canvas.style.width) || W));
  lastDpr = dpr;
  const cx = W / 2;
  const cy = H / 2 - 8;
  const R = Math.min(W, H) * 0.42;
  ctx.clearRect(0, 0, W, H);
  const focus = getFocusedBody();
  const pinBuf = new Map<string, { x: number; y: number; r: number }>();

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
  lastBodies = bodies;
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
  pinBuf.set('sun', { x: cx / dpr, y: cy / dpr, r: sunR / dpr });
  if (focus === 'sun') {
    ctx.strokeStyle = 'rgba(245,197,66,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 2.9, 0, Math.PI * 2);
    ctx.stroke();
  }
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
  ctx.fillText(focus === 'sun' ? '☉ Sun · WALK' : '☉ Sun', cx, cy - sunR - 6);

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
    pinBuf.set(id, { x: p.x / dpr, y: p.y / dpr, r: rPin / dpr });

    if (focus && id === focus) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPin * 2.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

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
    const walkTag = isWalkBody(id) && focus === id ? ' · WALK' : isWalkBody(id) ? ' · tap' : '';
    ctx.fillText(`${b.glyph} ${b.name}${walkTag}`, p.x, p.y + rPin + 12);
    ctx.fillStyle = 'rgba(200,210,220,0.65)';
    ctx.font = `${Math.max(8, Math.round(R * 0.026))}px ui-monospace, monospace`;
    ctx.fillText(`${b.au.toFixed(b.au < 2 ? 2 : 1)} AU`, p.x, p.y + rPin + 24);
  }

  // ── ALL moons as exaggerated broods around parents ──
  // LUNA first — tight cislunar (Schlyter angle) · she baselines the system
  const tMs = now.getTime();
  const parentKeys: MoonParent[] = [
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'pluto',
  ];
  const earthPin = toXY(earth.xAu, earth.yAu);
  const earthR = bodyRadiusPx('earth', R);
  const lunaAng = Math.atan2(moon.yAu - earth.yAu, moon.xAu - earth.xAu) + spin;
  const lunaOrbit = lunaOrbitPx(earthR);
  // Triangulation ray: ⊕ through ☾ out into the desk — Luna ranges the orrery
  {
    const rayLen = R * 0.92;
    ctx.strokeStyle = 'rgba(127,219,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(earthPin.x, earthPin.y);
    ctx.lineTo(
      earthPin.x + Math.cos(lunaAng) * rayLen,
      earthPin.y + Math.sin(lunaAng) * rayLen * FORESHORT,
    );
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const parent of parentKeys) {
    const pb = byId.get(parent);
    if (!pb) continue;
    const pp = toXY(pb.xAu, pb.yAu);
    const pR = bodyRadiusPx(parent, R);
    const brood = moonsOf(parent);
    // faint outer swarm ring for irregulars
    if (brood.length > 4) {
      const swarmR = pR * (2.2 + Math.min(4, brood.length / 20));
      ctx.strokeStyle = `${pb.color}33`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(pp.x, pp.y, swarmR * 1.35, swarmR * 1.35 * FORESHORT, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const m of brood) {
      const scale = moonRingScale(m.orbitKm, parent);
      let ang: number;
      let orbitPx: number;
      if (m.id === 'moon') {
        // LUNA — Schlyter angle · CLOSE to ⊕ (true ~0.00257 AU · closest satellite)
        ang = lunaAng;
        orbitPx = lunaOrbit;
      } else {
        ang = moonAngle(m.id, tMs) + spin;
        orbitPx = Math.max(pR + 6, pR * scale);
      }
      const mx = pp.x + Math.cos(ang) * orbitPx;
      const my = pp.y + Math.sin(ang) * orbitPx * FORESHORT;
      const mR = m.walkable
        ? Math.max(2.4, Math.min(pR * 0.55, 2 + Math.log10(m.radiusKm + 1) * 1.4))
        : Math.max(1.1, 1 + Math.log10(m.radiusKm + 1) * 0.55);
      pinBuf.set(m.id, { x: mx / dpr, y: my / dpr, r: mR / dpr });

      if (m.walkable || brood.indexOf(m) < 6) {
        ctx.strokeStyle = `${m.color}55`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(pp.x, pp.y, orbitPx, orbitPx * FORESHORT, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (focus === m.id) {
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(mx, my, mR * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(mx, my, mR, 0, Math.PI * 2);
      ctx.fill();

      // Luna phase bite
      if (m.id === 'moon') {
        ctx.fillStyle = 'rgba(8,10,16,0.8)';
        ctx.beginPath();
        ctx.arc(mx + (0.5 - phase.fraction) * mR * 2, my, mR, 0, Math.PI * 2);
        ctx.fill();
      }

      // labels: walkable + Ganymede Kenshi always
      if (m.walkable || m.id === 'ganymede' || focus === m.id) {
        ctx.fillStyle = m.id === 'ganymede' ? '#f2c85a' : m.color;
        ctx.font = `${Math.max(7, Math.round(R * (m.id === 'ganymede' ? 0.028 : 0.022)))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        const label =
          m.id === 'moon'
            ? focus === 'moon'
              ? `☾ LUNA · BASELINE WALK ${phase.emoji}`
              : `☾ LUNA · closest ${phase.emoji}`
            : m.id === 'ganymede'
              ? focus === 'ganymede'
                ? 'Ganymede · Kenshi.Reborn · WALK'
                : 'Ganymede · Kenshi.Reborn'
              : focus === m.id
                ? `${m.name} · WALK`
                : m.name;
        ctx.fillText(label, mx, my - mR - 3);
      }
    }
  }
  lastPins = pinBuf;

  // Earth–Moon true-ratio inset + triangulation reminder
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
  const mAng2 = lunaAng;
  const imx = insetCx - 18 + Math.cos(mAng2) * insetMoonOrbit;
  const imy = insetCy + Math.sin(mAng2) * insetMoonOrbit;
  ctx.fillStyle = '#c0c8d4';
  ctx.beginPath();
  ctx.arc(imx, imy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fdbff';
  ctx.font = `${Math.max(9, Math.round(R * 0.028))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('☾ LUNA BASELINE', insetCx + 28, insetCy - 10);
  ctx.fillText(`⊕→☾ ${LUNA_MEAN_AU} AU`, insetCx + 28, insetCy + 6);
  ctx.fillText(`${phase.emoji} triangulate system`, insetCx + 28, insetCy + 22);

  // Legend strip
  const counts = moonCountByParent();
  const legendY = cy + R * 1.08;
  ctx.fillStyle = 'rgba(242,200,90,0.95)';
  ctx.font = `${Math.round(R * 0.034)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  const focusLabel = focus
    ? ` · focus ${focus} · scroll-in WALK`
    : ' · tap LUNA (closest) · Ganymede(Kenshi) · moons';
  ctx.fillText(`ORRERY · ${SOLAR_MOONS.length} moons · Skellig sun-dancer${focusLabel}`, cx, legendY);
  ctx.fillStyle = 'rgba(230,225,215,0.85)';
  ctx.font = `${Math.round(R * 0.026)}px ui-monospace, monospace`;
  ctx.fillText(
    `☾ hugs ⊕ · baseline for the system · ⊕${counts.earth} ♂${counts.mars} ♃${counts.jupiter} ♄${counts.saturn} ♅${counts.uranus} ♆${counts.neptune} ♇${counts.pluto} · Lansing ☉ ${sunLocal.altDeg.toFixed(0)}° ☾ ${moonLocal.altDeg.toFixed(0)}° · ${phase.name}`,
    cx,
    legendY + R * 0.075,
  );

  // Ghost rim — next zoom-out is Oort Cloud then Milky Way
  const rim = R * 0.98;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rim, rim * FORESHORT, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(190,220,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(190,220,255,0.75)';
  ctx.font = `${Math.max(9, Math.round(R * 0.028))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('scroll-out → OORT CLOUD · MILKY WAY', cx, cy + rim * FORESHORT + R * 0.12);

  void sun;
}

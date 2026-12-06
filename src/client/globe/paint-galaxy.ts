// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * GALAXY member paint — EVERY Milky Way star (structural pop + named) ·
 * then Andromeda + furthest wiki/OSINT on the outer log-ly rings.
 */
import {
  GALAXY_OUTER_LY,
  MW_EDGE_LY,
  OORT_INNER_LY,
  OORT_OUTER_LY,
  PLANETARY_EDGE_LY,
  SOL_TARGET,
  lyLabel,
  mapLyRadius,
  targetAngleRad,
  targetFromFeature,
  type GalaxyTarget,
} from './galaxy.js';
import { ensureMwStars, mwStarCount, type MwNamedStar } from './mw-stars.js';
import {
  drawCrescentLimb,
  drawLunaMirrorPin,
  lunaMirrorState,
} from './luna-mirror.js';
import type { GlobePaintBag } from './paint-types.js';

const FORESHORT = 0.9;
const LOCAL = [
  '/data/reality/intergalactic-targets.geojson',
  '/footprint/data/reality/intergalactic-targets.geojson',
];

let cached: GalaxyTarget[] | null = null;
let lastPins = new Map<string, { x: number; y: number; r: number }>();

/** Cached MW starfield bitmap — keyed by quantized spin + canvas size. */
let mwBmp: {
  key: string;
  canvas: HTMLCanvasElement;
} | null = null;

export function lastGalaxyPins(): ReadonlyMap<string, { x: number; y: number; r: number }> {
  return lastPins;
}

async function loadTargets(): Promise<GalaxyTarget[]> {
  if (cached) return cached;
  const out: GalaxyTarget[] = [SOL_TARGET];
  for (const url of LOCAL) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as GeoJSON.FeatureCollection;
      for (const f of d.features ?? []) {
        const t = targetFromFeature(f);
        if (t) out.push(t);
      }
      if (out.length > 1) break;
    } catch {
      /* next */
    }
  }
  cached = out;
  return out;
}

let loadPromise: Promise<GalaxyTarget[]> | null = null;

export function ensureGalaxyTargets(): Promise<GalaxyTarget[]> {
  loadPromise ??= loadTargets();
  return loadPromise;
}

function pinR(t: GalaxyTarget, stageR: number): number {
  switch (t.igal_class) {
    case 'sol':
      return Math.max(8, stageR * 0.04);
    case 'andromeda':
      return Math.max(10, stageR * 0.05);
    case 'horizon':
      return Math.max(5, stageR * 0.02);
    case 'furthest':
      return Math.max(4.5, stageR * 0.018);
    case 'mw-center':
      return Math.max(6, stageR * 0.028);
    default:
      return Math.max(3.5, stageR * 0.014);
  }
}

/** Build / reuse an offscreen bitmap of every procedural MW star. */
function mwStarfieldBitmap(
  W: number,
  H: number,
  cx: number,
  cy: number,
  R: number,
  spin: number,
): HTMLCanvasElement {
  const spinQ = Math.round((spin * 180) / Math.PI); // 1° buckets
  const key = `${W}x${H}:${spinQ}`;
  if (mwBmp?.key === key) return mwBmp.canvas;

  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d');
  if (!octx) {
    mwBmp = { key, canvas: off };
    return off;
  }

  const { proc } = ensureMwStars();
  const img = octx.createImageData(W, H);
  const data = img.data;
  const scale = R * 0.95;

  for (const s of proc) {
    const ang = s.ang + spin;
    const rr = mapLyRadius(s.dist_ly) * scale;
    const x = (cx + Math.cos(ang) * rr) | 0;
    const y = (cy + Math.sin(ang) * rr * FORESHORT) | 0;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = (y * W + x) * 4;
    // brighter = lower mag; accumulate with soft clip
    const bri = Math.max(8, Math.min(70, Math.round(55 - s.mag * 5)));
    data[i] = Math.min(255, data[i]! + bri);
    data[i + 1] = Math.min(255, data[i + 1]! + Math.round(bri * 0.92));
    data[i + 2] = Math.min(255, data[i + 2]! + Math.round(bri * 1.05));
    data[i + 3] = Math.min(255, data[i + 3]! + bri + 40);
  }

  octx.putImageData(img, 0, 0);
  mwBmp = { key, canvas: off };
  return off;
}

/** Oort Cloud — icy shell past Pluto; first read after orrery zoom-out. */
function drawOortCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  spin: number,
): void {
  const scale = R * 0.95;
  const rIn = mapLyRadius(OORT_INNER_LY) * scale;
  const rOut = mapLyRadius(OORT_OUTER_LY) * scale;
  const rPlanets = mapLyRadius(PLANETARY_EDGE_LY) * scale;

  // frost wash between Hills and outer Oort
  const frost = ctx.createRadialGradient(cx, cy, rIn * 0.85, cx, cy, rOut);
  frost.addColorStop(0, 'rgba(180,220,255,0.02)');
  frost.addColorStop(0.35, 'rgba(200,230,255,0.14)');
  frost.addColorStop(0.75, 'rgba(160,200,240,0.1)');
  frost.addColorStop(1, 'rgba(120,160,220,0)');
  ctx.fillStyle = frost;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rOut, rOut * FORESHORT, 0, 0, Math.PI * 2);
  ctx.fill();

  // planetary nest guide (tiny)
  ctx.beginPath();
  ctx.ellipse(cx, cy, rPlanets, rPlanets * FORESHORT, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(242,200,90,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Hills (inner Oort) + outer Oort rims
  for (const [rr, dash, w] of [
    [rIn, [3, 5] as number[], 1.2],
    [rOut, [] as number[], 1.8],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rr, rr * FORESHORT, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(190,220,255,0.55)';
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // icy comet-cloud specks
  const n = 420;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const ang = t * Math.PI * 2 * 3.7 + spin * 0.15;
    const u = (i * 17) % n / n;
    const rr = rIn + (rOut - rIn) * (0.15 + 0.85 * u);
    const x = cx + Math.cos(ang) * rr;
    const y = cy + Math.sin(ang) * rr * FORESHORT;
    const a = 0.25 + (i % 5) * 0.08;
    ctx.fillStyle = `rgba(210,230,255,${a})`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }

  ctx.fillStyle = 'rgba(200,230,255,0.9)';
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('OORT CLOUD', cx + rOut * 0.55, cy - rOut * FORESHORT * 0.55);
  ctx.fillStyle = 'rgba(170,200,230,0.7)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.fillText('~2k–100k AU · past Pluto', cx + rOut * 0.55, cy - rOut * FORESHORT * 0.55 + 12);
}

function drawNamedMwStars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  spin: number,
  named: MwNamedStar[],
  pinBuf: Map<string, { x: number; y: number; r: number }>,
): void {
  for (const s of named) {
    const ang = s.ang + spin;
    const rr = mapLyRadius(s.dist_ly) * R * 0.95;
    const x = cx + Math.cos(ang) * rr;
    const y = cy + Math.sin(ang) * rr * FORESHORT;
    const rad = Math.max(1.8, 4.2 - s.mag * 0.35);

    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = s.color;
    ctx.fill();
    if (s.mag <= 1.5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(230,225,215,0.85)';
      ctx.font = '8px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, x, y + rad + 10);
    }
    pinBuf.set(s.id, { x, y, r: rad });
  }
}

export function drawGalaxy(g: GlobePaintBag): void {
  const ctx = g.ctx;
  if (!ctx) return;
  const { canvas, dust, lookAz } = g;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2 - 6;
  const R = Math.min(W, H) * 0.42;
  ctx.clearRect(0, 0, W, H);
  const pinBuf = new Map<string, { x: number; y: number; r: number }>();
  const spin = (lookAz * Math.PI) / 180;

  const space = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R * 1.5);
  space.addColorStop(0, '#12081a');
  space.addColorStop(0.35, '#080b18');
  space.addColorStop(1, '#010208');
  ctx.fillStyle = space;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.5, 0, Math.PI * 2);
  ctx.fill();

  for (const s of dust) {
    ctx.fillStyle = `rgba(200,210,255,${0.08 + s.s * 0.08})`;
    ctx.fillRect(cx - R * 1.3 + s.x * R * 2.6, cy - R * 1.3 + s.y * R * 2.6, s.s * 0.7, s.s * 0.7);
  }

  // ── EVERY Milky Way star (structural population) ─────────────
  const mwField = mwStarfieldBitmap(W, H, cx, cy, R, spin);
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.drawImage(mwField, 0, 0);
  ctx.restore();

  // soft MW disk wash
  const mwR = mapLyRadius(MW_EDGE_LY) * R * 0.95;
  const wash = ctx.createRadialGradient(cx, cy, 2, cx, cy, mwR);
  wash.addColorStop(0, 'rgba(255,220,160,0.12)');
  wash.addColorStop(0.45, 'rgba(180,160,220,0.06)');
  wash.addColorStop(1, 'rgba(100,120,180,0)');
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.ellipse(cx, cy, mwR, mwR * FORESHORT, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── LUNA CELESTIAL MIRROR — crescents counter-impose / align ──
  // ☉→⊕→☾ · MW limb COUNTER-IMPOSES Luna lit · far rings ALIGN with lit
  const mirror = lunaMirrorState(new Date());
  const mwLimb = mirror.mwCrescentAngle + spin;
  const uniLimb = mirror.universeAlignAngle + spin;
  drawCrescentLimb(ctx, cx, cy, mwR, mwR * FORESHORT, mwLimb, {
    color: 'rgba(232,240,255,0.9)',
    width: 2.6,
    span: Math.PI * 0.9,
    label: '☾←MW CRESCENT',
  });
  const farR = mapLyRadius(GALAXY_OUTER_LY) * R * 0.95;
  drawCrescentLimb(ctx, cx, cy, farR * 0.98, farR * FORESHORT * 0.98, uniLimb, {
    color: 'rgba(255,107,138,0.55)',
    width: 1.6,
    span: Math.PI * 0.55,
    label: 'UNIVERSE∥LUNA',
  });
  // Luna mirror pin near Sol nest (not Earth-scale — celestial mirror)
  const nestR = mapLyRadius(OORT_OUTER_LY) * R * 0.95 * 0.35;
  drawLunaMirrorPin(
    ctx,
    cx + nestR * 0.15,
    cy - nestR * 0.55,
    Math.max(5, R * 0.018),
    mirror.phase.fraction,
    `☾ MIRROR ${mirror.phase.emoji}`,
  );

  // ── Oort Cloud — first shell after orrery (Sol nest → ice → MW) ──
  drawOortCloud(ctx, cx, cy, R, spin);

  const { named } = ensureMwStars();
  drawNamedMwStars(ctx, cx, cy, R, spin, named, pinBuf);

  // guide rings — Oort · MW · Local Group · Virgo · furthest · horizon
  const rings: { ly: number; label: string; color: string }[] = [
    { ly: OORT_OUTER_LY, label: 'Oort Cloud', color: 'rgba(190,220,255,0.45)' },
    { ly: MW_EDGE_LY, label: 'Milky Way · every star', color: 'rgba(255,200,120,0.4)' },
    { ly: 2_540_000, label: 'Local Group · Andromeda', color: 'rgba(232,240,255,0.35)' },
    { ly: 53_000_000, label: 'Virgo', color: 'rgba(195,155,211,0.3)' },
    { ly: 13_400_000_000, label: 'furthest galaxies', color: 'rgba(255,107,138,0.28)' },
    { ly: GALAXY_OUTER_LY, label: 'CMB horizon', color: 'rgba(245,246,250,0.25)' },
  ];
  for (const ring of rings) {
    const rr = mapLyRadius(ring.ly) * R * 0.95;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rr, rr * FORESHORT, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.ly === MW_EDGE_LY ? 1.4 : 1.1;
    ctx.setLineDash(ring.ly === MW_EDGE_LY ? [] : [4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ring.color;
    ctx.font = '9px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(ring.label, cx + rr * 0.72, cy - rr * FORESHORT * 0.15);
  }

  const targets = cached ?? [SOL_TARGET];
  if (!cached) void ensureGalaxyTargets().then(() => undefined);

  for (const t of targets) {
    const ang = targetAngleRad(t, spin);
    const rr = mapLyRadius(Math.max(1e-6, t.dist_ly)) * R * 0.95;
    const x = cx + Math.cos(ang) * rr;
    const y = cy + Math.sin(ang) * rr * FORESHORT;
    const rad = pinR(t, R);

    if (t.igal_class !== 'sol') {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle =
        t.igal_class === 'andromeda'
          ? 'rgba(232,240,255,0.35)'
          : t.igal_class === 'furthest' || t.igal_class === 'horizon'
            ? 'rgba(255,107,138,0.22)'
            : t.igal_class === 'mw-center'
              ? 'rgba(255,140,66,0.35)'
              : 'rgba(120,140,180,0.18)';
      ctx.lineWidth = t.igal_class === 'andromeda' || t.igal_class === 'mw-center' ? 1.6 : 1;
      ctx.stroke();
    }

    if (t.igal_class === 'andromeda') {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, rad * 4);
      glow.addColorStop(0, 'rgba(200,220,255,0.55)');
      glow.addColorStop(1, 'rgba(200,220,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, rad * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = t.color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = t.igal_class === 'andromeda' || t.igal_class === 'sol' ? 2 : 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(230,225,215,0.92)';
    ctx.font =
      t.igal_class === 'andromeda' || t.igal_class === 'sol'
        ? 'bold 11px ui-monospace, monospace'
        : '9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(t.name.split('·')[0]!.trim(), x, y + rad + 12);
    if (t.igal_class !== 'sol') {
      ctx.fillStyle = 'rgba(180,190,210,0.75)';
      ctx.font = '8px ui-monospace, monospace';
      ctx.fillText(lyLabel(t.dist_ly), x, y + rad + 22);
    }

    pinBuf.set(t.id, { x, y, r: rad });
  }

  const nStars = mwStarCount();
  ctx.fillStyle = 'rgba(232,240,255,0.9)';
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `GALAXY · Oort → ${nStars.toLocaleString()} MW · ☾ LUNA MIRROR`,
    cx,
    cy + R * FORESHORT + 28,
  );
  ctx.fillStyle = 'rgba(180,190,210,0.65)';
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillText(
    `MW crescent COUNTER-IMPOSES Luna ${mirror.phase.name} · far sky ALIGNS · sea lunar-distance = remote time`,
    cx,
    cy + R * FORESHORT + 42,
  );

  lastPins = pinBuf;
}

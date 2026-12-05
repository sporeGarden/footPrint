// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * EVERY star in the Milky Way — for GALAXY stage.
 *
 * ~100–400 billion real stars cannot ship as rows. We paint a full
 * structural population (thin/thick disk · bulge · halo) that saturates
 * the MW zone, plus named OSINT/catalog anchors with known distances.
 *
 * Geometry: Sol-centric · GC at 8.178 kpc · disk edge ~100 kly.
 */
import { STARS } from './celestial.js';
import { MW_EDGE_LY } from './galaxy.js';

export { MW_EDGE_LY };

/** Galactocentric Sol radius (ly). 8.178 kpc × 3261.56 */
export const SOL_R_GC_LY = 8.178 * 3261.56;

/** Named / bright catalog star with Sol-centric distance. */
export type MwNamedStar = {
  id: string;
  name: string;
  dist_ly: number;
  /** galactic longitude-ish angle on stage (rad), or RA-derived */
  ang: number;
  mag: number;
  color: string;
};

/** Compact procedural star for dense ImageData paint. */
export type MwProcStar = {
  dist_ly: number;
  ang: number;
  mag: number; // 0 bright → 10 faint
};

const LY_PER_PC = 3.26156;

/** Known distances (ly) for bright catalog names — OSINT / Wikipedia. */
const NAMED_DIST_LY: Record<string, number> = {
  Sirius: 8.6,
  Canopus: 310,
  Vega: 25.0,
  Capella: 42.9,
  Rigel: 860,
  Betelgeuse: 640,
  Arcturus: 36.7,
  Altair: 16.7,
  Pollux: 33.8,
  Deneb: 2615,
  Aldebaran: 65.0,
  Polaris: 433,
  Achernar: 139,
  Acrux: 320,
  Antares: 550,
  Regulus: 79,
  Hadar: 390,
  Fomalhaut: 25.1,
  Procyon: 11.5,
  Spica: 250,
  Gacrux: 88,
  Mimosa: 280,
  Alphard: 180,
  Hamal: 66,
  Alpheratz: 97,
  Mirach: 197,
  Almach: 350,
  Shaula: 570,
  'Kaus Australis': 143,
  Nunki: 230,
  Castor: 51,
  Elnath: 130,
};

/** Spectral-ish tint from magnitude / name heuristics. */
function starColor(name: string, mag: number): string {
  const n = name.toLowerCase();
  if (n.includes('betelgeuse') || n.includes('antares') || n.includes('aldebaran')) return '#ffb080';
  if (n.includes('rigel') || n.includes('spica') || n.includes('regulus')) return '#c8d8ff';
  if (n.includes('vega') || n.includes('sirius')) return '#e8f0ff';
  if (mag < 0.5) return '#fff6e0';
  if (mag < 1.5) return '#ffe8c8';
  return '#dce4ff';
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 — deterministic procedural sky. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Galactocentric cylindrical → Sol-centric distance + stage angle.
 * x toward GC from Sol is −X_gc convention: GC at (−R0, 0), Sol at origin of stage.
 */
function gcToSol(
  xGcLy: number,
  yGcLy: number,
  zGcLy: number,
): { dist_ly: number; ang: number } {
  // Sol sits at (+R0, 0, 0) in GC frame → translate
  const x = xGcLy - SOL_R_GC_LY;
  const y = yGcLy;
  const z = zGcLy;
  const dist = Math.sqrt(x * x + y * y + z * z);
  const ang = Math.atan2(y, x);
  return { dist_ly: Math.max(0.5, dist), ang };
}

/** Named catalog stars (bright) — always labeled on GALAXY. */
export function namedMwStars(): MwNamedStar[] {
  const out: MwNamedStar[] = [];
  for (const s of STARS) {
    const name = s.name ?? 'star';
    const dist = NAMED_DIST_LY[name];
    if (dist == null) continue;
    // Place by RA on the stage (sky longitude stand-in)
    const ang = (s.ra * Math.PI) / 180;
    out.push({
      id: `mw-${name.toLowerCase().replace(/\s+/g, '-')}`,
      name,
      dist_ly: dist,
      ang,
      mag: s.mag,
      color: starColor(name, s.mag),
    });
  }
  // Sol neighborhood extras not in STARS list
  const extras: { name: string; dist_ly: number; ra: number; mag: number }[] = [
    { name: 'α Centauri', dist_ly: 4.37, ra: 219.9, mag: -0.1 },
    { name: 'Barnard\'s Star', dist_ly: 5.96, ra: 269.5, mag: 9.5 },
    { name: 'Wolf 359', dist_ly: 7.86, ra: 164.1, mag: 13.5 },
    { name: 'Lalande 21185', dist_ly: 8.31, ra: 165.5, mag: 7.5 },
    { name: 'Sirius B', dist_ly: 8.6, ra: 101.3, mag: 8.4 },
    { name: 'ε Eridani', dist_ly: 10.5, ra: 53.2, mag: 3.7 },
    { name: '61 Cygni', dist_ly: 11.4, ra: 316.7, mag: 5.2 },
    { name: 'Proxima Centauri', dist_ly: 4.24, ra: 217.4, mag: 11.1 },
    { name: 'Tau Ceti', dist_ly: 11.9, ra: 26.0, mag: 3.5 },
  ];
  for (const e of extras) {
    out.push({
      id: `mw-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: e.name,
      dist_ly: e.dist_ly,
      ang: (e.ra * Math.PI) / 180,
      mag: e.mag,
      color: starColor(e.name, e.mag),
    });
  }
  return out;
}

/**
 * Structural population — thin/thick disk · bulge · halo.
 * Count chosen to fill the MW stage (canvas ImageData).
 * Seed fixed so the galaxy is the same every load.
 */
export function generateMwPopulation(count = 180_000, seed = 0x4d574b59 /* 'MWKY' */): MwProcStar[] {
  const rnd = mulberry32(seed);
  const out: MwProcStar[] = [];
  // scale lengths (ly)
  const RdThin = 3.5 * 3261.56;
  const ZdThin = 0.3 * 3261.56;
  const RdThick = 4.0 * 3261.56;
  const ZdThick = 0.9 * 3261.56;
  const RBulge = 1.2 * 3261.56;
  const RHalo = 25 * 3261.56;
  let guard = 0;
  const maxTries = count * 4;

  while (out.length < count && guard++ < maxTries) {
    const u = rnd();
    let x = 0;
    let y = 0;
    let z = 0;
    let mag = 6;

    if (u < 0.68) {
      // thin disk — exponential radial + sech² vertical
      const r = -RdThin * Math.log(Math.max(1e-9, rnd()));
      const θ = rnd() * Math.PI * 2;
      x = r * Math.cos(θ);
      y = r * Math.sin(θ);
      const n1 = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
      z = n1 * ZdThin;
      mag = 4 + rnd() * 6;
    } else if (u < 0.83) {
      // thick disk
      const r = -RdThick * Math.log(Math.max(1e-9, rnd()));
      const θ = rnd() * Math.PI * 2;
      x = r * Math.cos(θ);
      y = r * Math.sin(θ);
      const n1 = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
      z = n1 * ZdThick;
      mag = 5 + rnd() * 5;
    } else if (u < 0.94) {
      // bulge — flattened gaussian
      const n1 = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
      const n2 = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
      const n3 = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
      x = n1 * RBulge;
      y = n2 * RBulge;
      z = n3 * RBulge * 0.6;
      mag = 3 + rnd() * 5;
    } else {
      // stellar halo — power-law-ish
      const r = RHalo * Math.pow(rnd(), 0.4);
      const θ = rnd() * Math.PI * 2;
      const φ = Math.acos(2 * rnd() - 1);
      x = r * Math.sin(φ) * Math.cos(θ);
      y = r * Math.sin(φ) * Math.sin(θ);
      z = r * Math.cos(φ);
      mag = 6 + rnd() * 4;
    }

    // Spiral arm modulation (2-arm log spiral hint)
    const rxy = Math.hypot(x, y);
    if (rxy > 1000 && u < 0.83) {
      const arm = Math.sin(2 * (Math.atan2(y, x) - Math.log(rxy / 5000)));
      if (arm < -0.35 && rnd() > 0.5) continue; // inter-arm skip
    }

    const { dist_ly, ang } = gcToSol(x, y, z);
    if (dist_ly > MW_EDGE_LY * 1.35) continue;
    out.push({ dist_ly, ang, mag });
  }
  return out;
}

let procCache: MwProcStar[] | null = null;
let namedCache: MwNamedStar[] | null = null;

export function ensureMwStars(): { named: MwNamedStar[]; proc: MwProcStar[] } {
  namedCache ??= namedMwStars();
  procCache ??= generateMwPopulation();
  return { named: namedCache, proc: procCache };
}

export function mwStarCount(): number {
  const { named, proc } = ensureMwStars();
  return named.length + proc.length;
}

/** Stable id helper for tests. */
export function mwSeedTag(): string {
  return `mw-${hashStr('milky-way-every-star').toString(16)}`;
}

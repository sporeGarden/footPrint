// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Catalog stars · galaxies · Milky Way edge for outer celestial field / sky mode.
 */
import { deg, rad } from './math.js';

/** Bright catalog stars — RA/Dec deg J2000. Polaris = north star. */
export const STARS: readonly { ra: number; dec: number; mag: number; name?: string }[] = [
  { ra: 101.287, dec: -16.716, mag: 0.0, name: 'Sirius' },
  { ra: 219.902, dec: -60.833, mag: 0.0, name: 'Canopus' },
  { ra: 279.235, dec: 38.784, mag: 0.0, name: 'Vega' },
  { ra: 78.634, dec: 45.998, mag: 0.1, name: 'Capella' },
  { ra: 78.6345, dec: -8.2016, mag: 0.1, name: 'Rigel' },
  { ra: 88.7929, dec: 7.4071, mag: 0.5, name: 'Betelgeuse' },
  { ra: 213.915, dec: 19.182, mag: 0.0, name: 'Arcturus' },
  { ra: 297.696, dec: 8.868, mag: 0.8, name: 'Altair' },
  { ra: 116.329, dec: 28.026, mag: 0.3, name: 'Pollux' },
  { ra: 310.358, dec: 45.28, mag: 1.3, name: 'Deneb' },
  { ra: 68.98, dec: 16.509, mag: 0.9, name: 'Aldebaran' },
  { ra: 37.9546, dec: 89.2642, mag: 2.0, name: 'Polaris' },
  { ra: 14.177, dec: -57.237, mag: 0.5, name: 'Achernar' },
  { ra: 186.65, dec: -63.099, mag: 0.8, name: 'Acrux' },
  { ra: 247.352, dec: -26.432, mag: 1.1, name: 'Antares' },
  { ra: 152.093, dec: 11.967, mag: 1.4, name: 'Regulus' },
  { ra: 95.988, dec: -52.696, mag: 0.5, name: 'Hadar' },
  { ra: 344.413, dec: -29.622, mag: 1.2, name: 'Fomalhaut' },
  // extras — denser named field
  { ra: 114.827, dec: 5.225, mag: 0.4, name: 'Procyon' },
  { ra: 201.298, dec: -11.161, mag: 1.0, name: 'Spica' },
  { ra: 187.791, dec: -57.113, mag: 1.6, name: 'Gacrux' },
  { ra: 191.93, dec: -59.689, mag: 1.3, name: 'Mimosa' },
  { ra: 141.897, dec: -8.6586, mag: 2.0, name: 'Alphard' },
  { ra: 31.793, dec: 23.462, mag: 2.0, name: 'Hamal' },
  { ra: 2.097, dec: 29.091, mag: 2.1, name: 'Alpheratz' },
  { ra: 17.433, dec: 35.62, mag: 2.1, name: 'Mirach' },
  { ra: 30.975, dec: 42.33, mag: 2.1, name: 'Almach' },
  { ra: 263.402, dec: -37.104, mag: 1.6, name: 'Shaula' },
  { ra: 269.152, dec: -34.384, mag: 1.8, name: 'Kaus Australis' },
  { ra: 276.043, dec: -34.384, mag: 2.0, name: 'Nunki' },
  { ra: 113.65, dec: 31.888, mag: 1.6, name: 'Castor' },
  { ra: 81.573, dec: 28.608, mag: 1.7, name: 'Elnath' },
];

/** Soft deep-sky blobs — galaxies / Magellanic Clouds (RA/Dec J2000). */
export type Galaxy = {
  ra: number;
  dec: number;
  name: string;
  /** apparent angular size hint (deg) for glow radius */
  sizeDeg: number;
  /** soft tint */
  tint: string;
};

export const GALAXIES: readonly Galaxy[] = [
  { ra: 10.6847, dec: 41.269, name: 'Andromeda M31', sizeDeg: 3.2, tint: '180,200,255' },
  { ra: 23.4621, dec: 30.6599, name: 'Triangulum M33', sizeDeg: 1.4, tint: '170,210,255' },
  { ra: 80.8942, dec: -69.7561, name: 'LMC', sizeDeg: 5.5, tint: '255,210,180' },
  { ra: 13.1866, dec: -72.8286, name: 'SMC', sizeDeg: 3.2, tint: '255,200,170' },
  { ra: 148.8882, dec: 69.0653, name: 'Bode M81', sizeDeg: 1.6, tint: '190,210,255' },
  { ra: 202.4696, dec: 47.1952, name: 'Whirlpool M51', sizeDeg: 1.1, tint: '200,190,255' },
  { ra: 201.3651, dec: -43.0191, name: 'Centaurus A', sizeDeg: 1.8, tint: '255,200,160' },
  { ra: 189.9976, dec: -11.6231, name: 'Sombrero M104', sizeDeg: 1.0, tint: '220,200,170' },
  { ra: 187.706, dec: 12.3911, name: 'Virgo M87', sizeDeg: 1.2, tint: '200,190,255' },
  { ra: 83.6331, dec: 22.0145, name: 'Crab M1', sizeDeg: 0.7, tint: '180,255,220' },
];

/** IAU galactic → equatorial J2000 (deg). */
export function galacticToRaDec(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const αG = rad(192.85948);
  const δG = rad(27.12825);
  const lNCP = rad(122.93192);
  const l = rad(lDeg);
  const b = rad(bDeg);
  const sinb = Math.sin(b);
  const cosb = Math.cos(b);
  const sinδG = Math.sin(δG);
  const cosδG = Math.cos(δG);
  const cosΔ = Math.cos(lNCP - l);
  const sinΔ = Math.sin(lNCP - l);
  const sinδ = sinδG * sinb + cosδG * cosb * cosΔ;
  const y = cosb * sinΔ;
  const x = cosδG * sinb - sinδG * cosb * cosΔ;
  const α = αG - Math.atan2(y, x);
  const δ = Math.asin(Math.max(-1, Math.min(1, sinδ)));
  return { ra: ((deg(α) % 360) + 360) % 360, dec: deg(δ) };
}

/** Sample points along the galactic equator (Milky Way spine). */
export function milkyWaySpine(stepDeg = 4): { ra: number; dec: number }[] {
  const out: { ra: number; dec: number }[] = [];
  for (let l = 0; l < 360; l += stepDeg) {
    out.push(galacticToRaDec(l, 0));
  }
  return out;
}

/** Soft edge ridges of the Milky Way band (|b| ≈ ±12°). */
export function milkyWayEdges(stepDeg = 5): {
  north: { ra: number; dec: number }[];
  south: { ra: number; dec: number }[];
} {
  const north: { ra: number; dec: number }[] = [];
  const south: { ra: number; dec: number }[] = [];
  for (let l = 0; l < 360; l += stepDeg) {
    north.push(galacticToRaDec(l, 12));
    south.push(galacticToRaDec(l, -12));
  }
  return { north, south };
}

/** Ecliptic λ → approximate RA/Dec (deg) at mean obliquity. */
export function eclipticToRaDec(lonDeg: number, latDeg = 0): { ra: number; dec: number } {
  const eps = rad(23.439291);
  const β = rad(latDeg);
  const λ = rad(lonDeg);
  const ra = Math.atan2(Math.sin(λ) * Math.cos(eps) - Math.tan(β) * Math.sin(eps), Math.cos(λ));
  const dec = Math.asin(
    Math.sin(β) * Math.cos(eps) + Math.cos(β) * Math.sin(eps) * Math.sin(λ),
  );
  return { ra: ((deg(ra) % 360) + 360) % 360, dec: deg(dec) };
}

export function makeStarfield(n: number, seed = 42): { x: number; y: number; s: number }[] {
  let s = seed;
  const rnd = (): number => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const out: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: rnd(), y: rnd(), s: 0.45 + rnd() * 2.4 });
  }
  return out;
}

/** Calendar year label for TIME slider (−4000…2100). */
export function formatSkyYear(y: number): string {
  if (y < 0) return `${Math.abs(y)} BCE`;
  if (y === 0) return '1 BCE';
  return `${y} CE`;
}

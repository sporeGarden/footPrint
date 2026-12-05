// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Orrery — Schlyter heliocentric orbits (same math as HUD gaiaSky / sky.js).
 * Sun · Moon · 9 planets (Mercury…Neptune + Pluto) for FootPrint → hud.primals.eco enmesh.
 *
 * Epoch: d = days from 1999-12-31 0h (Schlyter). Perturbations for Jupiter/Saturn/Uranus.
 */
const DEG = Math.PI / 180;
const DAY_MS = 86400000;

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto';

export type OrreryBody = {
  id: PlanetId | 'sun' | 'moon';
  name: string;
  glyph: string;
  color: string;
  /** heliocentric distance AU (moon = Earth–Moon AU) */
  au: number;
  /** heliocentric ecliptic longitude deg (moon = around Earth) */
  lonDeg: number;
  xAu: number;
  yAu: number;
  zAu: number;
  /** mean orbital AU (circle guide) */
  meanAu: number;
};

function rev(x: number): number {
  return x - Math.floor(x / 360) * 360;
}

function kepler(M: number, e: number): number {
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

/** delta-T seconds (Espenak/Meeus piecewise — matches sky.js). */
function deltaT(year: number): number {
  const y = year;
  let u: number;
  let t: number;
  if (y < -500) {
    u = (y - 1820) / 100;
    return -20 + 32 * u * u;
  }
  if (y < 500) {
    u = y / 100;
    return (
      10583.6 -
      1014.41 * u +
      33.78311 * u * u -
      5.952053 * Math.pow(u, 3) -
      0.1798452 * Math.pow(u, 4) +
      0.022174192 * Math.pow(u, 5) +
      0.0090316521 * Math.pow(u, 6)
    );
  }
  if (y < 1600) {
    u = (y - 1000) / 100;
    return (
      1574.2 -
      556.01 * u +
      71.23472 * u * u +
      0.319781 * Math.pow(u, 3) -
      0.8503463 * Math.pow(u, 4) -
      0.005050998 * Math.pow(u, 5) +
      0.0083572073 * Math.pow(u, 6)
    );
  }
  if (y < 1700) {
    t = y - 1600;
    return 120 - 0.9808 * t - 0.01532 * t * t + Math.pow(t, 3) / 7129;
  }
  if (y < 1800) {
    t = y - 1700;
    return 8.83 + 0.1603 * t - 0.0059285 * t * t + 0.00013336 * Math.pow(t, 3) - Math.pow(t, 4) / 1174000;
  }
  if (y < 1860) {
    t = y - 1800;
    return (
      13.72 -
      0.332447 * t +
      0.0068612 * t * t +
      0.0041116 * Math.pow(t, 3) -
      0.00037436 * Math.pow(t, 4) +
      0.0000121272 * Math.pow(t, 5) -
      0.0000001699 * Math.pow(t, 6) +
      0.000000000875 * Math.pow(t, 7)
    );
  }
  if (y < 1900) {
    t = y - 1860;
    return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * Math.pow(t, 3) - 0.0004473624 * Math.pow(t, 4) + Math.pow(t, 5) / 233174;
  }
  if (y < 1920) {
    t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * Math.pow(t, 3) - 0.000197 * Math.pow(t, 4);
  }
  if (y < 1941) {
    t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * Math.pow(t, 3);
  }
  if (y < 1961) {
    t = y - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + Math.pow(t, 3) / 2547;
  }
  if (y < 1986) {
    t = y - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - Math.pow(t, 3) / 718;
  }
  if (y < 2005) {
    t = y - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * Math.pow(t, 3) +
      0.000651814 * Math.pow(t, 4) +
      0.00002373599 * Math.pow(t, 5)
    );
  }
  if (y < 2050) {
    t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (y < 2150) {
    u = (y - 1820) / 100;
    return -20 + 32 * u * u - 0.5628 * (2150 - y);
  }
  u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

/** [N, i, w, a, e, M] deg / AU — Schlyter (HUD sky.js) + Pluto. */
type OrbitFn = (d: number) => readonly [number, number, number, number, number, number];

const ORBITS: Record<Exclude<PlanetId, 'earth'>, OrbitFn> = {
  mercury: (d) => [48.3313 + 3.24587e-5 * d, 7.0047 + 5.0e-8 * d, 29.1241 + 1.01444e-5 * d, 0.387098, 0.205635 + 5.59e-10 * d, 168.6562 + 4.0923344368 * d],
  venus: (d) => [76.6799 + 2.4659e-5 * d, 3.3946 + 2.75e-8 * d, 54.891 + 1.38374e-5 * d, 0.72333, 0.006773 - 1.302e-9 * d, 48.0052 + 1.6021302244 * d],
  mars: (d) => [49.5574 + 2.11081e-5 * d, 1.8497 - 1.78e-8 * d, 286.5016 + 2.92961e-5 * d, 1.523688, 0.093405 + 2.516e-9 * d, 18.6021 + 0.5240207766 * d],
  jupiter: (d) => [100.4542 + 2.76854e-5 * d, 1.303 - 1.557e-7 * d, 273.8777 + 1.64505e-5 * d, 5.20256, 0.048498 + 4.469e-9 * d, 19.895 + 0.0830853001 * d],
  saturn: (d) => [113.6634 + 2.3898e-5 * d, 2.4886 - 1.081e-7 * d, 339.3939 + 2.97661e-5 * d, 9.55475, 0.055546 - 9.499e-9 * d, 316.967 + 0.0334442282 * d],
  uranus: (d) => [74.0005 + 1.3978e-5 * d, 0.7733 + 1.9e-8 * d, 96.6612 + 3.0565e-5 * d, 19.18171 - 1.55e-8 * d, 0.047318 + 7.45e-9 * d, 142.5905 + 0.011725806 * d],
  neptune: (d) => [131.7806 + 3.0173e-5 * d, 1.77 - 2.55e-7 * d, 272.8461 - 6.027e-6 * d, 30.05826 + 3.313e-8 * d, 0.008606 + 2.15e-9 * d, 260.2471 + 0.005995147 * d],
  // Pluto — Schlyter-style mean elements (pedagogical; enmesh with HUD later)
  pluto: (d) => [110.30347 + 2.839e-5 * d, 17.14175 + 8.4e-9 * d, 113.76349 + 1.548e-5 * d, 39.48168677, 0.24880766 + 1.7e-9 * d, 14.86012204 + 0.00408631541 * d],
};

const META: Record<
  PlanetId | 'sun' | 'moon',
  { name: string; glyph: string; color: string; meanAu: number }
> = {
  sun: { name: 'Sun', glyph: '☉', color: '#f5c542', meanAu: 0 },
  moon: { name: 'Moon', glyph: '☾', color: '#c0c8d4', meanAu: 0.00257 },
  mercury: { name: 'Mercury', glyph: '☿', color: '#b0b8c0', meanAu: 0.387 },
  venus: { name: 'Venus', glyph: '♀', color: '#e8c878', meanAu: 0.723 },
  earth: { name: 'Earth', glyph: '⊕', color: '#2ecc71', meanAu: 1.0 },
  mars: { name: 'Mars', glyph: '♂', color: '#e74c3c', meanAu: 1.524 },
  jupiter: { name: 'Jupiter', glyph: '♃', color: '#e0a86a', meanAu: 5.203 },
  saturn: { name: 'Saturn', glyph: '♄', color: '#f0d090', meanAu: 9.555 },
  uranus: { name: 'Uranus', glyph: '♅', color: '#7ec8e0', meanAu: 19.182 },
  neptune: { name: 'Neptune', glyph: '♆', color: '#4169e1', meanAu: 30.058 },
  pluto: { name: 'Pluto', glyph: '♇', color: '#c4a882', meanAu: 39.482 },
};

function helioFromElements(
  q: readonly [number, number, number, number, number, number],
  pullDeg = 0,
): { x: number; y: number; z: number; r: number; lon: number } {
  const [N0, i0, w0, a, e, M0] = q;
  const E = kepler(rev(M0) * DEG, e);
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.sqrt(xv * xv + yv * yv);
  const u = Math.atan2(yv, xv) + w0 * DEG;
  const N = N0 * DEG;
  const i = i0 * DEG;
  let x = r * (Math.cos(N) * Math.cos(u) - Math.sin(N) * Math.sin(u) * Math.cos(i));
  let y = r * (Math.sin(N) * Math.cos(u) + Math.cos(N) * Math.sin(u) * Math.cos(i));
  const z = r * Math.sin(u) * Math.sin(i);
  if (pullDeg) {
    const flat = Math.sqrt(x * x + y * y);
    const lon = Math.atan2(y, x) + pullDeg * DEG;
    x = flat * Math.cos(lon);
    y = flat * Math.sin(lon);
  }
  return { x, y, z, r, lon: rev(Math.atan2(y, x) / DEG) };
}

function daysFromSchlyterEpoch(ms: number): { d: number; year: number } {
  const year = 2000 + (ms - 946684800000) / (365.2425 * DAY_MS);
  const dt = deltaT(year);
  const d = (ms + dt * 1000) / DAY_MS - 10956;
  return { d, year };
}

/** Sun + Earth heliocentric from Schlyter solar ellipse (same as sky.js). */
function sunEarth(d: number): {
  sunLon: number;
  sunFar: number;
  earthX: number;
  earthY: number;
  earthZ: number;
} {
  const T = (d - 1.5) / 36525;
  const T2 = T * T;
  const ws = 282.9404 + 4.70935e-5 * d + 0.0004569 * T2;
  const es = 0.016709 - 1.151e-9 * d;
  const Ms = rev(356.047 + 0.9856002585 * d - 0.0001537 * T2);
  const E = kepler(Ms * DEG, es);
  const lonS = Math.atan2(Math.sqrt(1 - es * es) * Math.sin(E), Math.cos(E) - es) + ws * DEG;
  const sunFar = Math.sqrt(Math.pow(Math.cos(E) - es, 2) + (1 - es * es) * Math.pow(Math.sin(E), 2));
  const sunLon = rev((lonS / DEG));
  // Earth opposite the Sun on the same radius (heliocentric)
  const earthLon = rev(sunLon + 180);
  const er = sunFar;
  return {
    sunLon,
    sunFar,
    earthX: er * Math.cos(earthLon * DEG),
    earthY: er * Math.sin(earthLon * DEG),
    earthZ: 0,
  };
}

/** Moon heliocentric ≈ Earth + lunar offset (Schlyter lunar distance / ecliptic). */
function moonAroundEarth(
  d: number,
  earthX: number,
  earthY: number,
  earthZ: number,
): { x: number; y: number; z: number; rAu: number; lon: number } {
  const T = (d - 1.5) / 36525;
  const T2 = T * T;
  const Nm = (125.1228 - 0.0529538083 * d + 0.0020754 * T2) * DEG;
  const im = 5.1454 * DEG;
  const wm = 318.0634 + 0.1643573223 * d - 0.0123954 * T2;
  const Mm = rev(115.3654 + 13.0649929509 * d + 0.0087414 * T2);
  const em = 0.0549;
  const Em = kepler(Mm * DEG, em);
  // 60.2666 Earth radii → AU (1 AU ≈ 23454.8 R⊕)
  const rEr = 60.2666 * (Math.cos(Em) - em);
  const yv = 60.2666 * Math.sqrt(1 - em * em) * Math.sin(Em);
  let r = Math.sqrt(rEr * rEr + yv * yv);
  const u = Math.atan2(yv, rEr) + wm * DEG;
  let xh = r * (Math.cos(Nm) * Math.cos(u) - Math.sin(Nm) * Math.sin(u) * Math.cos(im));
  let yh = r * (Math.sin(Nm) * Math.cos(u) + Math.cos(Nm) * Math.sin(u) * Math.cos(im));
  let zh = r * Math.sin(u) * Math.sin(im);
  // light perturbations (principal)
  const Lm = rev(Nm / DEG + wm + Mm);
  const ws = 282.9404 + 4.70935e-5 * d;
  const Ms = rev(356.047 + 0.9856002585 * d);
  const Ls = rev(Ms + ws);
  const D = (Lm - Ls) * DEG;
  const F = (Lm - Nm / DEG) * DEG;
  const a = Mm * DEG;
  const b = Ms * DEG;
  let lonM = Math.atan2(yh, xh) / DEG;
  lonM +=
    -1.274 * Math.sin(a - 2 * D) +
    0.658 * Math.sin(2 * D) -
    0.186 * Math.sin(b) -
    0.059 * Math.sin(2 * a - 2 * D) -
    0.057 * Math.sin(a - 2 * D + b) +
    0.053 * Math.sin(a + 2 * D) +
    0.046 * Math.sin(2 * D - b) +
    0.041 * Math.sin(a - b) -
    0.035 * Math.sin(D);
  let latM = Math.atan2(zh, Math.sqrt(xh * xh + yh * yh)) / DEG;
  latM += -0.173 * Math.sin(F - 2 * D) - 0.055 * Math.sin(a - F - 2 * D);
  r += -0.58 * Math.cos(a - 2 * D) - 0.46 * Math.cos(2 * D);
  const rAu = r / 23454.8;
  const lonR = lonM * DEG;
  const latR = latM * DEG;
  const dx = rAu * Math.cos(latR) * Math.cos(lonR);
  const dy = rAu * Math.cos(latR) * Math.sin(lonR);
  const dz = rAu * Math.sin(latR);
  return {
    x: earthX + dx,
    y: earthY + dy,
    z: earthZ + dz,
    rAu,
    lon: rev(lonM),
  };
}

/**
 * Full orrery snapshot at Date — heliocentric ecliptic coords (AU).
 * Same orbital family as HUD `gaiaSky` / `sky.js` for enmesh into hud.primals.eco.
 */
export function orreryAt(dt: Date = new Date()): OrreryBody[] {
  const ms = dt.getTime();
  const { d } = daysFromSchlyterEpoch(ms);
  const se = sunEarth(d);

  const Mj = ORBITS.jupiter(d)[5] * DEG;
  const Mt = ORBITS.saturn(d)[5] * DEG;
  const Mu = ORBITS.uranus(d)[5] * DEG;
  const pull: Partial<Record<Exclude<PlanetId, 'earth'>, number>> = {
    jupiter:
      -0.332 * Math.sin(2 * Mj - 5 * Mt - 67.6 * DEG) -
      0.056 * Math.sin(2 * Mj - 2 * Mt + 21 * DEG) +
      0.042 * Math.sin(3 * Mj - 5 * Mt + 21 * DEG) -
      0.036 * Math.sin(Mj - 2 * Mt) +
      0.022 * Math.cos(Mj - Mt) +
      0.023 * Math.sin(2 * Mj - 3 * Mt + 52 * DEG) -
      0.016 * Math.sin(Mj - 5 * Mt - 69 * DEG),
    saturn:
      0.812 * Math.sin(2 * Mj - 5 * Mt - 67.6 * DEG) -
      0.229 * Math.cos(2 * Mj - 4 * Mt - 2 * DEG) +
      0.119 * Math.sin(Mj - 2 * Mt - 3 * DEG) +
      0.046 * Math.sin(2 * Mj - 6 * Mt - 69 * DEG) +
      0.014 * Math.sin(Mj - 3 * Mt + 32 * DEG),
    uranus:
      0.04 * Math.sin(Mt - 2 * Mu + 6 * DEG) +
      0.035 * Math.sin(Mt - 3 * Mu + 33 * DEG) -
      0.015 * Math.sin(Mj - Mu + 20 * DEG),
  };

  const out: OrreryBody[] = [
    {
      id: 'sun',
      ...META.sun,
      au: 0,
      lonDeg: 0,
      xAu: 0,
      yAu: 0,
      zAu: 0,
    },
  ];

  const order: Exclude<PlanetId, 'earth'>[] = [
    'mercury',
    'venus',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'pluto',
  ];

  // insert Earth after Venus in paint order — compute first
  const earthBody: OrreryBody = {
    id: 'earth',
    ...META.earth,
    au: se.sunFar,
    lonDeg: rev(se.sunLon + 180),
    xAu: se.earthX,
    yAu: se.earthY,
    zAu: se.earthZ,
  };

  for (const id of order) {
    const h = helioFromElements(ORBITS[id](d), pull[id] ?? 0);
    const m = META[id];
    const body: OrreryBody = {
      id,
      name: m.name,
      glyph: m.glyph,
      color: m.color,
      au: h.r,
      lonDeg: h.lon,
      xAu: h.x,
      yAu: h.y,
      zAu: h.z,
      meanAu: m.meanAu,
    };
    if (id === 'venus') {
      out.push(body);
      out.push(earthBody);
    } else {
      out.push(body);
    }
  }

  const moon = moonAroundEarth(d, se.earthX, se.earthY, se.earthZ);
  out.push({
    id: 'moon',
    ...META.moon,
    au: moon.rAu,
    lonDeg: moon.lon,
    xAu: moon.x,
    yAu: moon.y,
    zAu: moon.z,
  });

  return out;
}

/** Log-compressed AU → unit radius (0…1) so Mercury…Pluto share one stage. */
export function mapAuRadius(au: number, outerAu = 40): number {
  return Math.log(1 + Math.max(0, au)) / Math.log(1 + outerAu);
}

export const ORRERY_PLANET_ORDER: readonly PlanetId[] = [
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

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Live Jovian sky poses — ORIGIN = Jupiter.
 * Kenshi globe drinks this to face Callisto/Himalia · dark→♃+Io+Europa.
 */
export type MoonPose = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  ring: string;
  kenshi?: boolean;
};

export type JovianSkyState = {
  ts: number;
  jupiter: { lat: number; lon: number };
  moons: Record<string, MoonPose>;
};

let state: JovianSkyState | null = null;
const listeners = new Set<() => void>();

export function publishJovianSky(next: JovianSkyState): void {
  state = next;
  for (const cb of listeners) {
    try {
      cb();
    } catch {
      /* ignore listener faults */
    }
  }
}

export function readJovianSky(): JovianSkyState | null {
  return state;
}

export function onJovianSky(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Unit bearing in map plane from A → B (lon/lat as x/y). */
export function mapBearing(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
): { dx: number; dy: number; ang: number } {
  const dx = to.lon - from.lon;
  const dy = to.lat - from.lat;
  const len = Math.hypot(dx, dy) || 1;
  return { dx: dx / len, dy: dy / len, ang: Math.atan2(dy, dx) };
}

/**
 * Face law from Ganymede:
 * - dark / tip → Jupiter (anchored) · Io · Europa (inner triad)
 * - Kenshi living face → Callisto · Himalia (outer)
 */
export function ganymedeFaceLaw(sky: JovianSkyState): {
  darkAng: number;
  kenshiAng: number;
  ganymede: MoonPose | null;
} | null {
  const g = sky.moons['ganymede'];
  if (!g) return null;
  const j = mapBearing(g, sky.jupiter);
  const io = sky.moons['io'] ? mapBearing(g, sky.moons['io']) : j;
  const eu = sky.moons['europa'] ? mapBearing(g, sky.moons['europa']) : j;
  // Dark triad average (toward ♃ / Io / Europa)
  let dx = j.dx + io.dx + eu.dx;
  let dy = j.dy + io.dy + eu.dy;
  const dlen = Math.hypot(dx, dy) || 1;
  dx /= dlen;
  dy /= dlen;
  const darkAng = Math.atan2(dy, dx);

  const ca = sky.moons['callisto'] ? mapBearing(g, sky.moons['callisto']) : null;
  const hi = sky.moons['himalia'] ? mapBearing(g, sky.moons['himalia']) : null;
  let kx = ca ? ca.dx : -dx;
  let ky = ca ? ca.dy : -dy;
  if (hi) {
    kx += hi.dx;
    ky += hi.dy;
  }
  const klen = Math.hypot(kx, ky) || 1;
  const kenshiAng = Math.atan2(ky / klen, kx / klen);

  return { darkAng, kenshiAng, ganymede: g };
}

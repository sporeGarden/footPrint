// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Live Sol-centered sky poses — ORIGIN = ☉.
 * Planets + Luna drink this for face/lighting hooks.
 */
export type BodyPose = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  kind: 'planet' | 'moon' | 'star';
  home?: boolean;
  parent?: string;
};

export type SolarSkyState = {
  ts: number;
  sun: { lat: number; lon: number };
  bodies: Record<string, BodyPose>;
};

let state: SolarSkyState | null = null;
const listeners = new Set<() => void>();

export function publishSolarSky(next: SolarSkyState): void {
  state = next;
  for (const cb of listeners) {
    try {
      cb();
    } catch {
      /* ignore listener faults */
    }
  }
}

export function readSolarSky(): SolarSkyState | null {
  return state;
}

export function onSolarSky(cb: () => void): () => void {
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

/** Lit face of a body points roughly away from Sol (day side). */
export function litFaceFromSun(
  sky: SolarSkyState,
  bodyId: string,
): { litAng: number; body: BodyPose } | null {
  const body = sky.bodies[bodyId];
  if (!body) return null;
  const fromSun = mapBearing(sky.sun, body);
  return { litAng: fromSun.ang, body };
}

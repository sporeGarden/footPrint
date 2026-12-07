// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ALL named moons of the Solar System — barrel after cycle-15 split (≤1000/file).
 * Chunks: inner (Earth·Mars·Jupiter) · Saturn · ice (Uranus·Neptune·Pluto).
 */
import type { MoonParent, SolarMoon } from './solar-moon-types.js';
import { SOLAR_MOONS_CHUNK as INNER } from './solar-moons-inner.js';
import { SOLAR_MOONS_CHUNK as SATURN } from './solar-moons-saturn.js';
import { SOLAR_MOONS_CHUNK as ICE } from './solar-moons-ice.js';

export type { MoonParent, SolarMoon } from './solar-moon-types.js';
export { JUP, SAT, URA, NEP, PLU } from './solar-moon-types.js';

export const SOLAR_MOONS: readonly SolarMoon[] = [...INNER, ...SATURN, ...ICE];

const byId = new Map(SOLAR_MOONS.map((m) => [m.id, m]));

export function solarMoon(id: string): SolarMoon | undefined {
  return byId.get(id);
}

export function moonsOf(parent: MoonParent): SolarMoon[] {
  return SOLAR_MOONS.filter((m) => m.parent === parent);
}

export function walkableMoons(): SolarMoon[] {
  return SOLAR_MOONS.filter((m) => m.walkable);
}

export function isSolarMoonId(id: string): boolean {
  return byId.has(id);
}

export function moonCountByParent(): Record<MoonParent, number> {
  const out: Record<MoonParent, number> = {
    earth: 0,
    mars: 0,
    jupiter: 0,
    saturn: 0,
    uranus: 0,
    neptune: 0,
    pluto: 0,
  };
  for (const m of SOLAR_MOONS) out[m.parent] += 1;
  return out;
}

/** Stable pedagogical angle for moon i around parent (radians). */
export function moonAngle(id: string, tMs: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) >>> 0;
  const day = tMs / 86400000;
  return ((h % 360) * Math.PI) / 180 + day * (0.35 + (h % 17) * 0.02);
}

/** Exaggerated ring radius in stage units from parent pin radius. */
export function moonRingScale(orbitKm: number, parent: MoonParent): number {
  // compress real km into visible rings; Galileans / Titan get priority spacing
  // Earth brood (Luna) uses paint-solar `lunaOrbitPx` — keep earth base tight if reused
  const log = Math.log10(Math.max(orbitKm, 1000));
  const base = parent === 'earth' ? 2.55 : parent === 'mars' ? 1.8 : parent === 'jupiter' ? 2.8 : 2.2;
  return base + (log - 5) * 0.55;
}

export const GANYMEDE_KENSHI = {
  id: 'ganymede',
  alias: 'Kenshi.Reborn',
  note: 'Ganymede = Kenshi.Reborn — our moon of rebirth',
} as const;

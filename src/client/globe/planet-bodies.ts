// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Focusable / walkable bodies — planets + ALL solar moons (Luna first,
 * Ganymede = Kenshi.Reborn, then the full named brood).
 */
import type { OrreryBody } from './orrery.js';
import { planetMyth, withMythNote } from './planet-mythology.js';
import {
  isSolarMoonId,
  solarMoon,
  walkableMoons,
  type SolarMoon,
} from './solar-moons.js';

export type PlanetWalkId = 'sun' | 'mercury' | 'moon' | 'mars' | 'neptune';

export type WalkBodyId = string; // planet walk ids + solar moon ids

export type PlanetBodyMeta = {
  id: WalkBodyId;
  name: string;
  glyph: string;
  color: string;
  crs: string;
  radiusKm: number;
  walk: { lat: number; lon: number; zoom: number };
  walkable: boolean;
  note: string;
  alias?: string;
  parent?: string;
  kind: 'planet' | 'moon' | 'star';
  /** Greek classical name — Ares, Helios/Apollo, … */
  mythGreek?: string;
};

const PLANET_CORE: readonly PlanetBodyMeta[] = [
  {
    id: 'moon',
    name: 'Luna',
    glyph: '☾',
    color: '#c0c8d4',
    crs: 'selenographic',
    radiusKm: 1737.4,
    walk: { lat: 0.67, lon: 23.47, zoom: 5 },
    walkable: true,
    note: withMythNote(
      'moon',
      'closest satellite · ⊕→☾ baseline triangulates the system · Apollo walk',
    ),
    alias: 'The Moon',
    parent: 'earth',
    kind: 'moon',
    mythGreek: planetMyth('moon')?.greek,
  },
  {
    id: 'mars',
    name: 'Mars',
    glyph: '♂',
    color: '#e74c3c',
    crs: 'areocentric',
    radiusKm: 3389.5,
    walk: { lat: 18.44, lon: 77.45, zoom: 5 },
    walkable: true,
    note: withMythNote('mars', 'Olympus · Valles · Jezero'),
    kind: 'planet',
    mythGreek: planetMyth('mars')?.greek,
  },
  {
    id: 'mercury',
    name: 'Mercury',
    glyph: '☿',
    color: '#b0b8c0',
    crs: 'hermographic',
    radiusKm: 2439.7,
    walk: { lat: 30, lon: -170, zoom: 4 },
    walkable: true,
    note: withMythNote('mercury', 'Caloris · scarps'),
    kind: 'planet',
    mythGreek: planetMyth('mercury')?.greek,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    glyph: '♆',
    color: '#4169e1',
    crs: 'neptunographic (atm · teaching)',
    radiusKm: 24622,
    walk: { lat: -20, lon: 0, zoom: 3 },
    walkable: true,
    note: withMythNote('neptune', 'Dark Spot · Triton brood'),
    kind: 'planet',
    mythGreek: planetMyth('neptune')?.greek,
  },
  {
    id: 'sun',
    name: 'Sun',
    glyph: '☉',
    color: '#f5c542',
    crs: 'heliographic',
    radiusKm: 695700,
    walk: { lat: 0, lon: 0, zoom: 3 },
    walkable: true,
    note: withMythNote('sun', 'Photosphere · Skellig sun-dancer'),
    kind: 'star',
    mythGreek: planetMyth('sun')?.greekAlt ?? planetMyth('sun')?.greek,
  },
];

function moonToMeta(m: SolarMoon): PlanetBodyMeta {
  return {
    id: m.id,
    name: m.alias ? `${m.name} · ${m.alias}` : m.name,
    glyph: m.id === 'moon' ? '☾' : m.id === 'ganymede' ? '♁' : '◦',
    color: m.color,
    crs: m.crs,
    radiusKm: m.radiusKm,
    walk: m.walk ?? { lat: 0, lon: 0, zoom: 3 },
    walkable: m.walkable,
    note: m.note ?? `${m.designation ?? m.name} · ${m.parent}`,
    alias: m.alias,
    parent: m.parent,
    kind: 'moon',
  };
}

/** Planets + walkable moons (Luna deduped once). */
export const PLANET_BODIES: readonly PlanetBodyMeta[] = (() => {
  const moons = walkableMoons()
    .filter((m) => m.id !== 'moon')
    .map(moonToMeta);
  return [...PLANET_CORE, ...moons];
})();

export const WALK_BODY_IDS: readonly WalkBodyId[] = PLANET_BODIES.map((b) => b.id);

const byId = new Map<string, PlanetBodyMeta>();
for (const b of PLANET_BODIES) byId.set(b.id, b);
// also allow focus of non-walkable moons (pin only → still dive to plate center)
for (const m of walkableMoons()) {
  if (!byId.has(m.id)) byId.set(m.id, moonToMeta(m));
}

export function planetBody(id: string): PlanetBodyMeta | undefined {
  return byId.get(id) ?? (isSolarMoonId(id) ? moonToMeta(solarMoon(id)!) : undefined);
}

export function isWalkBody(id: string): boolean {
  const b = planetBody(id);
  return !!b?.walkable;
}

/** Accept any registered moon or planet walk id for focus. */
export function isFocusBody(id: string): boolean {
  return byId.has(id) || isSolarMoonId(id);
}

/** Skellig Michael — Earth sun-dancer of Skellige. */
export const SKELLIG_SUN_DANCER = {
  id: 'skellig-sun-dancer',
  name: 'Skellig · sun dancer',
  lat: 51.7707,
  lon: -10.5386,
  note: 'WE ARE NOW THE SUN DANCER OF SKELLIGE',
} as const;

const FOCUS_KEY = 'footprint_orrery_focus_v1';
let focused: WalkBodyId | null = null;
const listeners = new Set<() => void>();

export function getFocusedBody(): WalkBodyId | null {
  return focused;
}

export function setFocusedBody(id: WalkBodyId | null): void {
  focused = id;
  try {
    if (id) localStorage.setItem(FOCUS_KEY, id);
    else localStorage.removeItem(FOCUS_KEY);
  } catch {
    /* ignore */
  }
  for (const fn of listeners) fn();
}

export function loadFocusedBody(): WalkBodyId | null {
  try {
    const v = localStorage.getItem(FOCUS_KEY);
    if (v && isFocusBody(v)) {
      focused = v;
      return v;
    }
  } catch {
    /* ignore */
  }
  return focused;
}

export function onFocusedBodyChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Hit-test — walkable pins in screen space (planets + moons). */
export function nearestWalkBody(
  _bodies: readonly OrreryBody[],
  screen: ReadonlyMap<string, { x: number; y: number; r: number }>,
  x: number,
  y: number,
  pad = 14,
): WalkBodyId | null {
  let best: WalkBodyId | null = null;
  let bestD = Infinity;
  for (const [id, p] of screen) {
    if (!isWalkBody(id) && !isSolarMoonId(id)) continue;
    // prefer walkable; still allow moon tap to focus
    const d = Math.hypot(x - p.x, y - p.y) - p.r;
    if (d < pad && d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

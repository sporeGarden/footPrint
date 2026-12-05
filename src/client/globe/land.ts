// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Globe land plates — eaten maps, Pangaea morph, equator mirror, tri-web load.
 */
import { getAndersonPerm } from '../anderson-perm.js';
import { globeWikiClassesAllowed, knnCellDeg } from '../wiki-null-perm.js';
import { MAX_ARCS } from './constants.js';

/** Fallback coarse continents if map-eat plate missing. */
export const LAND_FALLBACK: readonly (readonly (readonly [number, number])[])[] = [
  [
    [-168, 65], [-140, 70], [-90, 72], [-60, 60], [-55, 45], [-80, 25], [-105, 20],
    [-110, 30], [-125, 35], [-130, 50], [-168, 65],
  ],
  [[-80, 10], [-35, 0], [-35, -30], [-70, -55], [-75, -20], [-80, 10]],
  [
    [-10, 60], [40, 70], [40, 40], [50, 15], [40, -35], [20, -35], [-15, 15],
    [-10, 35], [-10, 60],
  ],
  [[40, 70], [140, 70], [180, 65], [145, 40], [100, 5], [70, 20], [40, 40], [40, 70]],
  [[115, -15], [150, -10], [155, -35], [115, -35], [115, -15]],
  // Antarctica — full coast (not a pole speck); paint fans from 90°S
  [
    [0, -71.5], [30, -69.5], [60, -67], [90, -66], [120, -66.5], [150, -68],
    [180, -77], [-150, -76], [-120, -73.5], [-90, -71], [-60, -63], [-55, -72],
    [-30, -76], [0, -71.5],
  ],
];

export type LandMeta = { continent: string; cx: number; cy: number };
export type GlobeLandPlate = {
  now_rings: [number, number][][];
  now_meta: LandMeta[];
  pangea_rings: [number, number][][];
  blocks: Record<string, { lon: number; lat: number }>;
  when_ma_pangea: number;
};

export type Arc = { a: [number, number]; b: [number, number]; color: string; weight: number };
export type GlobePin = { lon: number; lat: number; color: string; r: number; label: string };
export type PlateSeam = {
  pts: [number, number][];
  color: string;
  weight: number;
  name: string;
  kind: string;
};

/** Load lithosphere seams for globe outer face (plate tectonics). */
export async function loadGlobePlateSeams(): Promise<PlateSeam[]> {
  const urls = ['/data/reality/lithosphere.json', '/footprint/data/reality/lithosphere.json'];
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as {
        plates?: { name?: string; type?: string; coords?: [number, number][] }[];
        type_colors?: Record<string, string>;
      };
      const seams: PlateSeam[] = [];
      for (const pl of d.plates ?? []) {
        const coords = pl.coords;
        if (!coords || coords.length < 2) continue;
        const kind = pl.type ?? 'plate';
        const color =
          d.type_colors?.[kind] ??
          (kind === 'subduction'
            ? '#f85149'
            : kind === 'transform'
              ? '#d29922'
              : kind === 'divergence'
                ? '#3fb950'
                : '#58a6ff');
        seams.push({
          pts: coords.map((c) => [c[0], c[1]] as [number, number]),
          color,
          weight: kind === 'subduction' ? 2.4 : 1.6,
          name: pl.name ?? 'plate',
          kind,
        });
      }
      if (seams.length) return seams;
    } catch {
      /* next */
    }
  }
  return [];
}

/** Eat maps → rebuild land. WHEN Ma slides toward Pangaea (any when). */
export async function loadGlobeLand(): Promise<GlobeLandPlate | null> {
  const urls = ['/data/reality/globe-land.json', '/footprint/data/reality/globe-land.json'];
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as GlobeLandPlate;
      if (d?.now_rings?.length) return d;
    } catch {
      /* next */
    }
  }
  return null;
}

export type HydroRing = {
  name?: string;
  ring: [number, number][];
  cx?: number;
  cy?: number;
};
export type HydroReef = { line: [number, number][] };
export type HydroSea = { name: string; lon: number; lat: number; scalerank?: number };
export type GlobeHydrosphere = {
  lakes: HydroRing[];
  ice_sheets: HydroRing[];
  ice_shelves: HydroRing[];
  reefs: HydroReef[];
  seas: HydroSea[];
};

/** Lakes · reefs · ice sheets / shelves — Natural Earth hydrosphere plate. */
export async function loadGlobeHydrosphere(): Promise<GlobeHydrosphere | null> {
  const urls = [
    '/data/reality/hydrosphere-globe.json',
    '/footprint/data/reality/hydrosphere-globe.json',
  ];
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as GlobeHydrosphere;
      if (d?.lakes?.length || d?.ice_sheets?.length || d?.reefs?.length) return d;
    } catch {
      /* next */
    }
  }
  return null;
}

export type BiomeRing = {
  name?: string;
  kind?: string;
  ring: [number, number][];
  cx?: number;
  cy?: number;
};
export type GlobeBiomes = {
  deserts: BiomeRing[];
  tundras: BiomeRing[];
};

/** Deserts · tundras — Natural Earth regions + Arctic belts. */
export async function loadGlobeBiomes(): Promise<GlobeBiomes | null> {
  const urls = [
    '/data/reality/biomes-desert-tundra.json',
    '/footprint/data/reality/biomes-desert-tundra.json',
  ];
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as GlobeBiomes;
      if (d?.deserts?.length || d?.tundras?.length) return d;
    } catch {
      /* next */
    }
  }
  return null;
}

/** Plate-tectonic morph: translate toward Pangaea block + mild Euler twist. */
export function morphLandRing(
  ring: [number, number][],
  meta: LandMeta | undefined,
  whenMa: number,
  pangeaMa: number,
  blocks: Record<string, { lon: number; lat: number }>,
): [number, number][] {
  const a = Math.max(0, Math.min(1, whenMa / Math.max(1, pangeaMa)));
  if (a <= 0.001 || !meta) return ring;
  const block = blocks[meta.continent];
  if (!block) return ring;
  const tx = (block.lon - meta.cx) * a;
  const ty = (block.lat - meta.cy) * a;
  // Mild plate rotation around block centroid (degrees · a) — tectonics feel
  const twist =
    ({
      'North America': 18,
      'South America': -12,
      Europe: -8,
      Africa: 6,
      Asia: -15,
      Oceania: 22,
      Antarctica: -10,
    }[meta.continent] ?? 0) *
    a *
    (Math.PI / 180);
  const cosT = Math.cos(twist);
  const sinT = Math.sin(twist);
  return ring.map(([lon, lat]) => {
    const dx = lon - meta.cx;
    const dy = lat - meta.cy;
    const rx = dx * cosT - dy * sinT;
    const ry = dx * sinT + dy * cosT;
    return [meta.cx + rx + tx, meta.cy + ry + ty] as [number, number];
  });
}

/** Equator split — mirror lat across 0° (N → S). Pole stays a pole. */
export function mirrorRingAcrossEquator(
  ring: readonly (readonly [number, number])[],
): [number, number][] {
  return ring.map(([lon, lat]) => [lon, -lat] as [number, number]);
}

export function ringMeanLat(ring: readonly (readonly [number, number])[]): number {
  if (!ring.length) return 0;
  let s = 0;
  for (const [, lat] of ring) s += lat;
  return s / ring.length;
}

export function isAntarcticaMeta(meta: LandMeta | undefined): boolean {
  return (meta?.continent ?? '').toLowerCase() === 'antarctica';
}

/** Ice / snow continents on the outer globe (Antarctica · Greenland). */
export function isIceContinentMeta(meta: LandMeta | undefined): boolean {
  const c = (meta?.continent ?? '').toLowerCase();
  return c === 'antarctica' || c === 'greenland';
}

export function ringColor(ring: string): string {
  const m: Record<string, string> = {
    metro: '#1abc9c',
    near: '#2ecc71',
    campus: '#16a085',
    city: '#f1c40f',
    hydro: '#3498db',
    ocean: '#5dade2',
    divide: '#9b59b6',
    park: '#27ae60',
    relief: '#e67e22',
    far: '#e74c3c',
    ancient: '#f39c12',
    heritage: '#c0392b',
    mercator: '#f2c85a',
    fiber: '#2ecc71',
    bearing: '#e8b450',
    asia: '#c0392b',
    sumer: '#f39c12',
    crescent: '#e67e22',
    desert: '#d4a574',
    home: '#e74c3c',
  };
  return m[ring] ?? 'rgba(120,200,255,0.55)';
}

export async function loadTriWeb(): Promise<{ arcs: Arc[]; pins: GlobePin[] }> {
  const urls = [
    '/data/reality/eurasia-deeptime.geojson',
    '/footprint/data/reality/eurasia-deeptime.geojson',
    '/data/reality/mercator-cad.geojson',
    '/footprint/data/reality/mercator-cad.geojson',
    '/data/reality/osint-tri-beacons.geojson',
    '/footprint/data/reality/osint-tri-beacons.geojson',
    '/data/reality/local-cosmos-tri.geojson',
    '/footprint/data/reality/local-cosmos-tri.geojson',
    '/data/reality/hydrothermal-earth.geojson',
    '/footprint/data/reality/hydrothermal-earth.geojson',
    '/data/reality/antarctica-south-pole.geojson',
    '/footprint/data/reality/antarctica-south-pole.geojson',
    '/data/reality/national-parks-world.geojson',
    '/footprint/data/reality/national-parks-world.geojson',
    '/data/reality/wikipedia-null-core.geojson',
    '/footprint/data/reality/wikipedia-null-core.geojson',
  ];
  const arcs: Arc[] = [];
  const pins: GlobePin[] = [];
  const seen = new Set<string>();
  const seenPin = new Set<string>();

  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const d = (await r.json()) as GeoJSON.FeatureCollection;
      for (const f of d.features ?? []) {
        const g = f.geometry;
        if (!g) continue;
        const p = (f.properties ?? {}) as Record<string, unknown>;
        const mode = String(p['tri_mode'] ?? p['kind'] ?? '');

        if (
          g.type === 'Point' &&
          (mode.includes('eurasia') ||
            mode.includes('pin') ||
            p['ring'] ||
            p['family'] === 'hot-spring' ||
            p['family'] === 'vent' ||
            p['family'] === 'trench' ||
            p['family'] === 'mountain-island' ||
            p['family'] === 'research-station' ||
            mode === 'south-pole' ||
            mode === 'pole-station' ||
            mode === 'research-station' ||
            mode === 'volcanic-peak' ||
            // Globe pins: US NPS + wiki null-core (Anderson-QS permeable classes only)
            (mode === 'national-park' && String(p['park_tier'] ?? '') === 'us-nps') ||
            (mode === 'wikipedia-place' &&
              globeWikiClassesAllowed('globe', getAndersonPerm()).has(
                String(p['wiki_class'] ?? ''),
              )))
        ) {
          const c = g.coordinates as number[];
          if (typeof c[0] !== 'number' || typeof c[1] !== 'number') continue;
          // KNN cell thin by type — Anderson SOFT/HARD cell size
          if (mode === 'wikipedia-place') {
            const wc = String(p['wiki_class'] ?? '');
            if (wc !== 'null-center') {
              const cell = knnCellDeg('globe', getAndersonPerm());
              const keyCell = `${wc}:${Math.floor((c[0] + 180) / cell)}:${Math.floor((c[1]! + 90) / cell)}`;
              if (seenPin.has(keyCell)) continue;
              seenPin.add(keyCell);
            }
          }
          const key = `${c[0].toFixed(3)},${c[1].toFixed(3)}`;
          if (seenPin.has(key)) continue;
          seenPin.add(key);
          const ring = String(p['ring'] ?? p['ring_from'] ?? 'ancient');
          const kind = String(p['kind'] ?? '');
          const family = String(p['family'] ?? '');
          const color =
            kind === 'geyser' || kind === 'hot-spring'
              ? '#f2c85a'
              : kind === 'hydrothermal-vent'
                ? '#e74c3c'
                : kind === 'trench-deep'
                  ? '#9b59b6'
                  : kind === 'south-pole' || kind === 'pole-station'
                    ? '#f2c85a'
                    : kind === 'research-station' || family === 'research-station'
                      ? '#7fdbff'
                      : kind === 'national-park'
                        ? String(p['park_tier'] ?? '') === 'us-nps'
                          ? '#2ecc71'
                          : '#27ae60'
                        : kind === 'wikipedia-place'
                          ? String(p['wiki_class'] ?? '') === 'null-center'
                            ? '#ffffff'
                            : String(p['wiki_class'] ?? '') === 'country'
                              ? '#f2c85a'
                              : String(p['wiki_class'] ?? '') === 'capital'
                                ? '#e67e22'
                                : String(p['wiki_class'] ?? '') === 'state-capital'
                                  ? '#f5b041'
                                  : '#2ecc71'
                          : kind.startsWith('volcanic')
                            ? '#c0392b'
                            : ringColor(ring);
          pins.push({
            lon: c[0],
            lat: c[1],
            color,
            r:
              kind === 'wikipedia-place' && String(p['wiki_class'] ?? '') === 'null-center'
                ? 7
                : kind === 'south-pole' || kind === 'pole-station'
                  ? 5.5
                  : kind === 'research-station'
                    ? 3.8
                    : kind === 'trench-deep'
                      ? 5
                      : kind === 'geyser' || family === 'vent'
                        ? 4.2
                        : kind === 'wall' || kind === 'cuneiform'
                          ? 4.5
                          : kind === 'home'
                            ? 3.5
                            : kind === 'wikipedia-place' &&
                                ['capital', 'state-capital'].includes(String(p['wiki_class'] ?? ''))
                              ? 4.0
                              : 3.2,
            label: String(p['name'] ?? ''),
          });
          continue;
        }

        // Mariana trench axis → globe arcs (underwater Grand Canyon)
        if (g.type === 'LineString' && String(p['kind'] ?? '') === 'trench-axis') {
          const coords = g.coordinates as number[][];
          for (let i = 0; i < coords.length - 1 && arcs.length < MAX_ARCS; i++) {
            const a = coords[i]!;
            const b = coords[i + 1]!;
            if (typeof a[0] !== 'number' || typeof b[0] !== 'number') continue;
            arcs.push({
              a: [a[0], a[1]!],
              b: [b[0], b[1]!],
              color: '#8e44ad',
              weight: 2.6,
            });
          }
          continue;
        }

        // Wikipedia NULL CENTER spokes — only permeable national capitals (Anderson)
        if (
          g.type === 'LineString' &&
          (String(p['kind'] ?? '') === 'wikipedia-null-trace' ||
            String(p['wiki_class'] ?? '') === 'null-trace')
        ) {
          const perm = getAndersonPerm();
          if (perm === 'null') continue;
          const from = String(p['from_class'] ?? 'capital');
          // Globe: national capital spokes only (state traces stay under-layer)
          if (from !== 'capital') continue;
          const coords = g.coordinates as number[][];
          if (coords.length >= 2 && arcs.length < MAX_ARCS) {
            const a = coords[0]!;
            const b = coords[coords.length - 1]!;
            if (typeof a[0] === 'number' && typeof b[0] === 'number') {
              const cell = knnCellDeg('globe', perm);
              const key = `null:${Math.floor((a[0] + 180) / cell)}:${Math.floor((a[1]! + 90) / cell)}`;
              if (!seen.has(key)) {
                seen.add(key);
                arcs.push({
                  a: [a[0], a[1]!],
                  b: [b[0]!, b[1]!],
                  color: 'rgba(230,126,34,0.4)',
                  weight: perm === 'hard' ? 1.5 : 1.1,
                });
              }
            }
          }
          continue;
        }

        if (arcs.length >= MAX_ARCS) continue;
        if (g.type !== 'LineString' && g.type !== 'MultiLineString') continue;
        const prefer =
          mode.includes('cross') ||
          mode.includes('mercator') ||
          mode.includes('bearing') ||
          mode.includes('fiber') ||
          mode.includes('conn') ||
          mode.includes('eurasia') ||
          mode.includes('sun-dance') ||
          mode.includes('wrap') ||
          String(p['ring_from'] ?? '') === 'far' ||
          String(p['ring_from'] ?? '') === 'ancient' ||
          String(p['ring_from'] ?? '') === 'ocean' ||
          String(p['ring_from'] ?? '') === 'asia' ||
          String(p['ring_from'] ?? '') === 'sumer' ||
          String(p['ring_from'] ?? '') === 'crescent' ||
          String(p['ring_from'] ?? '') === 'desert' ||
          String(p['ring_from'] ?? '') === 'home';
        if (!prefer && mode === 'knn' && Math.random() > 0.04) continue;
        const parts: number[][][] =
          g.type === 'LineString' ? [g.coordinates as number[][]] : (g.coordinates as number[][][]);
        for (const part of parts) {
          if (part.length < 2) continue;
          const a = part[0]!;
          const b = part[part.length - 1]!;
          const key = `${a[0]!.toFixed(3)},${a[1]!.toFixed(3)}→${b[0]!.toFixed(3)},${b[1]!.toFixed(3)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const ring = String(
            p['ring_from'] ??
              p['ring'] ??
              (mode.includes('mercator') || mode.includes('wrap') ? 'mercator' : 'hydro'),
          );
          const weight =
            mode.includes('sun-dance') || mode.includes('fertile') ? 2.4 : prefer ? 1.8 : 1.0;
          arcs.push({
            a: [a[0]!, a[1]!],
            b: [b[0]!, b[1]!],
            color: mode.includes('sun-dance') ? '#f5c542' : ringColor(ring),
            weight,
          });
          if (arcs.length >= MAX_ARCS) break;
        }
      }
    } catch {
      /* next plate */
    }
  }
  return { arcs, pins };
}

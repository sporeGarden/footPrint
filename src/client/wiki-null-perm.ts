// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wikipedia NULL CORE · selective permeability + KNN by type/color.
 *
 * Hierarchy (under-layers):
 *   city  ⊂  state  ⊂  nation  ⊂  NULL CENTER
 *
 * Doesn't show ALL at once — Anderson-QS windows + zoom band decide what passes.
 * KNN thins same-type/same-color neighbors so the globe stays readable.
 */
import type { AndersonPerm } from './anderson-perm.js';
import { ANDERSON_K } from './anderson-perm.js';
import type { ZoomBand } from './globe/zoom-bands.js';

export type WikiTier = 'core' | 'nation' | 'state' | 'city' | 'detail';

const TIER_RANK: Record<WikiTier, number> = {
  core: 0,
  nation: 1,
  state: 2,
  city: 3,
  detail: 4,
};

export function wikiClassTier(wikiClass: string, fromClass?: string): WikiTier {
  const wc = wikiClass === 'null-trace' && fromClass ? fromClass : wikiClass;
  switch (wc) {
    case 'null-center':
      return 'core';
    case 'continent':
    case 'country':
    case 'capital':
      return 'nation';
    case 'state-capital':
      return 'state';
    case 'city':
      return 'city';
    case 'null-trace':
      return 'nation'; // default national spoke if unknown
    default:
      return 'detail';
  }
}

/** Which tiers the membrane lets through for this band + perm. */
export function permeableTiers(band: ZoomBand, perm: AndersonPerm): ReadonlySet<WikiTier> {
  if (perm === 'null') return new Set<WikiTier>(['core']);

  const out = new Set<WikiTier>(['core', 'nation']);
  // Globe / world / orrery — nation skin only (HARD may whisper a few states)
  if (band === 'globe' || band === 'orrery' || band === 'galaxy' || band === 'world') {
    if (perm === 'hard') out.add('state');
    return out;
  }
  // STATE band — nation + state capitals
  if (band === 'state') {
    out.add('state');
    return out;
  }
  // CITY band — add cities
  if (band === 'city') {
    out.add('state');
    out.add('city');
    return out;
  }
  // LOCAL — detail (heritage/mountain) may pass under HARD
  out.add('state');
  out.add('city');
  if (perm === 'hard') out.add('detail');
  return out;
}

/** Grid cell degrees — larger = more thinning (fewer dots). */
export function knnCellDeg(band: ZoomBand, perm: AndersonPerm): number {
  const k = ANDERSON_K[perm];
  const base =
    band === 'globe' || band === 'orrery' || band === 'galaxy'
      ? 10
      : band === 'world'
        ? 8
        : band === 'state'
          ? 3.5
          : band === 'city'
            ? 1.2
            : 0.45;
  // SOFT thins more than HARD; NULL irrelevant
  return base * (1.35 - 0.35 * k);
}

export function knnMaxPerCell(perm: AndersonPerm): number {
  if (perm === 'null') return 1;
  if (perm === 'soft') return 1;
  return 2;
}

function cellKey(lon: number, lat: number, cellDeg: number, wikiClass: string): string {
  const cx = Math.floor((lon + 180) / cellDeg);
  const cy = Math.floor((lat + 90) / cellDeg);
  return `${wikiClass}:${cx}:${cy}`;
}

function pointCoords(f: GeoJSON.Feature): [number, number] | null {
  const g = f.geometry;
  if (!g) return null;
  if (g.type === 'Point' && typeof g.coordinates[0] === 'number') {
    return [g.coordinates[0], g.coordinates[1] as number];
  }
  if (g.type === 'LineString' && g.coordinates.length >= 1) {
    const a = g.coordinates[0]!;
    if (typeof a[0] === 'number') return [a[0], a[1] as number];
  }
  return null;
}

function featureTier(f: GeoJSON.Feature): WikiTier {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  return wikiClassTier(String(p['wiki_class'] ?? ''), String(p['from_class'] ?? ''));
}

/**
 * Selective permeability filter:
 * 1) tier must pass Anderson window × zoom band
 * 2) KNN grid by type (wiki_class) — keep ≤maxPerCell per cell (closest to cell center)
 */
export function filterWikiNullPermeable(
  features: readonly GeoJSON.Feature[],
  band: ZoomBand,
  perm: AndersonPerm,
): GeoJSON.Feature[] {
  const tiers = permeableTiers(band, perm);
  const cellDeg = knnCellDeg(band, perm);
  const maxPer = knnMaxPerCell(perm);

  // First pass: tier gate
  const gated = features.filter((f) => {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const wc = String(p['wiki_class'] ?? '');
    // traces follow from_class tier; only keep if that tier is open
    if (wc === 'null-trace' || p['kind'] === 'wikipedia-null-trace') {
      const from = String(p['from_class'] ?? 'capital');
      const t = wikiClassTier(from);
      if (!tiers.has(t)) return false;
      // at globe/world, only national capital spokes (never flood with state traces)
      if (
        (band === 'globe' || band === 'orrery' || band === 'galaxy' || band === 'world') &&
        from === 'state-capital' &&
        perm !== 'hard'
      ) {
        return false;
      }
      if (band === 'globe' || band === 'orrery' || band === 'galaxy' || band === 'world') {
        // SOFT: national traces only; HARD: still skip state traces on globe (too busy)
        return from === 'capital' || from === 'country';
      }
      return true;
    }
    return tiers.has(featureTier(f));
  });

  if (perm === 'null') {
    return gated.filter((f) => featureTier(f) === 'core');
  }

  // KNN / grid thin by type+color class
  type Cand = { f: GeoJSON.Feature; lon: number; lat: number; d2: number };
  const buckets = new Map<string, Cand[]>();

  for (const f of gated) {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const wc = String(p['wiki_class'] ?? 'x');
    // never thin the null-center
    if (wc === 'null-center') continue;
    const pt = pointCoords(f);
    if (!pt) continue;
    const [lon, lat] = pt;
    const key = cellKey(lon, lat, cellDeg, wc);
    const cx = (Math.floor((lon + 180) / cellDeg) + 0.5) * cellDeg - 180;
    const cy = (Math.floor((lat + 90) / cellDeg) + 0.5) * cellDeg - 90;
    const d2 = (lon - cx) ** 2 + (lat - cy) ** 2;
    const list = buckets.get(key) ?? [];
    list.push({ f, lon, lat, d2 });
    buckets.set(key, list);
  }

  const keep = new Set<GeoJSON.Feature>();
  // always keep core
  for (const f of gated) {
    if (featureTier(f) === 'core') keep.add(f);
  }

  for (const list of buckets.values()) {
    list.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < Math.min(maxPer, list.length); i++) {
      keep.add(list[i]!.f);
    }
  }

  // Features without points (shouldn't happen) — drop
  // Traces: only if we kept... we already bucketed them. Good.

  // Preserve order roughly: core → nation → state → city → detail → traces
  const rank = (f: GeoJSON.Feature): number => {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    if (p['wiki_class'] === 'null-trace') return 50 + TIER_RANK[featureTier(f)];
    return TIER_RANK[featureTier(f)];
  };

  return gated.filter((f) => keep.has(f)).sort((a, b) => rank(a) - rank(b));
}

/** Globe pin allow-list under current membrane. */
export function globeWikiClassesAllowed(
  band: ZoomBand,
  perm: AndersonPerm,
): ReadonlySet<string> {
  const tiers = permeableTiers(band, perm);
  const out = new Set<string>();
  if (tiers.has('core')) out.add('null-center');
  if (tiers.has('nation')) {
    out.add('continent');
    out.add('country');
    out.add('capital');
  }
  if (tiers.has('state')) out.add('state-capital');
  if (tiers.has('city')) out.add('city');
  return out;
}

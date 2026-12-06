// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * View packs — Local · World-GIS · Globe — member swap + curated source enables.
 */
import type { Member } from './globe/constants.js';
import { ZOOM_LOCAL_HOME } from './globe/zoom-bands.js';
import { catalogIdsForPack, GLOBE_PLATE_IDS, type ViewPackId } from './layer-catalog.js';

export type { ViewPackId } from './layer-catalog.js';
import {
  disableSource,
  enableSource,
  getAllSources,
  listEnabledSourceIds,
} from './datasources.js';
import { findKnownLocation } from '../core/manifest.js';
import { DEFAULT_OSINT_SOURCE_IDS, PRIVATE_SOURCE_IDS } from './osint-defaults.js';

const PACK_KEY = 'footprint_view_pack_v1';

export type ViewPackDef = {
  readonly id: ViewPackId;
  readonly label: string;
  readonly member: Member;
  readonly enable: readonly string[];
};

const LOCAL_EXTRA = [
  'street-ground',
  'meteorology',
  'mesh-ears',
  'mi-cad',
  'lansing-city-parks',
  'mi-state-parks',
  'lansing-privacy-triad',
  'water-flow',
  'osm-buildings',
  'osm-water',
] as const;

const GLOBE_EXTRA = [
  GLOBE_PLATE_IDS.land,
  GLOBE_PLATE_IDS.hydro,
  GLOBE_PLATE_IDS.biomes,
  GLOBE_PLATE_IDS.plates,
  'lithosphere-plates',
  'wikipedia-null-core',
  'wikipedia-deep-well',
  'national-parks-world',
  'hydrothermal-earth',
  'yellowstone-taq',
  'antarctica-south-pole',
  'hydrosphere-globe',
  'biomes-desert-tundra',
  'osint-tri',
] as const;

function uniq(ids: readonly string[]): string[] {
  return [...new Set(ids)];
}

export const VIEW_PACKS: readonly ViewPackDef[] = [
  {
    id: 'local',
    label: 'Local',
    member: 'mercator',
    enable: uniq([...LOCAL_EXTRA, 'mi-cad', ...catalogIdsForPack('local')]),
  },
  {
    id: 'world',
    label: 'World',
    member: 'globe', // unified central sphere (not mercator)
    enable: uniq([
      ...DEFAULT_OSINT_SOURCE_IDS,
      'hydrosphere-globe',
      'biomes-desert-tundra',
      ...GLOBE_EXTRA,
      ...catalogIdsForPack('world'),
      ...catalogIdsForPack('globe'),
    ]),
  },
  {
    id: 'globe',
    label: 'Globe',
    member: 'globe',
    enable: uniq([
      ...GLOBE_EXTRA,
      ...DEFAULT_OSINT_SOURCE_IDS,
      ...catalogIdsForPack('globe'),
    ]),
  },
];

let memberApplier: ((m: Member) => void) | null = null;

export function registerMemberApplier(fn: (m: Member) => void): void {
  memberApplier = fn;
}

/** Switch trackball member (mercator / globe / solar) without a full view-pack. */
export function applyMemberMode(m: Member): void {
  memberApplier?.(m);
}

export function getViewPack(id: ViewPackId): ViewPackDef | undefined {
  return VIEW_PACKS.find((p) => p.id === id);
}

export function loadSavedViewPack(): ViewPackId | null {
  try {
    const v = localStorage.getItem(PACK_KEY);
    if (v === 'local' || v === 'world' || v === 'globe') return v;
  } catch {
    /* ignore */
  }
  return null;
}

export function saveViewPack(id: ViewPackId): void {
  try {
    localStorage.setItem(PACK_KEY, id);
  } catch {
    /* ignore */
  }
}

export function highlightViewPackButtons(active: ViewPackId | null): void {
  for (const pack of VIEW_PACKS) {
    const btn = document.getElementById(`btn-view-${pack.id}`);
    if (btn) btn.classList.toggle('active', pack.id === active);
  }
  // Member chrome (orrery / galaxy) — not view-packs, but share the active rail
  const orrery = document.getElementById('btn-view-orrery');
  const galaxy = document.getElementById('btn-view-galaxy');
  if (orrery) orrery.classList.toggle('active', document.body.classList.contains('fp-member-solar'));
  if (galaxy) galaxy.classList.toggle('active', document.body.classList.contains('fp-member-galaxy'));
}

/** Sync Orrery/Galaxy rail buttons when member flips. */
export function syncMemberChromeButtons(): void {
  highlightViewPackButtons(loadSavedViewPack());
  const globe = document.getElementById('btn-view-globe');
  const world = document.getElementById('btn-view-world');
  if (document.body.classList.contains('fp-member-globe')) {
    globe?.classList.add('active');
    world?.classList.toggle('active', loadSavedViewPack() === 'world');
  }
}

/**
 * Apply pack: switch member, turn Private off (except Local keeps already-on private),
 * enable curated public sources that exist in the registry.
 */
export async function applyViewPack(id: ViewPackId): Promise<number> {
  const pack = getViewPack(id);
  if (!pack) return 0;

  memberApplier?.(pack.member);

  // Local pack → mid-band zoom (BETWEEN city zoom-in & map projection) + MSU home
  if (id === 'local' && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('footprint:home-found', { detail: { name: 'MSU Campus', id: 'msu-campus' } }),
    );
    const msu = findKnownLocation('msu-campus');
    if (msu) {
      window.dispatchEvent(
        new CustomEvent('footprint:fly-home', {
          detail: {
            center: msu.center,
            // LOCAL band — not city CAD (17) and not world projection
            zoom: ZOOM_LOCAL_HOME,
            name: msu.name,
            band: 'local',
          },
        }),
      );
    }
  }

  const available = getAllSources();
  if (id !== 'local') {
    for (const pid of PRIVATE_SOURCE_IDS) {
      if (available[pid]?.enabled) disableSource(pid);
    }
  }

  let n = 0;
  for (const sid of pack.enable) {
    if (PRIVATE_SOURCE_IDS.includes(sid)) continue;
    if (!available[sid]) continue;
    if (!available[sid]!.enabled) {
      await enableSource(sid);
      n += 1;
    } else {
      n += 1;
    }
  }

  saveViewPack(id);
  highlightViewPackButtons(id);
  return listEnabledSourceIds().filter((sid) => pack.enable.includes(sid)).length;
}

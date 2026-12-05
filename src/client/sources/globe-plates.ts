// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Globe-only synthetic plates — sidebar toggles gate canvas paint (no Leaflet geometry).
 */
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { GLOBE_PLATE_IDS } from '../layer-catalog.js';
import { registerSource } from '../datasources.js';

const EMPTY = async (): Promise<readonly GeoJSON.Feature[]> => [];

export function registerGlobePlateSources(): void {
  registerSource({
    id: dataSourceId(GLOBE_PLATE_IDS.land),
    name: 'Globe · land',
    category: 'Earth',
    color: hexColorUnchecked('#48a248'),
    surfaces: ['globe'],
    defaultEnabled: true,
    minZoom: 0,
    fetch: EMPTY,
  });
  registerSource({
    id: dataSourceId(GLOBE_PLATE_IDS.hydro),
    name: 'Globe · hydrosphere',
    category: 'Water',
    color: hexColorUnchecked('#2980b9'),
    surfaces: ['globe'],
    defaultEnabled: true,
    minZoom: 0,
    fetch: EMPTY,
  });
  registerSource({
    id: dataSourceId(GLOBE_PLATE_IDS.biomes),
    name: 'Globe · biomes',
    category: 'Biomes',
    color: hexColorUnchecked('#d2aa5f'),
    surfaces: ['globe'],
    defaultEnabled: true,
    minZoom: 0,
    fetch: EMPTY,
  });
  registerSource({
    id: dataSourceId(GLOBE_PLATE_IDS.plates),
    name: 'Globe · plate seams',
    category: 'Earth',
    color: hexColorUnchecked('#58a6ff'),
    surfaces: ['globe'],
    defaultEnabled: true,
    minZoom: 0,
    fetch: EMPTY,
  });
}

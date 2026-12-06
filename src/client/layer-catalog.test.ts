// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  CATALOG_FOLDER_ORDER,
  catalogFolderFor,
  catalogIdsForPack,
  GLOBE_PLATE_IDS,
} from './layer-catalog.js';

describe('layer-catalog', () => {
  it('maps known ids to canonical folders', () => {
    expect(catalogFolderFor('water-flow')).toBe('Water');
    expect(catalogFolderFor('lithosphere-plates')).toBe('Earth');
    expect(catalogFolderFor('biomes-desert-tundra')).toBe('Biomes');
    expect(catalogFolderFor('lan-illuminate')).toBe('Private');
    expect(catalogFolderFor(GLOBE_PLATE_IDS.land)).toBe('Earth');
  });

  it('lists pack ids including globe plates', () => {
    const globe = catalogIdsForPack('globe');
    expect(globe).toContain(GLOBE_PLATE_IDS.hydro);
    expect(globe).toContain('wikipedia-null-core');
    expect(globe).toContain('wikipedia-deep-well');
    const local = catalogIdsForPack('local');
    expect(local).toContain('street-ground');
  });

  it('starts folder order with Earth', () => {
    expect(CATALOG_FOLDER_ORDER[0]).toBe('Earth');
    expect(CATALOG_FOLDER_ORDER).toContain('Biomes');
  });
});

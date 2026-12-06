// SPDX-License-Identifier: AGPL-3.0-or-later
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./datasources.js', () => ({
  disableSource: vi.fn(),
  enableSource: vi.fn(),
  getAllSources: vi.fn(() => ({})),
  listEnabledSourceIds: vi.fn(() => []),
}));

import { GLOBE_PLATE_IDS } from './layer-catalog.js';
import { getViewPack, VIEW_PACKS } from './view-packs.js';

describe('view-packs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines hyperlocal local world globe packs with members', () => {
    expect(VIEW_PACKS.map((p) => p.id)).toEqual(['hyperlocal', 'local', 'world', 'globe']);
    expect(getViewPack('hyperlocal')?.member).toBe('mercator');
    expect(getViewPack('local')?.member).toBe('mercator');
    expect(getViewPack('world')?.member).toBe('globe'); // unified central sphere
    expect(getViewPack('globe')?.member).toBe('globe');
  });

  it('globe pack enables plate toggles', () => {
    const enable = getViewPack('globe')?.enable ?? [];
    expect(enable).toContain(GLOBE_PLATE_IDS.land);
    expect(enable).toContain(GLOBE_PLATE_IDS.biomes);
    expect(enable).toContain('antarctica-south-pole');
  });

  it('world pack includes hydrosphere and biomes twins', () => {
    const enable = getViewPack('world')?.enable ?? [];
    expect(enable).toContain('hydrosphere-globe');
    expect(enable).toContain('biomes-desert-tundra');
    expect(enable).toContain('osint-tri');
  });
});

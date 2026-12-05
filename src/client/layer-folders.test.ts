// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { folderForSource, sortFolders } from './layer-folders.js';

describe('layer-folders', () => {
  it('maps private ids to Private', () => {
    expect(folderForSource('lan-wire-radio', 'Local')).toBe('Private');
    expect(folderForSource('brain-triad-lan', 'Local')).toBe('Private');
    expect(folderForSource('house-inner-tri', 'Local')).toBe('Private');
  });

  it('prefers catalog folders over category heuristics', () => {
    expect(folderForSource('osint-tri', 'Global')).toBe('OSINT');
    expect(folderForSource('water-flow', 'Global')).toBe('Water');
    expect(folderForSource('globe-land', 'Earth')).toBe('Earth');
    expect(folderForSource('biomes-desert-tundra', 'Biomes')).toBe('Biomes');
  });

  it('sorts folders in catalog order', () => {
    expect(sortFolders(['Private', 'OSINT', 'Earth', 'Admin'])[0]).toBe('Earth');
    expect(sortFolders(['Private', 'OSINT', 'Earth', 'Admin'])).toContain('OSINT');
  });
});

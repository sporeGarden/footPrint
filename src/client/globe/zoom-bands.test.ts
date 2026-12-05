// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { leftDockTitle, rightDockTitle, zoomBand } from './zoom-bands.js';

describe('zoom bands', () => {
  it('maps Leaflet zoom to city/state/world', () => {
    expect(zoomBand(14, 'mercator')).toBe('city');
    expect(zoomBand(9, 'mercator')).toBe('state');
    expect(zoomBand(4, 'mercator')).toBe('world');
  });

  it('member overrides to globe / orrery', () => {
    expect(zoomBand(14, 'globe')).toBe('globe');
    expect(zoomBand(14, 'solar')).toBe('orrery');
  });

  it('labels split LEFT sphere vs RIGHT flat', () => {
    expect(leftDockTitle('orrery')).toMatch(/sphere/i);
    expect(rightDockTitle('orrery')).toMatch(/FLAT/i);
    expect(rightDockTitle('city')).toMatch(/CITY/i);
  });
});

// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  bandHint,
  leftDockTitle,
  rightDockTitle,
  zoomBand,
  ZOOM_CITY,
  ZOOM_LOCAL,
  ZOOM_STATE,
} from './zoom-bands.js';

describe('zoom bands', () => {
  it('order is LOCAL → CITY → STATE → world (not city-local)', () => {
    expect(zoomBand(16, 'mercator')).toBe('local');
    expect(zoomBand(ZOOM_LOCAL, 'mercator')).toBe('local');
    expect(zoomBand(ZOOM_CITY, 'mercator')).toBe('city');
    expect(zoomBand(11, 'mercator')).toBe('city');
    expect(zoomBand(ZOOM_STATE, 'mercator')).toBe('state');
    expect(zoomBand(4, 'mercator')).toBe('world');
  });

  it('member overrides to globe / orrery / galaxy', () => {
    expect(zoomBand(14, 'globe')).toBe('globe');
    expect(zoomBand(14, 'solar')).toBe('orrery');
    expect(zoomBand(14, 'galaxy')).toBe('galaxy');
  });

  it('labels · LOCAL first in continuum hints', () => {
    expect(leftDockTitle('orrery')).toMatch(/sphere/i);
    expect(rightDockTitle('orrery')).toMatch(/FLAT/i);
    expect(leftDockTitle('galaxy')).toMatch(/GALAXY/i);
    expect(rightDockTitle('galaxy')).toMatch(/GALAXY/i);
    expect(bandHint('galaxy')).toMatch(/Andromeda/i);
    expect(rightDockTitle('local')).toMatch(/LOCAL/i);
    expect(rightDockTitle('city')).toMatch(/CITY/i);
    expect(bandHint('local')).toMatch(/LOCAL/i);
    expect(bandHint('city')).toMatch(/CITY/i);
  });
});

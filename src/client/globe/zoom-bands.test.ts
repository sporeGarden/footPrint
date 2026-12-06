// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  bandHint,
  leftDockTitle,
  rightDockTitle,
  zoomBand,
  ZOOM_CITY,
  ZOOM_HYPER_LOCAL,
  ZOOM_LOCAL,
  ZOOM_STATE,
} from './zoom-bands.js';

describe('zoom bands', () => {
  it('order is HYPER → LOCAL → CITY → STATE → world', () => {
    expect(zoomBand(ZOOM_HYPER_LOCAL, 'mercator')).toBe('hyperlocal');
    expect(zoomBand(19, 'mercator')).toBe('hyperlocal');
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

  it('labels · HYPER / LOCAL first in continuum hints', () => {
    expect(leftDockTitle('orrery')).toMatch(/sphere/i);
    expect(rightDockTitle('orrery')).toMatch(/FLAT/i);
    expect(leftDockTitle('galaxy')).toMatch(/GALAXY/i);
    expect(rightDockTitle('galaxy')).toMatch(/GALAXY/i);
    expect(bandHint('galaxy')).toMatch(/Andromeda/i);
    expect(rightDockTitle('hyperlocal')).toMatch(/HYPER/i);
    expect(rightDockTitle('local')).toMatch(/LOCAL/i);
    expect(rightDockTitle('city')).toMatch(/CITY/i);
    expect(bandHint('hyperlocal')).toMatch(/HYPER|parcel|property/i);
    expect(bandHint('local')).toMatch(/LOCAL/i);
    expect(bandHint('city')).toMatch(/CITY/i);
  });
});

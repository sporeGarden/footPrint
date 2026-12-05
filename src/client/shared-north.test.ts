// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { MAG_CANT, ONE_NORTH, northLawLine } from './shared-north.js';

describe('shared-north · ONE NORTH law', () => {
  it('geographic N = screen UP = Polaris far-sky ray', () => {
    expect(ONE_NORTH.bearingDeg).toBe(0);
    expect(ONE_NORTH.screen).toBe('UP');
    expect(ONE_NORTH.geo).toBe(true);
    expect(ONE_NORTH.label).toBe('NORTH');
  });

  it('mag is a cant annotation — never a second north', () => {
    expect(MAG_CANT.id).toBe('mag-cant');
    expect(MAG_CANT.label).toBe('mag');
    expect(MAG_CANT.note).toMatch(/not NORTH/i);
  });

  it('law line names ONE NORTH', () => {
    expect(northLawLine()).toMatch(/ONE NORTH/);
  });
});

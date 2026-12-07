// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { mythTag, PLANET_MYTHOLOGY, planetMyth, withMythNote } from './planet-mythology.js';
import { planetBody } from './planet-bodies.js';

describe('planet mythology · classical pantheon', () => {
  it('maps Mars → Ares and Sun → Helios/Apollo', () => {
    expect(planetMyth('mars')?.greek).toBe('Ares');
    expect(planetMyth('sun')?.greek).toBe('Helios');
    expect(planetMyth('sun')?.greekAlt).toBe('Apollo');
    expect(mythTag('mars')).toBe('Ares');
    expect(mythTag('sun')).toMatch(/Helios\/Apollo/);
  });

  it('covers classical seven + Gaia + outer sea/underworld', () => {
    const ids = PLANET_MYTHOLOGY.map((m) => m.id);
    for (const id of [
      'sun',
      'moon',
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
      'pluto',
    ]) {
      expect(ids).toContain(id);
    }
    expect(planetMyth('earth')?.greek).toBe('Gaia');
    expect(planetMyth('venus')?.greek).toBe('Aphrodite');
    expect(planetMyth('jupiter')?.greek).toBe('Zeus');
  });

  it('walk-body notes carry myth tags', () => {
    expect(planetBody('mars')?.note).toMatch(/Ares/);
    expect(planetBody('sun')?.note).toMatch(/Apollo/);
    expect(planetBody('mercury')?.note).toMatch(/Hermes/);
    expect(planetBody('neptune')?.note).toMatch(/Poseidon/);
    expect(withMythNote('mars', 'Olympus')).toBe('Ares · Olympus');
  });
});

// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  lunaLitAngleFromPhase,
  lunaMirrorState,
  LUNA_MIRROR_SEATS,
} from './luna-mirror.js';

describe('luna celestial mirror', () => {
  it('counter-imposes MW limb opposite Luna lit', () => {
    const s = lunaMirrorState(new Date('2026-12-06T17:00:00Z'));
    expect(s.mwCrescentAngle).toBeCloseTo(s.lunaLitAngle + Math.PI, 8);
  });

  it('aligns universe limb with Luna lit (Sun chain)', () => {
    const s = lunaMirrorState(new Date('2026-12-06T17:00:00Z'));
    expect(s.universeAlignAngle).toBeCloseTo(s.lunaLitAngle, 8);
  });

  it('maps phase fraction to lit angle', () => {
    expect(lunaLitAngleFromPhase(0.5)).toBeCloseTo(0, 8);
    expect(lunaLitAngleFromPhase(0)).toBeCloseTo(-Math.PI / 2, 8);
    expect(lunaLitAngleFromPhase(1)).toBeCloseTo(Math.PI / 2, 8);
  });

  it('catalogues four crescent seats', () => {
    expect(LUNA_MIRROR_SEATS.map((s) => s.id)).toEqual([
      'luna',
      'mw',
      'universe',
      'earth-sea',
    ]);
  });

  it('states the law', () => {
    expect(lunaMirrorState().law).toMatch(/☾ mirror/);
    expect(lunaMirrorState().law).toMatch(/remote time/);
  });
});

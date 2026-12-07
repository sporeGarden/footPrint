// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { LUNA_MEAN_AU, lunaOrbitPx } from './paint-solar.js';
import { mapAuRadius } from './orrery.js';

describe('Luna cislunar seat', () => {
  it('mean AU is Earth-closest (~0.00257), not planet-scale', () => {
    expect(LUNA_MEAN_AU).toBeCloseTo(0.00257, 5);
    expect(LUNA_MEAN_AU).toBeLessThan(0.01);
  });

  it('orbit px hugs Earth pin (cislunar · not a planet ring)', () => {
    const earthR = 8;
    const close = lunaOrbitPx(earthR);
    expect(close).toBe(earthR * 2.55);
    // clearly closer than Earth→Mars screen gap on a typical stage
    const marsGap = (mapAuRadius(1.524, 40) - mapAuRadius(1, 40)) * 400 * 0.94;
    expect(close).toBeLessThan(marsGap);
  });
});



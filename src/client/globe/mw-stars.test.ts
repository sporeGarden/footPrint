// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  MW_EDGE_LY,
  OORT_INNER_LY,
  OORT_OUTER_LY,
  OORT_STAGE_FRAC,
  PLANETARY_EDGE_LY,
  mapLyRadius,
} from './galaxy.js';
import { generateMwPopulation, namedMwStars, mwStarCount, ensureMwStars } from './mw-stars.js';

describe('Milky Way every-star population', () => {
  it('orrery-out reads Oort then Milky Way then deep space', () => {
    expect(mapLyRadius(PLANETARY_EDGE_LY)).toBeLessThan(mapLyRadius(OORT_INNER_LY));
    expect(mapLyRadius(OORT_INNER_LY)).toBeLessThan(mapLyRadius(OORT_OUTER_LY));
    expect(mapLyRadius(OORT_OUTER_LY)).toBeCloseTo(OORT_STAGE_FRAC, 2);
    expect(mapLyRadius(4.24)).toBeGreaterThan(mapLyRadius(OORT_OUTER_LY)); // Proxima past Oort
    expect(mapLyRadius(MW_EDGE_LY)).toBeCloseTo(0.52, 2);
    expect(mapLyRadius(2_540_000)).toBeGreaterThan(mapLyRadius(MW_EDGE_LY));
    expect(mapLyRadius(46_500_000_000)).toBeCloseTo(1, 1);
  });

  it('named catalog includes Sirius and Proxima', () => {
    const names = namedMwStars().map((s) => s.name);
    expect(names).toContain('Sirius');
    expect(names.some((n) => n.includes('Proxima'))).toBe(true);
  });

  it('structural population fills the disk (deterministic)', () => {
    const a = generateMwPopulation(5_000, 1);
    const b = generateMwPopulation(5_000, 1);
    expect(a.length).toBe(5_000);
    expect(a[0]?.dist_ly).toBe(b[0]?.dist_ly);
    expect(a.every((s) => s.dist_ly > 0 && s.dist_ly <= MW_EDGE_LY * 1.35)).toBe(true);
  });

  it('ensureMwStars caches a full sky', () => {
    const { named, proc } = ensureMwStars();
    expect(named.length).toBeGreaterThan(20);
    expect(proc.length).toBeGreaterThan(100_000);
    expect(mwStarCount()).toBe(named.length + proc.length);
  });
});

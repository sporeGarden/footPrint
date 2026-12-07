// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, it, expect } from 'vitest';
import { mulberry32, makeRngBag } from './seed.js';

describe('globe-core seed peel', () => {
  it('mulberry32 is deterministic', () => {
    const a = mulberry32(0xdeadbeef);
    const b = mulberry32(0xdeadbeef);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('different seeds diverge', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a()).not.toBe(b());
  });

  it('makeRngBag helpers stay in range', () => {
    const bag = makeRngBag(42);
    for (let i = 0; i < 50; i++) {
      const x = bag.rngRange(10, 20);
      expect(x).toBeGreaterThanOrEqual(10);
      expect(x).toBeLessThan(20);
      const n = bag.rngInt(0, 5);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(5);
    }
    expect(bag.rngPick(['a', 'b', 'c'])).toMatch(/^[abc]$/);
  });
});

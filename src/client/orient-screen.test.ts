// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { HOME_NORTH_BEARING_DEG, LOAD_NORTH_BEARING_DEG } from './orient-screen.js';

describe('orient-screen', () => {
  it('load puts north at upper-right (45° CW)', () => {
    expect(LOAD_NORTH_BEARING_DEG).toBe(45);
  });

  it('home lock returns north-up', () => {
    expect(HOME_NORTH_BEARING_DEG).toBe(0);
  });
});

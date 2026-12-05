// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  HOME_NORTH_BEARING_DEG,
  LOAD_NORTH_BEARING_DEG,
  SHARED_NORTH_BEARING_DEG,
} from './orient-screen.js';

describe('orient-screen · ONE NORTH', () => {
  it('ONE NORTH is screen UP (0°) — no 45° cant · no competing norths', () => {
    expect(SHARED_NORTH_BEARING_DEG).toBe(0);
    expect(LOAD_NORTH_BEARING_DEG).toBe(0);
    expect(HOME_NORTH_BEARING_DEG).toBe(0);
  });
});

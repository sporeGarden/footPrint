// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  isWalkBody,
  nearestWalkBody,
  PLANET_BODIES,
  planetBody,
  SKELLIG_SUN_DANCER,
  WALK_BODY_IDS,
} from './planet-bodies.js';
import { orreryAt } from './orrery.js';

describe('planet-bodies · Skellig sun-dancer + moons', () => {
  it('includes Luna and Ganymede Kenshi among walk bodies', () => {
    expect(WALK_BODY_IDS).toContain('moon');
    expect(WALK_BODY_IDS).toContain('ganymede');
    expect(WALK_BODY_IDS).toContain('mars');
    expect(planetBody('moon')?.name).toMatch(/Luna/i);
    expect(planetBody('ganymede')?.alias).toBe('Kenshi.Reborn');
    expect(PLANET_BODIES.every((b) => b.walkable)).toBe(true);
  });

  it('Skellig anchors the dance on Earth', () => {
    expect(SKELLIG_SUN_DANCER.lat).toBeGreaterThan(51);
    expect(SKELLIG_SUN_DANCER.lon).toBeLessThan(-10);
    expect(SKELLIG_SUN_DANCER.note).toMatch(/SUN DANCER/i);
  });

  it('hit-tests walkable pins from orrery screen map', () => {
    const bodies = orreryAt(new Date(Date.UTC(2026, 11, 5)));
    const screen = new Map([
      ['moon', { x: 100, y: 100, r: 8 }],
      ['ganymede', { x: 200, y: 150, r: 10 }],
      ['mars', { x: 300, y: 300, r: 12 }],
    ]);
    expect(nearestWalkBody(bodies, screen, 105, 102)).toBe('moon');
    expect(nearestWalkBody(bodies, screen, 205, 148)).toBe('ganymede');
    expect(nearestWalkBody(bodies, screen, 10, 10)).toBeNull();
    expect(isWalkBody('pluto')).toBe(false);
    expect(isWalkBody('moon')).toBe(true);
    expect(isWalkBody('ganymede')).toBe(true);
  });
});

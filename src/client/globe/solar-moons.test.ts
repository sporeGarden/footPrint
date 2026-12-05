// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  GANYMEDE_KENSHI,
  moonCountByParent,
  moonsOf,
  SOLAR_MOONS,
  solarMoon,
  walkableMoons,
} from './solar-moons.js';

describe('solar moons · LUNA → Kenshi.Reborn → ALL', () => {
  it('starts with Luna and catalogs a full named brood', () => {
    expect(SOLAR_MOONS[0].id).toBe('moon');
    expect(SOLAR_MOONS[0].name).toBe('Luna');
    expect(SOLAR_MOONS.length).toBeGreaterThanOrEqual(140);
  });

  it('Ganymede is Kenshi.Reborn', () => {
    const g = solarMoon('ganymede');
    expect(g?.alias).toBe('Kenshi.Reborn');
    expect(g?.parent).toBe('jupiter');
    expect(g?.walkable).toBe(true);
    expect(GANYMEDE_KENSHI.alias).toBe('Kenshi.Reborn');
  });

  it('Jupiter brood includes Galileans', () => {
    const ids = moonsOf('jupiter').map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(['io', 'europa', 'ganymede', 'callisto']));
    expect(ids.length).toBeGreaterThanOrEqual(40);
  });

  it('counts by parent cover the system', () => {
    const c = moonCountByParent();
    expect(c.earth).toBe(1);
    expect(c.mars).toBe(2);
    expect(c.jupiter).toBeGreaterThan(40);
    expect(c.saturn).toBeGreaterThan(40);
    expect(c.uranus).toBeGreaterThan(20);
    expect(c.neptune).toBeGreaterThan(10);
    expect(c.pluto).toBe(5);
  });

  it('walkable set includes Luna Galileans Titan Triton Charon', () => {
    const ids = walkableMoons().map((m) => m.id);
    for (const id of [
      'moon',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'titan',
      'triton',
      'charon',
      'phobos',
      'deimos',
    ]) {
      expect(ids).toContain(id);
    }
  });
});

// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { mapAuRadius, orreryAt, ORRERY_PLANET_ORDER } from './orrery.js';

describe('orrery (Schlyter / HUD gaiaSky)', () => {
  it('returns sun · moon · 9 planets', () => {
    const bodies = orreryAt(new Date(Date.UTC(2026, 11, 5, 14, 0, 0)));
    const ids = bodies.map((b) => b.id);
    expect(ids).toContain('sun');
    expect(ids).toContain('moon');
    for (const p of ORRERY_PLANET_ORDER) expect(ids).toContain(p);
  });

  it('Earth sits near 1 AU from the Sun', () => {
    const earth = orreryAt(new Date(Date.UTC(2026, 5, 21, 12, 0, 0))).find((b) => b.id === 'earth');
    expect(earth).toBeTruthy();
    expect(earth!.au).toBeGreaterThan(0.97);
    expect(earth!.au).toBeLessThan(1.03);
  });

  it('outer planets ordered by mean distance', () => {
    const bodies = orreryAt(new Date(Date.UTC(2026, 0, 1)));
    const au = (id: string) => bodies.find((b) => b.id === id)!.au;
    expect(au('mercury')).toBeLessThan(au('venus'));
    expect(au('venus')).toBeLessThan(au('earth'));
    expect(au('mars')).toBeLessThan(au('jupiter'));
    expect(au('jupiter')).toBeLessThan(au('saturn'));
    expect(au('saturn')).toBeLessThan(au('uranus'));
    expect(au('uranus')).toBeLessThan(au('neptune'));
    expect(au('neptune')).toBeLessThan(au('pluto'));
  });

  it('log AU map keeps Mercury inside Pluto', () => {
    expect(mapAuRadius(0.387)).toBeLessThan(mapAuRadius(1));
    expect(mapAuRadius(1)).toBeLessThan(mapAuRadius(39.5));
    expect(mapAuRadius(40)).toBeCloseTo(1, 5);
  });
});

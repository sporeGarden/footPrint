// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { almanacHudLine, almanacNow, solarAlmanac } from './celestial-calendars.js';

describe('celestial calendars almanac', () => {
  it('builds lunar · solar · celestial for a fixed instant', () => {
    const a = almanacNow(new Date('2026-12-06T17:30:00Z'));
    expect(a.lunar.emoji).toBeTruthy();
    expect(a.lunar.synodicFrac).toBeGreaterThanOrEqual(0);
    expect(a.lunar.synodicFrac).toBeLessThan(1);
    expect(a.solar.season).toMatch(/spring|summer|autumn|winter/);
    expect(a.celestial.zodiacSeason).toBeTruthy();
    expect(a.law).toMatch(/ALMANAC/);
  });

  it('solar tropical day is in year range', () => {
    const s = solarAlmanac(new Date('2026-06-21T12:00:00Z'));
    expect(s.tropicalYearDay).toBeGreaterThan(80);
    expect(s.tropicalYearDay).toBeLessThan(120);
    expect(s.season).toBe('summer');
  });

  it('HUD line names moon and season', () => {
    const line = almanacHudLine(new Date('2026-12-06T17:30:00Z'));
    expect(line).toMatch(/ALMANAC/);
    expect(line).toMatch(/☉/);
    expect(line).toMatch(/✶/);
  });
});

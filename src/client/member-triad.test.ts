// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  memberFromTriadFace,
  triadCenterFromMember,
  triadLawLine,
  triadRoles,
} from './member-triad.js';

describe('member triad MAP·GLOBE·ORRERY', () => {
  it('mercator → map center, globe+orrery guides', () => {
    const r = triadRoles('mercator');
    expect(r.center).toBe('map');
    expect(r.guides).toEqual(['globe', 'orrery']);
  });

  it('globe → globe center, map+orrery guides', () => {
    const r = triadRoles('globe');
    expect(r.center).toBe('globe');
    expect(r.guides).toEqual(['map', 'orrery']);
  });

  it('solar/galaxy → orrery center, map+globe guides', () => {
    expect(triadRoles('solar').center).toBe('orrery');
    expect(triadRoles('solar').guides).toEqual(['map', 'globe']);
    expect(triadRoles('galaxy').center).toBe('orrery');
    expect(triadRoles('galaxy').guides).toEqual(['map', 'globe']);
  });

  it('always exactly one center and two distinct guides', () => {
    for (const m of ['mercator', 'globe', 'solar', 'galaxy'] as const) {
      const r = triadRoles(m);
      expect(new Set([r.center, ...r.guides]).size).toBe(3);
      expect(r.guides).not.toContain(r.center);
    }
  });

  it('promote guide face maps back to member', () => {
    expect(memberFromTriadFace('map')).toBe('mercator');
    expect(memberFromTriadFace('globe')).toBe('globe');
    expect(memberFromTriadFace('orrery')).toBe('solar');
  });

  it('law line names the center', () => {
    expect(triadLawLine(triadRoles('globe'))).toMatch(/center GLOBE/);
    expect(triadCenterFromMember('mercator')).toBe('map');
  });
});

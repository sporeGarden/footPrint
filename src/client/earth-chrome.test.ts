// SPDX-License-Identifier: AGPL-3.0-or-later
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { DEFAULT_OSINT_SOURCE_IDS, PRIVATE_SOURCE_IDS, isBrowserOnline } from './earth-chrome.js';

describe('earth-chrome defaults', () => {
  it('keeps private house layers out of the default OSINT pack', () => {
    for (const id of PRIVATE_SOURCE_IDS) {
      expect(DEFAULT_OSINT_SOURCE_IDS).not.toContain(id);
    }
  });

  it('includes core public triangulation + world plates', () => {
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('osint-tri');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('world-cad');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('yakko-nations-poi');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('unesco-heritage');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('lansing-privacy-triad');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('solar-celestial-triad');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('antarctica-south-pole');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('real-coasts-targets');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('national-parks-world');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('wikipedia-null-core');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('wikipedia-deep-well');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('hydrothermal-earth');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('deep-time-earth');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('human-ages');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('live-rivers');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('one-water-cycle');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('satisfactory-cad');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('luna-celestial-mirror');
    expect(DEFAULT_OSINT_SOURCE_IDS).toContain('celestial-calendars');
  });

  it('reports browser online flag', () => {
    expect(typeof isBrowserOnline()).toBe('boolean');
  });
});

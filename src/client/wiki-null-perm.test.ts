// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  filterWikiNullPermeable,
  globeWikiClassesAllowed,
  permeableTiers,
  wikiClassTier,
} from './wiki-null-perm.js';

function feat(wikiClass: string, lon: number, lat: number, extra: Record<string, unknown> = {}): GeoJSON.Feature {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: { wiki_class: wikiClass, name: wikiClass, ...extra },
  };
}

describe('wiki-null-perm · Anderson selective permeability', () => {
  it('hierarchy: city ⊂ state ⊂ nation ⊂ core', () => {
    expect(wikiClassTier('null-center')).toBe('core');
    expect(wikiClassTier('capital')).toBe('nation');
    expect(wikiClassTier('country')).toBe('nation');
    expect(wikiClassTier('state-capital')).toBe('state');
    expect(wikiClassTier('city')).toBe('city');
  });

  it('NULL perm only lets the core through', () => {
    const t = permeableTiers('globe', 'null');
    expect([...t]).toEqual(['core']);
  });

  it('globe SOFT = nation skin — no state/city', () => {
    const t = permeableTiers('globe', 'soft');
    expect(t.has('nation')).toBe(true);
    expect(t.has('state')).toBe(false);
    expect(t.has('city')).toBe(false);
    const allowed = globeWikiClassesAllowed('globe', 'soft');
    expect(allowed.has('capital')).toBe(true);
    expect(allowed.has('state-capital')).toBe(false);
  });

  it('state band opens state capitals under the nation', () => {
    const t = permeableTiers('state', 'soft');
    expect(t.has('state')).toBe(true);
    expect(t.has('city')).toBe(false);
  });

  it('city band opens cities under state', () => {
    const t = permeableTiers('city', 'soft');
    expect(t.has('city')).toBe(true);
    expect(t.has('state')).toBe(true);
  });

  it('KNN thins same-type neighbors on the globe', () => {
    const feats = [
      feat('null-center', 0, 0),
      feat('capital', 10, 10),
      feat('capital', 10.2, 10.1), // same cell at ~10° — thinned
      feat('state-capital', 11, 11), // gated out on globe soft
      feat('city', 12, 12),
    ];
    const out = filterWikiNullPermeable(feats, 'globe', 'soft');
    const classes = out.map((f) => String(f.properties?.['wiki_class']));
    expect(classes).toContain('null-center');
    expect(classes).toContain('capital');
    expect(classes).not.toContain('state-capital');
    expect(classes).not.toContain('city');
    expect(classes.filter((c) => c === 'capital').length).toBe(1);
  });
});

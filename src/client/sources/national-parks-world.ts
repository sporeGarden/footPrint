// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * National parks of all countries — US NPS first · UNESCO Natural/Mixed · world parks.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/national-parks-world.geojson',
  '/footprint/data/reality/national-parks-world.geojson',
];

function colorFor(tier: string): string {
  if (tier === 'us-nps') return '#2ecc71';
  if (tier === 'unesco-natural') return '#27ae60';
  if (tier === 'unesco-mixed') return '#16a085';
  if (tier === 'world-park') return '#1abc9c';
  return '#3d9b6e';
}

export function registerNationalParksWorldSource(): void {
  registerSource({
    id: dataSourceId('national-parks-world'),
    name: 'National Parks · US→UNESCO·World',
    category: 'Parks',
    color: hexColorUnchecked('#2ecc71'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(String(p['park_tier'] ?? ''));
      return { color: c, weight: 1.5, opacity: 0.9, fillColor: c, fillOpacity: 0.65 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const tier = String(p['park_tier'] ?? '');
      const c = colorFor(tier);
      const r = tier === 'us-nps' ? 7 : tier.startsWith('unesco') ? 6 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: '#fff',
        fillColor: c,
        fillOpacity: 0.9,
        weight: 1.2,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'National Park'))}</b>`;
      if (p['park_tier']) html += `<br>${escHtml(String(p['park_tier']))}`;
      if (p['country']) html += `<br>${escHtml(String(p['country']))}`;
      if (p['unesco_id']) html += `<br>WHC #${escHtml(String(p['unesco_id']))}`;
      if (p['area_ha'] != null) html += `<br>${escHtml(String(p['area_ha']))} ha`;
      if (p['source']) html += `<br><i>${escHtml(String(p['source']))}</i>`;
      return html;
    },
  });
}

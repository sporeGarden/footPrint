// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Leaflet twin of globe biomes — deserts · tundras.
 */
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/biomes-desert-tundra.geojson',
  '/footprint/data/reality/biomes-desert-tundra.geojson',
];

export function registerBiomesDesertTundraSource(): void {
  registerSource({
    id: dataSourceId('biomes-desert-tundra'),
    name: 'Deserts · tundras',
    category: 'Biomes',
    color: hexColorUnchecked('#d2aa5f'),
    surfaces: ['leaflet'],
    minZoom: 2,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      if (kind === 'tundra') {
        return {
          color: '#82968c',
          weight: 1,
          opacity: 0.75,
          fillColor: '#a0af9b',
          fillOpacity: 0.45,
        };
      }
      return {
        color: '#be8c46',
        weight: 1,
        opacity: 0.8,
        fillColor: '#d2aa5f',
        fillOpacity: 0.5,
      };
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'Biome'))}</b>`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      html += `<br><i>deserts · tundras</i>`;
      return html;
    },
  });
}

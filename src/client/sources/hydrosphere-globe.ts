// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Leaflet twin of globe hydrosphere — lakes · reefs · ice sheets / shelves · seas.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/hydrosphere-globe.geojson',
  '/footprint/data/reality/hydrosphere-globe.geojson',
];

const KIND_COLOR: Readonly<Record<string, string>> = {
  lake: '#2980b9',
  reef: '#ff8296',
  'ice-sheet': '#e8f4ff',
  'ice-shelf': '#c8e0f5',
  'sea-label': '#7fdbff',
};

function colorFor(props: Record<string, unknown>): string {
  return KIND_COLOR[String(props['kind'] ?? '')] ?? '#3498db';
}

export function registerHydrosphereGlobeSource(): void {
  registerSource({
    id: dataSourceId('hydrosphere-globe'),
    name: 'Hydrosphere (lakes·reefs·ice)',
    category: 'Water',
    color: hexColorUnchecked('#2980b9'),
    surfaces: ['leaflet'],
    minZoom: 2,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      if (kind === 'reef') {
        return { color: c, weight: 2.5, opacity: 0.9, fillOpacity: 0 };
      }
      if (kind === 'ice-sheet' || kind === 'ice-shelf') {
        return { color: '#a0c4e0', weight: 1, opacity: 0.8, fillColor: c, fillOpacity: 0.55 };
      }
      return { color: c, weight: 1, opacity: 0.85, fillColor: c, fillOpacity: 0.45 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      return L.circleMarker(latlng, {
        radius: 5,
        color: c,
        fillColor: c,
        fillOpacity: 0.8,
        weight: 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? p['kind'] ?? 'Hydrosphere'))}</b>`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      html += `<br><i>hydrosphere · lakes · reefs · ice</i>`;
      return html;
    },
  });
}

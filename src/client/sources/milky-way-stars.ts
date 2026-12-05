// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Named Milky Way stars — Leaflet companion to GALAXY every-star stage.
 * Full structural population lives in canvas (mw-stars.ts), not GeoJSON.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { lyLabel } from '../globe/galaxy.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/milky-way-stars.geojson',
  '/footprint/data/reality/milky-way-stars.geojson',
];

export function registerMilkyWayStarsSource(): void {
  registerSource({
    id: dataSourceId('milky-way-stars'),
    name: 'Milky Way · named stars',
    category: 'Global',
    color: hexColorUnchecked('#ffe8c8'),
    minZoom: 0,
    surfaces: ['leaflet', 'globe'],
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: () => ({ color: '#ffe8c8', weight: 1, opacity: 0.85, fillOpacity: 0.8 }),
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const mag = Number(p['mag'] ?? 5);
      const r = Math.max(3, 8 - mag);
      return L.circleMarker(latlng, {
        radius: r,
        color: '#fff',
        fillColor: '#ffe8c8',
        fillOpacity: 0.9,
        weight: 1.2,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'star'))}</b>`;
      html += `<br><i>Milky Way · GALAXY every-star</i>`;
      if (p['dist_ly'] != null) html += `<br>${escHtml(lyLabel(Number(p['dist_ly'])))}`;
      if (p['mag'] != null) html += `<br>mag ${escHtml(String(p['mag']))}`;
      return html;
    },
  });
}

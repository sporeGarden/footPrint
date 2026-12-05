// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * REAL coast geometry — Greenland · Iceland · Australia · Philippines · Hawaiʻi
 * Natural Earth 50m admin_0 polygons (public domain).
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/real-coasts-targets.geojson',
  '/footprint/data/reality/real-coasts-targets.geojson',
];

const FILL: Readonly<Record<string, string>> = {
  greenland: '#dce8f5',
  iceland: '#a8d4c0',
  australia: '#c4a35a',
  philippines: '#3d9b6e',
  hawaii: '#2ecc71',
};

export function registerRealCoastsTargetsSource(): void {
  registerSource({
    id: dataSourceId('real-coasts-targets'),
    name: 'REAL coasts (GL·IS·AU·PH·HI)',
    category: 'Global',
    color: hexColorUnchecked('#58a6ff'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const target = String(p['target'] ?? '');
      const c = FILL[target] ?? '#88aacc';
      return {
        color: c,
        weight: p['primary'] ? 2 : 1.2,
        opacity: 0.95,
        fillColor: c,
        fillOpacity: target === 'greenland' ? 0.75 : 0.55,
      };
    },
    pointToLayer: (_feat, latlng) =>
      L.circleMarker(latlng, { radius: 4, color: '#58a6ff', fillColor: '#58a6ff', fillOpacity: 0.8 }),
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'coast'))}</b>`;
      html += `<br>${escHtml(String(p['target'] ?? ''))}`;
      if (p['source']) html += `<br><i>${escHtml(String(p['source']))}</i>`;
      html += `<br><i>REAL geometry · Natural Earth 50m</i>`;
      return html;
    },
  });
}

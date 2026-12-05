// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Intergalactic targets — Andromeda + furthest Wikipedia/OSINT points.
 * Leaflet plate companion to GALAXY orrery view.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { GALAXY_CLASS_COLOR, lyLabel, type IgalClass } from '../globe/galaxy.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/intergalactic-targets.geojson',
  '/footprint/data/reality/intergalactic-targets.geojson',
];

function colorFor(cls: string): string {
  return GALAXY_CLASS_COLOR[cls as IgalClass] ?? '#7fdbff';
}

export function registerIntergalacticSource(): void {
  registerSource({
    id: dataSourceId('intergalactic-targets'),
    name: 'Intergalactic · Andromeda+furthest',
    category: 'Global',
    color: hexColorUnchecked('#e8f0ff'),
    minZoom: 0,
    surfaces: ['leaflet', 'globe'],
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: () => ({ color: '#e8f0ff', weight: 1, opacity: 0.8, fillOpacity: 0.7 }),
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const cls = String(p['igal_class'] ?? '');
      const c = colorFor(cls);
      const r = cls === 'andromeda' ? 10 : cls === 'furthest' || cls === 'horizon' ? 7 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: '#fff',
        fillColor: c,
        fillOpacity: 0.9,
        weight: 1.4,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'target'))}</b>`;
      html += `<br><i>GALAXY · ${escHtml(String(p['igal_class'] ?? ''))}</i>`;
      if (p['dist_ly'] != null) html += `<br>${escHtml(lyLabel(Number(p['dist_ly'])))}`;
      if (p['redshift'] != null) html += `<br>z=${escHtml(String(p['redshift']))}`;
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      if (p['wikipedia']) {
        html += `<br><a href="${escHtml(String(p['wikipedia']))}" target="_blank" rel="noopener">Wikipedia</a>`;
      }
      return html;
    },
  });
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wikipedia NULL CORE — names · cultural heritage · enwiki links · t=0.
 * OSINT pour-IN via Wikidata; naming ground truth for the globe.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/wikipedia-null-core.geojson',
  '/footprint/data/reality/wikipedia-null-core.geojson',
];

function colorFor(wikiClass: string): string {
  switch (wikiClass) {
    case 'country':
      return '#f2c85a';
    case 'capital':
      return '#e67e22';
    case 'city':
      return '#58a6ff';
    case 'heritage':
    case 'unesco-bridge':
      return '#c39bd3';
    case 'mountain':
      return '#a04000';
    case 'continent':
      return '#2ecc71';
    default:
      return '#c0c8d4';
  }
}

export function registerWikipediaNullCoreSource(): void {
  registerSource({
    id: dataSourceId('wikipedia-null-core'),
    name: 'Wikipedia NULL CORE (names·heritage)',
    category: 'Global',
    color: hexColorUnchecked('#c39bd3'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(String(p['wiki_class'] ?? ''));
      return { color: c, weight: 1.5, opacity: 0.9, fillColor: c, fillOpacity: 0.7 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const wc = String(p['wiki_class'] ?? '');
      const c = colorFor(wc);
      const r =
        wc === 'continent' ? 9 : wc === 'country' ? 7 : wc === 'capital' || wc === 'heritage' ? 6 : 5;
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
      let html = `<b>${escHtml(String(p['name'] ?? 'wiki'))}</b>`;
      html += `<br><i>NULL CORE · t=0 · ${escHtml(String(p['wiki_class'] ?? ''))}</i>`;
      if (p['qid']) html += `<br>${escHtml(String(p['qid']))}`;
      if (p['country']) html += `<br>${escHtml(String(p['country']))}`;
      if (p['population'] != null) html += `<br>pop ${escHtml(String(p['population']))}`;
      if (p['elev_m'] != null) html += `<br>${escHtml(String(p['elev_m']))} m`;
      if (p['unesco_id']) html += `<br>UNESCO #${escHtml(String(p['unesco_id']))}`;
      if (p['wikipedia']) {
        html += `<br><a href="${escHtml(String(p['wikipedia']))}" target="_blank" rel="noopener">Wikipedia</a>`;
      }
      return html;
    },
  });
}

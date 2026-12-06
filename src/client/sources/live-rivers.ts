// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * LIVE RIVERS — modern flowing OSINT.
 * Wiki = WELL · basemap = SURFACE · cams/sat/telescope/sensors = RIVERS.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/live-rivers.geojson',
  '/footprint/data/reality/live-rivers.geojson',
];

const FAMILY_COLOR: Readonly<Record<string, string>> = {
  continuum: '#ffffff',
  'locale-eyes': '#1abc9c',
  'sky-rivers': '#3498db',
  'blood-rivers': '#e74c3c',
};

export function registerLiveRiversSource(): void {
  registerSource({
    id: dataSourceId('live-rivers'),
    name: 'LIVE RIVERS · cams · sat · sensors',
    category: 'OSINT',
    color: hexColorUnchecked('#1abc9c'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const c = FAMILY_COLOR[family] ?? '#1abc9c';
      if (String(p['kind'] ?? '') === 'live-river-path') {
        return { color: c, weight: 2.4, opacity: 0.85, dashArray: '10 6' };
      }
      return { color: c, weight: 1.5, opacity: 0.7 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const kind = String(p['kind'] ?? '');
      const featured = Boolean(p['featured']);
      const alive = p['feed_alive'];
      const c = FAMILY_COLOR[family] ?? '#1abc9c';
      const r =
        kind === 'live-river-continuum'
          ? 10
          : featured
            ? 8
            : p['stream_anchor']
              ? 7
              : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: alive === false ? '#7f8c8d' : featured ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: alive === false ? 0.45 : 0.9,
        weight: featured || kind === 'live-river-continuum' ? 2.5 : 1.4,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'river'))}</b>`;
      if (p['featured']) html += `<br><b>FEATURED</b>`;
      if (p['stream_anchor']) html += `<br><b>STREAM ANCHOR</b>`;
      if (p['family']) html += `<br>family <b>${escHtml(String(p['family']))}</b>`;
      if (p['river_kind']) html += `<br>kind ${escHtml(String(p['river_kind']))}`;
      if (p['locale']) html += `<br>locale ${escHtml(String(p['locale']))}`;
      if (p['park']) html += `<br>park ${escHtml(String(p['park']))}`;
      if (p['platform']) html += `<br>platform ${escHtml(String(p['platform']))}`;
      if (p['provider']) html += `<br>${escHtml(String(p['provider']))}`;
      if (p['feed_alive'] === true) html += `<br>feed <b>ALIVE</b>`;
      if (p['feed_alive'] === false) html += `<br>feed <b>DOWN</b>`;
      if (p['feed_last_modified']) {
        html += `<br><small>${escHtml(String(p['feed_last_modified']))}</small>`;
      }
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      if (p['feed_url']) {
        html += `<br><a href="${escHtml(String(p['feed_url']))}" target="_blank" rel="noopener">feed</a>`;
      }
      if (p['page_url']) {
        html += ` · <a href="${escHtml(String(p['page_url']))}" target="_blank" rel="noopener">page</a>`;
      }
      return html;
    },
  });
}

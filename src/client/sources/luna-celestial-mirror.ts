// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ☾ LUNA CELESTIAL MIRROR — Ptolemy · sea lunar-distance · remote time.
 * Crescents: orrery bite · MW counter-impose · universe align · Fertile echo.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/luna-celestial-mirror.geojson',
  '/footprint/data/reality/luna-celestial-mirror.geojson',
];

const KIND_COLOR: Readonly<Record<string, string>> = {
  'luna-mirror-math': '#c0c8d4',
  'luna-remote-time': '#f2c85a',
  'luna-sea-nav': '#3498db',
  'luna-mirror-observer': '#7fdbff',
  'luna-earth-crescent': '#e67e22',
  'luna-remote-time-path': '#7fdbff',
  'luna-mirror-law': '#ffffff',
};

export function registerLunaCelestialMirrorSource(): void {
  registerSource({
    id: dataSourceId('luna-celestial-mirror'),
    name: '☾ LUNA MIRROR · sea remote time',
    category: 'OSINT',
    color: hexColorUnchecked('#c0c8d4'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = String(p['color'] ?? KIND_COLOR[kind] ?? '#c0c8d4');
      if (kind === 'luna-remote-time-path') {
        return { color: c, weight: 2.4, opacity: 0.85, dashArray: '8 6' };
      }
      return { color: c, weight: 1.5, opacity: 0.75 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = String(p['color'] ?? KIND_COLOR[kind] ?? '#c0c8d4');
      const law = kind === 'luna-mirror-law';
      return L.circleMarker(latlng, {
        radius: law ? 10 : kind.includes('time') ? 7 : 5,
        color: law ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: law ? 2.5 : 1.4,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? '☾'))}</b>`;
      if (p['seat']) html += `<br>seat <b>${escHtml(String(p['seat']))}</b>`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      const crescents = p['crescents'];
      if (Array.isArray(crescents)) {
        html += `<br><small>crescents:</small>`;
        for (const c of crescents) html += `<br>· ${escHtml(String(c))}`;
      }
      html += `<br><i>☉→⊕→☾ · MW counter · sea lunar-distance = remote time</i>`;
      return html;
    },
  });
}

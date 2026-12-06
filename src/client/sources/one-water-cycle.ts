// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ONE WATER — sea ↔ cloud ↔ rain ↔ geyser ↔ vent · ionosphere · SETI.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/one-water-cycle.geojson',
  '/footprint/data/reality/one-water-cycle.geojson',
];

const FAMILY_COLOR: Readonly<Record<string, string>> = {
  continuum: '#ffffff',
  'sea-door': '#e74c3c',
  vapor: '#5dade2',
  cloud: '#85929e',
  'land-door': '#f2c85a',
  ionosphere: '#9b59b6',
  seti: '#2ecc71',
  'cycle-path': '#3498db',
};

export function registerOneWaterCycleSource(): void {
  registerSource({
    id: dataSourceId('one-water-cycle'),
    name: 'ONE WATER · sea→cloud→geyser · SETI',
    category: 'OSINT',
    color: hexColorUnchecked('#3498db'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const c = FAMILY_COLOR[family] ?? '#3498db';
      if (String(p['kind'] ?? '') === 'one-water-path') {
        return {
          color: c,
          weight: Boolean(p['featured']) ? 3 : 2,
          opacity: 0.85,
          dashArray: '8 5',
        };
      }
      return { color: c, weight: 1.5, opacity: 0.7 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const kind = String(p['kind'] ?? '');
      const featured = Boolean(p['featured']);
      const c = FAMILY_COLOR[family] ?? '#3498db';
      const r =
        kind === 'one-water-continuum'
          ? 10
          : featured
            ? 8
            : kind === 'seti-ear' || kind === 'ionosphere-gate'
              ? 7
              : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: featured ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: featured || kind === 'one-water-continuum' ? 2.5 : 1.3,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'one water'))}</b>`;
      if (p['featured']) html += `<br><b>FEATURED</b>`;
      if (p['family']) html += `<br>family <b>${escHtml(String(p['family']))}</b>`;
      if (p['kind']) html += `<br>kind ${escHtml(String(p['kind']))}`;
      if (p['kp_index'] != null) html += `<br>Kp <b>${escHtml(String(p['kp_index']))}</b>`;
      const meteo = p['meteo'];
      if (meteo && typeof meteo === 'object') {
        const m = meteo as Record<string, unknown>;
        if (m['cloud_cover'] != null) html += `<br>cloud ${escHtml(String(m['cloud_cover']))}%`;
        if (m['precipitation'] != null) html += `<br>precip ${escHtml(String(m['precipitation']))} mm`;
        if (m['temperature_2m'] != null) html += `<br>air ${escHtml(String(m['temperature_2m']))}°C`;
      }
      const marine = p['marine'];
      if (marine && typeof marine === 'object') {
        const m = marine as Record<string, unknown>;
        if (m['sea_surface_temperature'] != null) {
          html += `<br>SST ${escHtml(String(m['sea_surface_temperature']))}°C`;
        }
        if (m['wave_height'] != null) html += `<br>waves ${escHtml(String(m['wave_height']))} m`;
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

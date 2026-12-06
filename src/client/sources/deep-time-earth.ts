// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Deep-time Earth — impacts (Chicxulub Gulf) · comets · asteroids ·
 * extinctions · ice ages · dinosaurs · Pangaea · plate tectonics.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/deep-time-earth.geojson',
  '/footprint/data/reality/deep-time-earth.geojson',
];

const FAMILY_COLOR: Readonly<Record<string, string>> = {
  impacts: '#e74c3c',
  comets: '#7ee787',
  asteroids: '#f39c12',
  extinctions: '#8e44ad',
  'ice-ages': '#5dade2',
  dinosaurs: '#27ae60',
  pangaea: '#d35400',
  tectonics: '#3498db',
};

export function registerDeepTimeEarthSource(): void {
  registerSource({
    id: dataSourceId('deep-time-earth'),
    name: 'Deep time · Chicxulub · Pangaea · plates',
    category: 'Earth',
    color: hexColorUnchecked('#e74c3c'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const kind = String(p['kind'] ?? '');
      const featured = Boolean(p['featured']);
      const c = FAMILY_COLOR[family] ?? '#e74c3c';
      if (kind.includes('poly') || kind === 'tectonic-plate' || kind === 'supercontinent-poly' || kind === 'ice-sheet-poly') {
        return {
          color: featured ? '#c0392b' : c,
          weight: featured ? 2.5 : 1.4,
          opacity: 0.85,
          fillColor: c,
          fillOpacity: featured ? 0.25 : 0.12,
        };
      }
      if (kind.includes('ray') || kind.includes('path') || kind.includes('spine') || kind === 'plate-boundary' || kind.includes('spoke')) {
        const bt = String(p['boundary_type'] ?? '');
        const lc =
          bt === 'divergent' ? '#2ecc71' : bt === 'convergent' ? '#e74c3c' : bt === 'transform' ? '#f1c40f' : c;
        return {
          color: featured ? '#c0392b' : lc,
          weight: featured ? 2.2 : kind === 'plate-boundary' ? 2.0 : 1.4,
          opacity: 0.75,
          dashArray: kind.includes('ray') || kind.includes('breakup') ? '6 4' : undefined,
        };
      }
      return { color: c, weight: 1, opacity: 0.5 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const kind = String(p['kind'] ?? '');
      const featured = Boolean(p['featured']);
      const c = FAMILY_COLOR[family] ?? (kind === 'deep-time-continuum' ? '#ffffff' : '#e74c3c');
      const r = featured ? 10 : kind === 'deep-time-epoch' || kind === 'supercontinent' ? 8 : kind === 'extinction-event' ? 7 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: featured ? '#c0392b' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: featured ? 3 : 1.5,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'deep time'))}</b>`;
      if (p['label']) html += `<br><b>${escHtml(String(p['label']))}</b>`;
      if (p['featured']) html += `<br><b>FEATURED · Gulf of Mexico</b>`;
      if (p['family']) html += `<br>family <b>${escHtml(String(p['family']))}</b>`;
      if (p['age_ma'] != null) html += `<br>age ${escHtml(String(p['age_ma']))} Ma`;
      if (p['age_ma_start'] != null) {
        html += `<br>${escHtml(String(p['age_ma_start']))}–${escHtml(String(p['age_ma_end']))} Ma`;
      }
      if (p['diameter_km']) html += `<br>⌀ ${escHtml(String(p['diameter_km']))} km`;
      if (p['impactor']) html += `<br>${escHtml(String(p['impactor']))}`;
      if (p['killed']) html += `<br>${escHtml(String(p['killed']))}`;
      if (p['where']) html += `<br>${escHtml(String(p['where']))}`;
      if (p['boundary_type']) html += `<br>boundary <b>${escHtml(String(p['boundary_type']))}</b>`;
      if (p['plate_type']) html += `<br>plate <b>${escHtml(String(p['plate_type']))}</b>`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      if (Array.isArray(p['stack'])) {
        html += `<br><i>${escHtml((p['stack'] as string[]).join(' → '))}</i>`;
      }
      return html;
    },
  });
}

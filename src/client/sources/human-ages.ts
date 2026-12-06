// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Human ages — Africa first → Fertile Crescent / Gilgamesh → wood·stone →
 * bronze → iron → Old↔New Worlds → industrial → information age.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/human-ages.geojson',
  '/footprint/data/reality/human-ages.geojson',
];

const BAND_COLOR: Readonly<Record<string, string>> = {
  'stone-wood': '#a0522d',
  neolithic: '#e67e22',
  'neolithic-bronze': '#e67e22',
  wood: '#8b4513',
  bronze: '#cd7f32',
  iron: '#7f8c8d',
  classical: '#9b59b6',
  medieval: '#8e44ad',
  contact: '#c0392b',
  industrial: '#34495e',
  information: '#3498db',
};

const FAMILY_COLOR: Readonly<Record<string, string>> = {
  continuum: '#ffffff',
  origins: '#27ae60',
  crescent: '#e67e22',
  'stone-wood': '#a0522d',
  bronze: '#cd7f32',
  iron: '#7f8c8d',
  bridge: '#9b59b6',
  worlds: '#c0392b',
  industrial: '#34495e',
  information: '#3498db',
};

export function registerHumanAgesSource(): void {
  registerSource({
    id: dataSourceId('human-ages'),
    name: 'Human ages · Africa → Gilgamesh → info',
    category: 'OSINT',
    color: hexColorUnchecked('#e67e22'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const band = String(p['age_band'] ?? '');
      const family = String(p['family'] ?? '');
      const c = BAND_COLOR[band] ?? FAMILY_COLOR[family] ?? '#e67e22';
      if (kind === 'human-region-poly') {
        return { color: c, weight: 2, opacity: 0.85, fillColor: c, fillOpacity: 0.15 };
      }
      if (kind === 'human-age-path') {
        return {
          color: c,
          weight: String(p['tri_mode'] ?? '') === 'ages-spine' ? 2.8 : 1.8,
          opacity: 0.8,
          dashArray: String(p['tri_mode'] ?? '').includes('path') ? '8 5' : undefined,
        };
      }
      return { color: c, weight: 1, opacity: 0.5 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const band = String(p['age_band'] ?? '');
      const family = String(p['family'] ?? '');
      const featured = Boolean(p['featured']);
      const c = BAND_COLOR[band] ?? FAMILY_COLOR[family] ?? '#e67e22';
      const r =
        kind === 'human-continuum'
          ? 10
          : kind === 'human-age-legend'
            ? 6
            : featured
              ? 8
              : kind === 'human-origin'
                ? 7
                : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: featured ? '#c0392b' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: featured || kind === 'human-continuum' ? 2.5 : 1.2,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'human age'))}</b>`;
      if (p['label']) html += `<br><b>${escHtml(String(p['label']))}</b>`;
      if (p['featured']) html += `<br><b>FEATURED</b>`;
      if (p['age_band']) html += `<br>age <b>${escHtml(String(p['age_band']))}</b>`;
      if (p['family']) html += `<br>family ${escHtml(String(p['family']))}`;
      if (p['world']) html += `<br>world <b>${escHtml(String(p['world']))}</b>`;
      if (p['age_ma'] != null) html += `<br>~${escHtml(String(p['age_ma']))} Ma`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      if (Array.isArray(p['stack'])) {
        html += `<br><i>${escHtml((p['stack'] as string[]).join(' → '))}</i>`;
      }
      return html;
    },
  });
}

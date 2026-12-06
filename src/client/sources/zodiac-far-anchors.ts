// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * FAR-field zodiac free anchors — outside seasonal constellations, inside MW edge.
 * Lock solar orrery ↔ starfield. Western · Chinese · Vedic · Arabic · Egyptian · Maya · Aztec.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/zodiac-far-anchors.geojson',
  '/footprint/data/reality/zodiac-far-anchors.geojson',
];

const SYSTEM_COLOR: Readonly<Record<string, string>> = {
  'western-tropical': '#f2c85a',
  'chinese-12': '#e74c3c',
  'chinese-28-xiu': '#e67e22',
  'vedic-27-nakshatra': '#9b59b6',
  'arabic-28-manazil': '#1abc9c',
  'egyptian-36-decans': '#3498db',
  'maya-tzolkin-20': '#2ecc71',
  'aztec-tonalpohualli-20': '#16a085',
  'cross-tradition': '#bdc3c7',
};

const KIND_COLOR: Readonly<Record<string, string>> = {
  'zodiac-continuum': '#ffffff',
  'zodiac-sign': '#f2c85a',
  'zodiac-mansion': '#e67e22',
  'zodiac-decan': '#3498db',
  'zodiac-day-sign': '#2ecc71',
  'zodiac-belt': '#f2c85a',
  'zodiac-orrery-spoke': '#f39c12',
  'zodiac-starfield-spoke': '#a8c8ff',
  'zodiac-cross-tri': '#95a5a6',
};

export function registerZodiacFarAnchorsSource(): void {
  registerSource({
    id: dataSourceId('zodiac-far-anchors'),
    name: 'Zodiac FAR anchors (orrery↔starfield)',
    category: 'Celestial',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const system = String(p['system'] ?? '');
      const c = SYSTEM_COLOR[system] ?? KIND_COLOR[kind] ?? '#f2c85a';
      if (kind === 'zodiac-starfield-spoke') {
        return { color: '#a8c8ff', weight: 1.0, opacity: 0.35, dashArray: '2 6' };
      }
      if (kind === 'zodiac-orrery-spoke') {
        return { color: '#f39c12', weight: 1.6, opacity: 0.7, dashArray: '5 4' };
      }
      if (kind === 'zodiac-belt') {
        return { color: c, weight: 2.0, opacity: 0.75 };
      }
      if (kind === 'zodiac-cross-tri') {
        return { color: '#95a5a6', weight: 1.2, opacity: 0.55, dashArray: '6 4' };
      }
      return { color: c, weight: 1, opacity: 0.5 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const system = String(p['system'] ?? '');
      const c = SYSTEM_COLOR[system] ?? KIND_COLOR[kind] ?? '#f2c85a';
      const r =
        kind === 'zodiac-continuum'
          ? 10
          : kind === 'zodiac-sign'
            ? 7
            : kind === 'zodiac-mansion'
              ? 5
              : 4;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: kind === 'zodiac-sign' || kind === 'zodiac-continuum' ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      let html = `<b>${escHtml(String(p['name'] ?? 'FAR zodiac'))}</b>`;
      if (p['glyph']) html += ` ${escHtml(String(p['glyph']))}`;
      if (p['label']) html += `<br><b>${escHtml(String(p['label']))}</b>`;
      if (p['roster_cue']) html += `<br>${escHtml(String(p['roster_cue']))}`;
      if (p['system']) html += `<br>system <b>${escHtml(String(p['system']))}</b>`;
      if (p['tradition']) html += `<br>${escHtml(String(p['tradition']))}`;
      if (p['hanzi']) html += `<br>${escHtml(String(p['hanzi']))} · ${escHtml(String(p['branch'] ?? ''))}`;
      if (p['ecliptic_lon'] != null) html += `<br>λ ${escHtml(String(p['ecliptic_lon']))}°`;
      if (kind === 'zodiac-continuum' && Array.isArray(p['stack'])) {
        html += `<br><i>${escHtml((p['stack'] as string[]).join(' → '))}</i>`;
      }
      if (p['tri_mode']) html += `<br>${escHtml(String(p['tri_mode']))}`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      else html += `<br><i>FAR free anchor · before MW edge</i>`;
      return html;
    },
  });
}

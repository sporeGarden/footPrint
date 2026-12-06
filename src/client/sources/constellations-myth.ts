// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * All 88 IAU constellations + myth anchors (Callisto swing · Zeus, not Hercules).
 * Coordinates are celestial [RA_deg, Dec_deg] — same slot convention as milky-way-stars.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/constellations-myth.geojson',
  '/footprint/data/reality/constellations-myth.geojson',
];

const KIND_COLOR: Readonly<Record<string, string>> = {
  constellation: '#a8c8ff',
  'constellation-star': '#ffe9a8',
  'constellation-stick': '#7ec8ff',
  'constellation-tri': '#5dade2',
  'constellation-path': '#f5b041',
  'constellation-myth': '#e74c3c',
};

export function registerConstellationsMythSource(): void {
  registerSource({
    id: dataSourceId('constellations-myth'),
    name: 'Constellations · 88 IAU + myth',
    category: 'Celestial',
    color: hexColorUnchecked('#a8c8ff'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = KIND_COLOR[kind] ?? '#a8c8ff';
      if (kind === 'constellation-path') {
        return { color: c, weight: 2.2, opacity: 0.8, dashArray: '8 5' };
      }
      if (kind === 'constellation-stick') {
        const tail = Boolean(p['tail']);
        return {
          color: tail ? '#f39c12' : c,
          weight: tail ? 2.6 : 1.6,
          opacity: 0.85,
        };
      }
      if (kind === 'constellation-tri') {
        return { color: c, weight: 1.1, opacity: 0.55, dashArray: '4 3' };
      }
      return { color: c, weight: 1, opacity: 0.5 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = KIND_COLOR[kind] ?? '#a8c8ff';
      const role = String(p['role'] ?? '');
      const r =
        kind === 'constellation-myth'
          ? 9
          : kind === 'constellation'
            ? 6
            : role === 'tail-tip' || role === 'pole'
              ? 7
              : 4;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: kind === 'constellation-myth' ? '#e74c3c' : c,
        fillOpacity: 0.9,
        weight: kind === 'constellation' || kind === 'constellation-myth' ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      let html = `<b>${escHtml(String(p['name'] ?? 'sky'))}</b>`;
      if (p['label']) html += `<br><b>${escHtml(String(p['label']))}</b>`;
      if (p['roster_cue']) html += `<br>${escHtml(String(p['roster_cue']))}`;
      if (kind === 'constellation') {
        html += `<br>${escHtml(String(p['latin'] ?? ''))} · ${escHtml(String(p['iau'] ?? ''))}`;
        if (p['myth']) html += `<br><i>${escHtml(String(p['myth']))}</i>`;
      } else if (kind === 'constellation-star') {
        html += `<br>${escHtml(String(p['constellation'] ?? ''))} · mag ${escHtml(String(p['mag'] ?? ''))}`;
        if (p['role']) html += `<br>role ${escHtml(String(p['role']))}`;
      } else if (kind === 'constellation-myth') {
        if (p['swung_by']) html += `<br>swung by <b>${escHtml(String(p['swung_by']))}</b>`;
        if (p['tail_law']) html += `<br>${escHtml(String(p['tail_law']))}`;
        if (p['hercules_note']) html += `<br><i>${escHtml(String(p['hercules_note']))}</i>`;
      } else if (kind === 'constellation-stick' || kind === 'constellation-path') {
        if (p['myth_note']) html += `<br>${escHtml(String(p['myth_note']))}`;
        if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      }
      return html;
    },
  });
}

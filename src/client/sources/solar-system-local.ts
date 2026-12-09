// SPDX-License-Identifier: AGPL-3.0-or-later
/** Solar system local maps — all planets/moons · cross-anchor to Earth. */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

const URLS = [
  '/data/reality/solar-system-local.geojson',
  '/footprint/data/reality/solar-system-local.geojson',
];

async function load(): Promise<readonly GeoJSON.Feature[]> {
  for (const url of URLS) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const doc = (await r.json()) as GeoJSON.FeatureCollection;
      if (doc?.type === 'FeatureCollection' && Array.isArray(doc.features)) return doc.features;
    } catch {
      /* next */
    }
  }
  return [];
}

export function registerSolarSystemLocalSource(): void {
  registerSource({
    id: dataSourceId('solar-system-local'),
    name: 'Solar system local maps',
    category: 'Sky',
    color: hexColorUnchecked('#f5c542'),
    minZoom: 0,
    fetch: async () => load(),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'cross-anchor') {
        return { color: '#7ec8e3', weight: 1.5, opacity: 0.55, dashArray: '4 6' };
      }
      if (kind === 'moon-link') {
        return { color: '#f2c85a88', weight: 1.5, opacity: 0.7, dashArray: '2 4' };
      }
      if (kind === 'body-pad') {
        return { color: '#f5c542', weight: 1, opacity: 0.45, fillOpacity: 0.04, dashArray: '6 4' };
      }
      return { color: '#c4a35a', weight: 1, opacity: 0.5, fillOpacity: 0.08 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const see = p['see_kenshi'] === true;
      const c = String(p['color'] ?? '#f5c542');
      return L.circleMarker(latlng, {
        radius: kind === 'star' ? 12 : kind === 'planet' ? 9 : see ? 8 : kind === 'earth-hub' ? 7 : 5,
        color: c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: see ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? ''))}</b>`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['au'] != null) html += `<br>${escHtml(String(p['au']))} AU`;
      if (p['parent']) html += `<br>parent ${escHtml(String(p['parent']))}`;
      if (p['see_kenshi']) html += `<br><b>path to Kenshi</b>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      else if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      return html;
    },
  });
}

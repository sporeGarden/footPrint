// SPDX-License-Identifier: AGPL-3.0-or-later
/** Sol-centered orrery — Mercury…Neptune + Luna (Wikipedia km·AU). Live clock in solar-orrery.ts. */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

const URLS = ['/data/reality/solar-system.geojson', '/footprint/data/reality/solar-system.geojson'];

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

export function registerSolarOrrerySource(): void {
  registerSource({
    id: dataSourceId('solar-orrery'),
    name: 'Solar orrery (REAL TIME AU)',
    category: 'Sky',
    color: hexColorUnchecked('#f5c542'),
    minZoom: 0,
    fetch: async () => load(),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      if (kind === 'orbit') {
        const compressed = String(p['scale'] ?? '').includes('log') || String(p['scale'] ?? '') === 'display-floored';
        const home = String(p['body'] ?? '') === 'earth';
        return {
          color: compressed ? '#887766' : home ? '#4a9fd4' : '#f5c542',
          weight: home ? 1.75 : compressed ? 1 : 1.35,
          opacity: compressed ? 0.4 : home ? 0.75 : 0.5,
          dashArray: compressed ? '2 8' : home ? '6 4' : '4 6',
          fillOpacity: 0,
        };
      }
      if (kind === 'system-bounds') {
        return { color: '#f5c542', weight: 1, opacity: 0.45, fillOpacity: 0.02, dashArray: '8 6' };
      }
      return { color: '#c4a35a', weight: 1, opacity: 0.5, fillOpacity: 0.06 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      // Live Kepler clock lives in solar-orrery — hide static body twins
      if (kind === 'planet' || kind === 'moon' || kind === 'star') {
        return L.circleMarker(latlng, {
          radius: 0,
          opacity: 0,
          fillOpacity: 0,
          interactive: false,
        });
      }
      return L.circleMarker(latlng, {
        radius: 4,
        color: String(p['color'] ?? '#f5c542'),
        fillColor: String(p['color'] ?? '#f5c542'),
        fillOpacity: 0.85,
        weight: 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? ''))}</b>`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['diameter_km'] != null) html += `<br>⌀ ${escHtml(String(p['diameter_km']))} km`;
      if (p['semi_major_km'] != null) {
        html += `<br>a ${escHtml(Number(p['semi_major_km']).toLocaleString())} km`;
      }
      if (p['semi_major_au'] != null) html += ` · ${escHtml(String(p['semi_major_au']))} AU`;
      if (p['period_d'] != null) html += `<br>P ${escHtml(String(p['period_d']))} d`;
      if (p['parent']) html += `<br>parent ${escHtml(String(p['parent']))}`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      else if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      html += `<br><small>Wikipedia / NSSDC · REAL TIME</small>`;
      return html;
    },
  });
}

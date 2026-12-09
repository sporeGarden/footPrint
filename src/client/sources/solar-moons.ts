// SPDX-License-Identifier: AGPL-3.0-or-later
/** Solar moons — LUNA first · Ganymede = Kenshi.Reborn (Jupiter III). */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

const URLS = ['/data/reality/solar-moons.geojson', '/footprint/data/reality/solar-moons.geojson'];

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

export function registerSolarMoonsSource(): void {
  registerSource({
    id: dataSourceId('solar-moons'),
    name: 'Solar moons (Ganymede=Kenshi)',
    category: 'Sky',
    color: hexColorUnchecked('#c0c8d4'),
    minZoom: 0,
    fetch: async () => load(),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'kenshi-reborn') {
        return { color: '#f2c85a', weight: 2, opacity: 0.9, fillColor: '#f2c85a', fillOpacity: 0.12 };
      }
      return { color: '#c0c8d4', weight: 1, opacity: 0.5, fillOpacity: 0.05 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kenshi = String(p['alias'] ?? '').includes('Kenshi') || String(p['name'] ?? '').includes('Kenshi');
      const luna = String(p['body'] ?? '') === 'moon';
      return L.circleMarker(latlng, {
        radius: kenshi ? 9 : luna ? 7 : 4,
        color: kenshi ? '#f2c85a' : luna ? '#c0c8d4' : '#8a857e',
        fillColor: kenshi ? '#f2c85a' : '#9aa3b0',
        fillOpacity: kenshi ? 0.95 : 0.7,
        weight: kenshi ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'moon'))}</b>`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['parent']) html += `<br>parent ${escHtml(String(p['parent']))}`;
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      if (String(p['alias'] ?? '').includes('Kenshi') || String(p['name'] ?? '').includes('Kenshi')) {
        html += `<br><i>LAW · Kenshi is a moon of Jupiter</i>`;
      }
      return html;
    },
  });
}

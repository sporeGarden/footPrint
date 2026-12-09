// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Kenshi ↔ Jovian cross-triangulation.
 * Locale → Ganymede orbital seat → sibling moon (Wikipedia km·AU).
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

const URLS = [
  '/data/reality/kenshi-celestial-tri.geojson',
  '/footprint/data/reality/kenshi-celestial-tri.geojson',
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

export function registerKenshiCelestialTriSource(): void {
  registerSource({
    id: dataSourceId('kenshi-celestial-tri'),
    name: 'Kenshi ↔ Jovian triangulation',
    category: 'Game',
    color: hexColorUnchecked('#7ec8ff'),
    // Surface↔sky spokes only on Flatland dive — not at Jupiter orrery (geosync lock)
    minZoom: 6,
    fetch: async () => load(),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'orbit-anchor') {
        return { color: '#ff6b4a', weight: 3, opacity: 0.95, dashArray: '8 4' };
      }
      return { color: '#7ec8ff', weight: 1.25, opacity: 0.55, dashArray: '3 5' };
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'tri'))}</b>`;
      if (p['town']) html += `<br>town: ${escHtml(String(p['town']))}`;
      if (p['faction']) html += `<br>faction: ${escHtml(String(p['faction']))}`;
      if (p['anchor']) html += `<br>anchor: ${escHtml(String(p['anchor']))}`;
      if (p['semi_major_au'] != null) html += `<br>a ${escHtml(String(p['semi_major_au']))} AU`;
      if (p['semi_major_km'] != null) {
        html += `<br>a ${escHtml(Number(p['semi_major_km']).toLocaleString())} km`;
      }
      if (p['period_d'] != null) html += `<br>P ${escHtml(String(p['period_d']))} d`;
      if (p['range_from_ganymede_km'] != null) {
        html += `<br>Δ from Ganymede: ${escHtml(Number(p['range_from_ganymede_km']).toLocaleString())} km`;
      }
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      return html;
    },
  });
}

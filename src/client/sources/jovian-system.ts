// SPDX-License-Identifier: AGPL-3.0-or-later
/** Jovian system — sizes + distances from Wikipedia/JPL (km · AU). Kenshi = Ganymede. */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

const URLS = ['/data/reality/jovian-system.geojson', '/footprint/data/reality/jovian-system.geojson'];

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

function markerRadius(p: Record<string, unknown>): number {
  const px = Number(p['display_radius_px']);
  if (Number.isFinite(px) && px > 0) return px;
  const kind = String(p['kind'] ?? '');
  if (kind === 'planet') return 22;
  if (String(p['id']) === 'ganymede') return 14;
  if (kind === 'tidal-lock') return 8;
  return 6;
}

export function registerJovianSystemSource(): void {
  registerSource({
    id: dataSourceId('jovian-system'),
    name: 'Jovian system (Wikipedia km·AU)',
    category: 'Sky',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 0,
    fetch: async () => load(),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      // Spokes animate with moons in jovian-solar
      if (kind === 'tidal-lock' || kind === 'orbit-spoke') {
        return { color: '#000000', weight: 0, opacity: 0 };
      }
      if (kind === 'orbit') {
        const compressed = String(p['scale'] ?? '') === 'log-compressed';
        return {
          color: compressed ? '#887766' : '#f2c85a',
          weight: compressed ? 1 : 1.5,
          opacity: compressed ? 0.45 : 0.55,
          dashArray: compressed ? '2 8' : '4 6',
          fillOpacity: 0,
        };
      }
      if (kind === 'system-bounds') {
        return { color: '#f2c85a', weight: 1, opacity: 0.5, fillOpacity: 0.03, dashArray: '8 6' };
      }
      return { color: '#c4a35a', weight: 1, opacity: 0.6, fillOpacity: 0.08 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      // Live Kepler clock lives in jovian-solar — hide static moon/planet twins
      if (kind === 'moon' || kind === 'planet' || String(p['id']) === 'jupiter') {
        return L.circleMarker(latlng, {
          radius: 0,
          opacity: 0,
          fillOpacity: 0,
          interactive: false,
        });
      }
      const kenshi = String(p['alias'] ?? '').includes('Kenshi') || String(p['id']) === 'ganymede';
      const dark = kind === 'tidal-lock';
      return L.circleMarker(latlng, {
        radius: markerRadius(p),
        color: dark ? '#ff6b4a' : kenshi ? '#f2c85a' : '#c4a35a',
        fillColor: dark ? '#ff6b4a' : kenshi ? '#f2c85a' : '#a89070',
        fillOpacity: 0.9,
        weight: 2,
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
      if (p['semi_major_rj'] != null) html += `<br>${escHtml(String(p['semi_major_rj']))} R♃`;
      if (p['period_d'] != null) html += `<br>P ${escHtml(String(p['period_d']))} d`;
      if (p['relative_size_vs_ganymede'] != null) {
        html += `<br>size vs Ganymede: ×${escHtml(String(p['relative_size_vs_ganymede']))}`;
      }
      if (p['kenshi_sky']) html += `<br>Kenshi sky saw: ${escHtml(String(p['kenshi_sky']))}`;
      if (p['scale_note'] || p['map_note']) {
        html += `<br><i>${escHtml(String(p['scale_note'] ?? p['map_note']))}</i>`;
      }
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      else if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      html += `<br><small>Wikipedia / NSSDC</small>`;
      return html;
    },
  });
}

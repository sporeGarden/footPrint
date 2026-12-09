// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Earth true-local: Bering ice bridge · human diaspora · human satellites.
 * Law: humans tracked by THEIR footprints. Anchors: Earth · Luna · Sol · Venus.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

async function load(urls: readonly string[]): Promise<readonly GeoJSON.Feature[]> {
  for (const url of urls) {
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

function popup(f: GeoJSON.Feature): string {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  let html = `<b>${escHtml(String(p['name'] ?? ''))}</b>`;
  if (p['era']) html += `<br>${escHtml(String(p['era']))}`;
  if (p['craft']) html += `<br>${escHtml(String(p['craft']))}`;
  if (p['altitude_km'] != null) html += `<br>${escHtml(String(p['altitude_km']))} km`;
  if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
  if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
  return html;
}

export function registerEarthHumanFootprintSources(): void {
  registerSource({
    id: dataSourceId('bering-ice-bridge'),
    name: 'Bering ice bridge (AK↔RU)',
    category: 'Earth',
    color: hexColorUnchecked('#7ec8e3'),
    minZoom: 2,
    fetch: async () =>
      load(['/data/reality/bering-ice-bridge.geojson', '/footprint/data/reality/bering-ice-bridge.geojson']),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'beringia-corridor') {
        return { color: '#7ec8e3', weight: 1, opacity: 0.5, fillColor: '#7ec8e3', fillOpacity: 0.12 };
      }
      if (kind === 'cross-anchor') {
        return { color: '#7ec8e3', weight: 1, opacity: 0.45, dashArray: '4 6' };
      }
      return { color: '#7ec8e3', weight: 3, opacity: 0.95 };
    },
    pointToLayer: (_f, latlng) =>
      L.circleMarker(latlng, {
        radius: 6,
        color: '#7ec8e3',
        fillColor: '#a8e0f0',
        fillOpacity: 0.9,
        weight: 2,
      }),
    popupContent: popup,
  });

  registerSource({
    id: dataSourceId('human-diaspora'),
    name: 'Human diaspora footprints',
    category: 'Earth',
    color: hexColorUnchecked('#e8a87c'),
    minZoom: 1,
    fetch: async () =>
      load(['/data/reality/human-diaspora.geojson', '/footprint/data/reality/human-diaspora.geojson']),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'reality-anchor') {
        return { color: '#f5c542', weight: 1, opacity: 0.5, dashArray: '3 5' };
      }
      return { color: '#e8a87c', weight: 2.5, opacity: 0.9 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const now = p['role'] === 'now';
      return L.circleMarker(latlng, {
        radius: now ? 8 : 5,
        color: now ? '#f2c85a' : '#d4a574',
        fillColor: now ? '#f2c85a' : '#d4a574',
        fillOpacity: 0.9,
        weight: now ? 2 : 1,
      });
    },
    popupContent: popup,
  });

  registerSource({
    id: dataSourceId('human-satellites'),
    name: 'Human satellites (ISS·Hubble)',
    category: 'Earth',
    color: hexColorUnchecked('#5b8fd4'),
    minZoom: 1,
    fetch: async () =>
      load(['/data/reality/human-satellites.geojson', '/footprint/data/reality/human-satellites.geojson']),
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      const craft = String((feat.properties as Record<string, unknown> | null)?.['craft'] ?? '');
      if (kind === 'reality-anchor') {
        return { color: '#f5c542', weight: 1, opacity: 0.45, dashArray: '3 5' };
      }
      return {
        color: craft === 'Hubble' ? '#9b7ed4' : '#5b8fd4',
        weight: 2,
        opacity: 0.85,
        dashArray: '6 4',
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const craft = String(p['craft'] ?? p['name'] ?? '');
      const hubble = craft.includes('Hubble');
      return L.circleMarker(latlng, {
        radius: hubble || craft === 'ISS' ? 8 : 5,
        color: hubble ? '#9b7ed4' : '#5b8fd4',
        fillColor: hubble ? '#9b7ed4' : '#5b8fd4',
        fillOpacity: 0.95,
        weight: 2,
      });
    },
    popupContent: popup,
  });
}

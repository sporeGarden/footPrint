// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Hydrothermal Earth — Yellowstone · hot springs · seafloor vents ·
 * Mariana Trench (underwater Grand Canyon) · volcanic peaks/islands.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/hydrothermal-earth.geojson',
  '/footprint/data/reality/hydrothermal-earth.geojson',
  '/data/hydrothermal-earth.geojson',
];

const COLOR: Readonly<Record<string, string>> = {
  geyser: '#f2c85a',
  'hot-spring': '#e67e22',
  fumarole: '#d35400',
  'hydrothermal-vent': '#e74c3c',
  'trench-axis': '#8e44ad',
  'trench-deep': '#9b59b6',
  'volcanic-peak': '#c0392b',
  'volcanic-island': '#e74c3c',
  mountain: '#7f8c8d',
};

function colorFor(props: Record<string, unknown>): string {
  const kind = String(props['kind'] ?? '');
  return COLOR[kind] ?? '#f39c12';
}

export function registerHydrothermalEarthSource(): void {
  registerSource({
    id: dataSourceId('hydrothermal-earth'),
    name: 'Hydrothermal Earth · Yellowstone · vents · Mariana',
    category: 'Global',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      return {
        color: c,
        weight: kind === 'trench-axis' ? 4 : 2,
        opacity: 0.9,
        fillOpacity: 0.55,
        dashArray: kind === 'trench-axis' ? '10 6' : undefined,
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      const r =
        kind === 'trench-deep'
          ? 10
          : kind === 'hydrothermal-vent'
            ? 7
            : kind === 'geyser' || kind.includes('Yellowstone')
              ? 8
              : kind.startsWith('volcanic')
                ? 7
                : kind === 'mountain'
                  ? 6
                  : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.85,
        weight: 1.5,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'pin'))}</b>`;
      if (p['alias']) html += `<br><i>${escHtml(String(p['alias']))}</i>`;
      if (p['kind']) html += `<br>kind ${escHtml(String(p['kind']))}`;
      if (p['family']) html += ` · ${escHtml(String(p['family']))}`;
      if (p['country']) html += `<br>${escHtml(String(p['country']))}`;
      if (p['region']) html += `<br>${escHtml(String(p['region']))}`;
      if (p['ridge']) html += `<br>ridge ${escHtml(String(p['ridge']))}`;
      if (p['depth_m'] != null) html += `<br>depth ${escHtml(String(p['depth_m']))} m`;
      if (p['max_depth_m'] != null) html += `<br>max depth ${escHtml(String(p['max_depth_m']))} m`;
      if (p['elev_m'] != null) html += `<br>elev ${escHtml(String(p['elev_m']))} m`;
      return html;
    },
  });
}

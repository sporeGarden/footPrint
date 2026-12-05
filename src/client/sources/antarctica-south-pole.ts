// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Antarctica · South Pole GIS — coastline · ice shelves · COMNAP research stations (OSINT).
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/antarctica-south-pole.geojson',
  '/footprint/data/reality/antarctica-south-pole.geojson',
];

function colorFor(props: Record<string, unknown>): string {
  const kind = String(props['kind'] ?? '');
  if (kind === 'south-pole' || kind === 'pole-station') return '#f2c85a';
  if (kind === 'antarctica-coast') return '#dce8f5';
  if (kind === 'ice-shelf') return '#a8c8e8';
  if (kind === 'research-station') return '#7fdbff';
  if (kind === 'volcanic-peak') return '#e74c3c';
  if (kind === 'logistics-spine') return '#f2c85a';
  return '#c0d4e8';
}

export function registerAntarcticaSouthPoleSource(): void {
  registerSource({
    id: dataSourceId('antarctica-south-pole'),
    name: 'Antarctica · South Pole (stations·ice)',
    category: 'Global',
    color: hexColorUnchecked('#dce8f5'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      return {
        color: c,
        weight: kind === 'logistics-spine' ? 2.4 : kind === 'antarctica-coast' ? 2 : 1.4,
        opacity: 0.9,
        fillColor: c,
        fillOpacity: kind === 'ice-shelf' ? 0.45 : kind === 'antarctica-coast' ? 0.55 : 0.7,
        dashArray: kind === 'logistics-spine' ? '6 4' : undefined,
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      const r =
        kind === 'south-pole' || kind === 'pole-station'
          ? 9
          : kind === 'volcanic-peak'
            ? 7
            : kind === 'research-station'
              ? 6
              : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: '#fff',
        fillColor: c,
        fillOpacity: 0.95,
        weight: 1.5,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? p['id'] ?? 'Antarctica'))}</b>`;
      if (p['operator']) html += `<br>operator ${escHtml(String(p['operator']))}`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      html += `<br><i>South Pole GIS · OSINT research sites</i>`;
      return html;
    },
  });
}

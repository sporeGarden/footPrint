// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * REDOX ingest — Satisfactory planner CAD ON TOP of FootPrint.
 * Belts/rails → roads · trucks/tractors → cars · factories → buildings.
 * Targets: satisfactorymap.net · MapRenderer · logistics-map · GaiaGate eat.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/satisfactory-cad.geojson',
  '/footprint/data/reality/satisfactory-cad.geojson',
];

const ROAD_COLOR: Readonly<Record<string, string>> = {
  belt: '#f1c40f',
  road: '#e67e22',
  rail: '#9b59b6',
  pipe: '#3498db',
  hypertube: '#1abc9c',
};

export function registerSatisfactoryCadSource(): void {
  registerSource({
    id: dataSourceId('satisfactory-cad'),
    name: 'Satisfactory CAD · roads · cars · buildings',
    category: 'Local',
    color: hexColorUnchecked('#e67e22'),
    minZoom: 14,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      if (kind === 'satisfactory-zone') {
        return {
          color: '#e67e22',
          weight: 1.5,
          opacity: 0.7,
          fillColor: '#d35400',
          fillOpacity: 0.08,
          dashArray: '6 4',
        };
      }
      const road = String(p['road_kind'] ?? 'belt');
      const c = String(p['color'] ?? ROAD_COLOR[road] ?? '#e67e22');
      return {
        color: c,
        weight: road === 'rail' ? 3.2 : road === 'road' ? 3 : 2.2,
        opacity: 0.9,
        dashArray: road === 'pipe' || road === 'hypertube' ? '4 6' : undefined,
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = String(p['color'] ?? '#e67e22');
      if (kind === 'satisfactory-vehicle') {
        return L.circleMarker(latlng, {
          radius: 7,
          color: '#ffffff',
          fillColor: c,
          fillOpacity: 0.95,
          weight: 2,
        });
      }
      if (kind === 'satisfactory-ingest') {
        return L.circleMarker(latlng, {
          radius: 9,
          color: '#f1c40f',
          fillColor: '#e67e22',
          fillOpacity: 0.85,
          weight: 2.5,
        });
      }
      const hub = p['building_kind'] === 'hub' || p['building_kind'] === 'elevator';
      return L.circleMarker(latlng, {
        radius: hub ? 8 : 5,
        color: hub ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: hub ? 2.5 : 1.4,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'satisfactory'))}</b>`;
      if (p['kind']) html += `<br>kind <b>${escHtml(String(p['kind']))}</b>`;
      if (p['building_kind']) html += `<br>build ${escHtml(String(p['building_kind']))}`;
      if (p['vehicle_kind']) html += `<br>vehicle ${escHtml(String(p['vehicle_kind']))}`;
      if (p['road_kind']) html += `<br>road ${escHtml(String(p['road_kind']))}`;
      if (p['heading_deg'] != null) html += `<br>heading ${escHtml(String(p['heading_deg']))}°`;
      if (p['mobile']) html += `<br><b>MOBILE</b>`;
      if (p['played_hours'] != null) html += `<br>${escHtml(String(p['played_hours']))}h played`;
      if (p['buildings'] != null) html += `<br>buildings ${escHtml(String(p['buildings']))}`;
      if (p['conveyors'] != null) html += `<br>conveyors ${escHtml(String(p['conveyors']))}`;
      if (p['analog']) html += `<br><i>${escHtml(String(p['analog']))}</i>`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      const tools = p['tools'];
      if (Array.isArray(tools) && tools.length) {
        html += `<br><small>ingest:</small>`;
        for (const t of tools.slice(0, 3)) {
          html += `<br><a href="${escHtml(String(t))}" target="_blank" rel="noopener">${escHtml(String(t).replace(/^https?:\/\//, '').slice(0, 40))}</a>`;
        }
      }
      html += `<br><i>Satisfactory CAD · ON TOP of FootPrint</i>`;
      return html;
    },
  });
}

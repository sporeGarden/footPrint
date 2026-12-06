// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Yakko nations POI triangulation — geographic roll call of world nations.
 * Each nation: 3–5 POIs + in-country tri edges + roster-order capital path.
 * Credit: inspired by Yakko's World · Animaniacs · WB — place names only (no lyrics).
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/yakko-nations-poi.geojson',
  '/footprint/data/reality/yakko-nations-poi.geojson',
];

const ROLE_COLOR: Readonly<Record<string, string>> = {
  capital: '#e74c3c',
  city: '#f39c12',
  mountain: '#e67e22',
  park: '#27ae60',
  heritage: '#8e44ad',
  lake: '#2980b9',
  cave: '#7f8c8d',
  'geo-centroid': '#95a5a6',
  'geo-north': '#3498db',
  'geo-south': '#1abc9c',
  'geo-east': '#9b59b6',
  'geo-west': '#16a085',
};

const CREDIT_FALLBACK = "inspired by Yakko's World · Animaniacs · Warner Bros.";

export function registerYakkoNationsPoiSource(): void {
  registerSource({
    id: dataSourceId('yakko-nations-poi'),
    name: "Yakko nations POI (roster · tri · WB credit)",
    category: 'Global',
    color: hexColorUnchecked('#e74c3c'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const mode = String(p['tri_mode'] ?? '');
      if (kind === 'yakko-song-path') {
        return { color: '#c0392b', weight: 2.4, opacity: 0.75, dashArray: '10 6' };
      }
      if (kind === 'yakko-tri-edge') {
        return {
          color: mode === 'hub-spoke' ? '#f39c12' : '#1abc9c',
          weight: mode === 'in-nation' ? 1.8 : 1.3,
          opacity: 0.7,
          dashArray: mode === 'hub-spoke' ? '5 4' : undefined,
        };
      }
      return { color: '#e74c3c', weight: 1, opacity: 0.5 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      if (kind === 'yakko-credit') {
        return L.circleMarker(latlng, {
          radius: 9,
          color: '#c0392b',
          fillColor: '#f1c40f',
          fillOpacity: 0.95,
          weight: 2,
        });
      }
      const role = String(p['role'] ?? '');
      const c = ROLE_COLOR[role] ?? '#e74c3c';
      const r = role === 'capital' ? 7 : role.startsWith('geo-') ? 4 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: role === 'capital' ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const credit = String(p['credit'] ?? CREDIT_FALLBACK);
      const cue = p['roster_cue'] != null ? String(p['roster_cue']) : '';
      const label = p['label'] != null ? String(p['label']) : '';
      let html = `<b>${escHtml(String(p['name'] ?? 'yakko'))}</b>`;
      if (label) html += `<br><b>${escHtml(label)}</b>`;
      if (kind === 'yakko-poi') {
        html += `<br>role <b>${escHtml(String(p['role'] ?? ''))}</b>`;
        html += `<br>${escHtml(String(p['country'] ?? ''))}`;
        if (cue) html += `<br>${escHtml(cue)}`;
        else if (p['yakko_order'] != null) html += `<br>roster #${escHtml(String(p['yakko_order']))}`;
        if (p['source']) html += `<br>src ${escHtml(String(p['source']))}`;
        html += `<br><i>nation triangle lock</i>`;
      } else if (kind === 'yakko-tri-edge') {
        html += `<br>${escHtml(String(p['tri_mode'] ?? 'tri'))}`;
        if (cue) html += `<br>${escHtml(cue)}`;
        if (p['dist_km'] != null) html += `<br>${escHtml(String(p['dist_km']))} km`;
        if (p['bearing_deg'] != null) html += `<br>bearing ${escHtml(String(p['bearing_deg']))}°`;
      } else if (kind === 'yakko-song-path') {
        html += `<br>roster path · capital→capital`;
        if (p['roster_cue_to']) {
          html += `<br>${escHtml(cue)} → ${escHtml(String(p['roster_cue_to']))}`;
        }
        if (p['dist_km'] != null) html += `<br>${escHtml(String(p['dist_km']))} km`;
      } else if (kind === 'yakko-credit') {
        html += `<br><i>roll-call start · Null Island</i>`;
      }
      html += `<br><small>${escHtml(credit)}</small>`;
      return html;
    },
  });
}

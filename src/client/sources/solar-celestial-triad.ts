// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Solar–celestial triad — Earth → Orion/Dippers → zodiac → ☉☾⊕ · 1P/Halley.
 * Next GIS plate after hydrothermal Earth: sky + solar system floaters.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/solar-celestial-triad.geojson',
  '/footprint/data/reality/solar-celestial-triad.geojson',
];

function colorFor(props: Record<string, unknown>): string {
  const kind = String(props['kind'] ?? '');
  if (kind === 'earth-anchor') return '#2ecc71';
  if (kind === 'constellation') return '#a8c8ff';
  if (kind === 'zodiac') return '#f2c85a';
  if (kind === 'comet-floater') return '#7ee787';
  if (kind === 'triad-spine') return '#58a6ff';
  return '#c0c8d4';
}

export function registerSolarCelestialTriadSource(): void {
  registerSource({
    id: dataSourceId('solar-celestial-triad'),
    name: 'Solar·Celestial triad (Orion·Halley)',
    category: 'Global',
    color: hexColorUnchecked('#7ee787'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = ((feat?.properties ?? {}) as Record<string, unknown>);
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      return {
        color: c,
        weight: kind === 'triad-spine' ? 2.2 : 1.4,
        opacity: 0.85,
        fillOpacity: 0.65,
        dashArray: kind === 'triad-spine' || kind === 'comet-floater' ? '5 5' : undefined,
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = ((feat?.properties ?? {}) as Record<string, unknown>);
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      const r =
        kind === 'earth-anchor' ? 8 : kind === 'comet-floater' ? 7 : kind === 'zodiac' ? 6 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.85,
        weight: 1,
      });
    },
    popupContent: (f) => {
      const p = ((f?.properties ?? {}) as Record<string, unknown>);
      let html = `<b>${escHtml(String(p['name'] ?? p['id'] ?? 'celestial'))}</b>`;
      if (p['link']) html += `<br><i>${escHtml(String(p['link']))}</i>`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['au'] != null) html += `<br>${escHtml(String(p['au']))} AU`;
      if (p['perihelion_next']) html += `<br>peri ${escHtml(String(p['perihelion_next']))}`;
      if (p['ra'] != null) html += `<br>RA ${escHtml(String(p['ra']))}° Dec ${escHtml(String(p['dec'] ?? ''))}°`;
      return html;
    },
  });
}

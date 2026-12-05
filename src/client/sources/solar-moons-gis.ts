// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Solar moons GIS — LUNA first · Ganymede = Kenshi.Reborn · ALL named moons.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { enableSource, fetchSource, registerSource } from '../datasources.js';
import { getFocusedBody, planetBody, setFocusedBody } from '../globe/planet-bodies.js';
import { SOLAR_MOONS } from '../globe/solar-moons.js';
import { escHtml } from '../html.js';
import { applyMemberMode } from '../view-packs.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/solar-moons.geojson',
  '/footprint/data/reality/solar-moons.geojson',
];

export const SOLAR_MOONS_GIS_ID = 'solar-moons';

let cached: GeoJSON.Feature[] | null = null;
let mapRef: L.Map | null = null;
let currentZoom = 3;

async function allFeatures(): Promise<GeoJSON.Feature[]> {
  if (cached) return cached;
  cached = [...(await loadFeaturesFromUrls(LOCAL))];
  return cached;
}

function visible(f: GeoJSON.Feature, z: number, focus: string | null): boolean {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  const minZ = Number(p['min_zoom'] ?? 0);
  if (z < minZ) return false;
  const body = String(p['body'] ?? '');
  if (p['kind'] === 'kenshi-reborn') return !focus || focus === 'ganymede';
  if (focus) return body === focus || String(p['parent'] ?? '') === focus;
  // overview: walkable moons + kenshi always
  return p['kind'] === 'moon-walk' || p['kind'] === 'kenshi-reborn' || z >= 4;
}

export function registerSolarMoonsGisSource(): void {
  registerSource({
    id: dataSourceId(SOLAR_MOONS_GIS_ID),
    name: `Solar moons · ${SOLAR_MOONS.length} · Kenshi.Reborn`,
    category: 'Global',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 0,
    defaultEnabled: true,
    fetch: async () => {
      const feats = await allFeatures();
      return feats.filter((f) => visible(f, currentZoom, getFocusedBody()));
    },
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = typeof p['color'] === 'string' ? p['color'] : '#f2c85a';
      const kind = String(p['kind'] ?? '');
      if (kind === 'kenshi-reborn') {
        return { color: c, weight: 2, opacity: 0.9, fillColor: c, fillOpacity: 0.2 };
      }
      return { color: c, weight: 1.2, opacity: 0.8, fillOpacity: 0.35 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = typeof p['color'] === 'string' ? p['color'] : '#c0c8d4';
      const kind = String(p['kind'] ?? '');
      const r =
        kind === 'kenshi-reborn' ? 10 : kind === 'moon-walk' ? 7 : 3.5;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: 1.2,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? p['id'] ?? 'moon'))}</b>`;
      if (p['alias']) html += `<br><i>${escHtml(String(p['alias']))}</i>`;
      if (p['parent']) html += `<br>parent · ${escHtml(String(p['parent']))}`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['crs']) html += `<br>CRS · ${escHtml(String(p['crs']))}`;
      if (p['radius_km'] != null) html += `<br>R ${escHtml(String(p['radius_km']))} km`;
      if (p['orbit_km'] != null) html += `<br>a ${escHtml(String(p['orbit_km']))} km`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      return html;
    },
  });
}

export function hookSolarMoonsMap(map: L.Map): void {
  if (mapRef === map) return;
  mapRef = map;
  currentZoom = map.getZoom();
  map.on('zoomend', () => {
    currentZoom = map.getZoom();
    void fetchSource(dataSourceId(SOLAR_MOONS_GIS_ID));
  });
}

export function diveMoon(moonId: string): void {
  const meta = planetBody(moonId);
  if (!meta || !mapRef) {
    setFocusedBody(moonId);
    return;
  }
  setFocusedBody(moonId);
  enableSource(dataSourceId(SOLAR_MOONS_GIS_ID));
  applyMemberMode('mercator');
  mapRef.setView([meta.walk.lat, meta.walk.lon], meta.walk.zoom, { animate: true });
  window.setTimeout(() => {
    void fetchSource(dataSourceId(SOLAR_MOONS_GIS_ID));
    mapRef?.invalidateSize({ animate: false });
  }, 120);
  window.dispatchEvent(
    new CustomEvent('footprint:moon-surface', {
      detail: { body: moonId, name: meta.name, alias: meta.alias, crs: meta.crs },
    }),
  );
}

export function diveGanymedeKenshi(): void {
  diveMoon('ganymede');
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Planet surface GIS — walk ☾ ♂ and begin ☿ ♆ ☉.
 * Body lon/lat plates + Skellig sun-dancer triangulation.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { enableSource, fetchSource, registerSource } from '../datasources.js';
import {
  getFocusedBody,
  planetBody,
  setFocusedBody,
  SKELLIG_SUN_DANCER,
  type WalkBodyId,
} from '../globe/planet-bodies.js';
import { isSolarMoonId } from '../globe/solar-moons.js';
import { escHtml } from '../html.js';
import { applyMemberMode } from '../view-packs.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';
import { diveMoon } from './solar-moons-gis.js';

const LOCAL = [
  '/data/reality/planet-surfaces.geojson',
  '/footprint/data/reality/planet-surfaces.geojson',
];

export const PLANET_SURFACES_ID = 'planet-surfaces';

let cached: GeoJSON.Feature[] | null = null;
let mapRef: L.Map | null = null;
let currentZoom = 3;

async function allFeatures(): Promise<GeoJSON.Feature[]> {
  if (cached) return cached;
  cached = [...(await loadFeaturesFromUrls(LOCAL))];
  return cached;
}

function visible(f: GeoJSON.Feature, z: number, focus: WalkBodyId | null): boolean {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  const minZ = Number(p['min_zoom'] ?? 0);
  if (z < minZ) return false;
  const body = String(p['body'] ?? '');
  if (body === 'triad' || body === 'earth') return true;
  if (focus) return body === focus;
  return true;
}

function colorFor(props: Record<string, unknown>): string {
  const c = props['color'];
  if (typeof c === 'string' && c.startsWith('#')) return c;
  return '#f5c542';
}

export function registerPlanetSurfacesSource(): void {
  registerSource({
    id: dataSourceId(PLANET_SURFACES_ID),
    name: 'Planet surfaces · Skellig sun-dancer',
    category: 'Global',
    color: hexColorUnchecked('#f5c542'),
    minZoom: 0,
    defaultEnabled: true,
    fetch: async () => {
      const feats = await allFeatures();
      return feats.filter((f) => visible(f, currentZoom, getFocusedBody()));
    },
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      if (kind === 'triad' || kind === 'sun-dancer-triad') {
        return { color: c, weight: 1.6, opacity: 0.7, fillColor: c, fillOpacity: 0.12 };
      }
      if (kind === 'sun-dancer-ray') {
        return { color: c, weight: 2.2, opacity: 0.85, dashArray: '6 4' };
      }
      return { color: c, weight: 1.4, opacity: 0.85, fillOpacity: 0.35 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      const r =
        kind === 'sun-dancer' ? 9 : kind === 'landing' ? 7 : kind === 'pole' ? 6 : 5;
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
      let html = `<b>${escHtml(String(p['name'] ?? p['id'] ?? 'pin'))}</b>`;
      if (p['body']) html += `<br>body · ${escHtml(String(p['body']))}`;
      if (p['crs']) html += `<br>CRS · ${escHtml(String(p['crs']))}`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      return html;
    },
  });
}

/** Hook Leaflet zoom so body plates filter like Yellowstone tiers. */
export function hookPlanetSurfaceMap(map: L.Map): void {
  if (mapRef === map) return;
  mapRef = map;
  currentZoom = map.getZoom();
  map.on('zoomend', () => {
    currentZoom = map.getZoom();
    void fetchSource(dataSourceId(PLANET_SURFACES_ID));
  });
}

/** Dive onto a body plate — Mercator walks body lon/lat as GIS. */
export function divePlanetSurface(bodyId: WalkBodyId): void {
  if (isSolarMoonId(bodyId) && bodyId !== 'moon') {
    diveMoon(bodyId);
    return;
  }
  const meta = planetBody(bodyId);
  if (!meta || !mapRef) return;
  setFocusedBody(bodyId);
  enableSource(dataSourceId(PLANET_SURFACES_ID));
  applyMemberMode('mercator');
  mapRef.setView([meta.walk.lat, meta.walk.lon], meta.walk.zoom, { animate: true });
  window.setTimeout(() => {
    void fetchSource(dataSourceId(PLANET_SURFACES_ID));
    mapRef?.invalidateSize({ animate: false });
  }, 120);
  window.dispatchEvent(
    new CustomEvent('footprint:planet-surface', {
      detail: { body: bodyId, name: meta.name, crs: meta.crs },
    }),
  );
}

/** Stand on Skellig and face the dance. */
export function diveSkelligSunDancer(): void {
  setFocusedBody(null);
  enableSource(dataSourceId(PLANET_SURFACES_ID));
  applyMemberMode('mercator');
  if (!mapRef) return;
  mapRef.setView([SKELLIG_SUN_DANCER.lat, SKELLIG_SUN_DANCER.lon], 11, { animate: true });
  window.setTimeout(() => void fetchSource(dataSourceId(PLANET_SURFACES_ID)), 120);
}

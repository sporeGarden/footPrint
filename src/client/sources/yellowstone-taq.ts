// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Yellowstone ZOOM-IN — pools · colors · microbes → Thermus aquaticus → Taq.
 * Old Faithful gushes UP; runoff trickles DOWN. Color rings = where we look for life.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { fetchSource, getAllSources, registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/yellowstone-taq.geojson',
  '/footprint/data/reality/yellowstone-taq.geojson',
];

const SOURCE_ID = 'yellowstone-taq';

/** Mushroom Spring · Lower Geyser Basin — T. aquaticus / Taq. */
export const YELLOWSTONE_TAQ_FOCUS = {
  lat: 44.5387,
  lon: -110.7978,
  zoomFind: 18,
  zoomPark: 9,
} as const;

let cached: GeoJSON.Feature[] | null = null;
let zoomHooked = false;
let currentZoom = 9;

async function allFeatures(): Promise<GeoJSON.Feature[]> {
  if (cached) return cached;
  const feats = await loadFeaturesFromUrls(LOCAL);
  cached = [...feats];
  return cached;
}

function visibleAtZoom(f: GeoJSON.Feature, z: number): boolean {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  const minZ = Number(p['min_zoom'] ?? 0);
  const maxZ = Number(p['max_zoom'] ?? 99);
  return z >= minZ && z <= maxZ;
}

function colorFor(props: Record<string, unknown>): string {
  const c = props['color'];
  if (typeof c === 'string' && c.startsWith('#')) return c;
  const kind = String(props['kind'] ?? '');
  if (kind === 'taq') return '#ff00aa';
  if (kind === 'thermus') return '#e74c3c';
  if (kind === 'microbe') return '#9b59b6';
  if (kind === 'eruption-up') return '#7fdbff';
  if (kind === 'runoff-down') return '#58a6ff';
  if (kind === 'geyser') return '#f2c85a';
  return '#e67e22';
}

export function registerYellowstoneTaqSource(): void {
  registerSource({
    id: dataSourceId(SOURCE_ID),
    name: 'Yellowstone · colors → Thermus → Taq',
    category: 'Water',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 5,
    defaultEnabled: true,
    fetch: async () => {
      const feats = await allFeatures();
      return feats.filter((f) => visibleAtZoom(f, currentZoom));
    },
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      if (kind === 'color-ring') {
        return { color: c, weight: 1.2, opacity: 0.85, fillColor: c, fillOpacity: 0.28 };
      }
      if (kind === 'eruption-up') {
        return { color: c, weight: 3.5, opacity: 0.95, dashArray: undefined };
      }
      if (kind === 'runoff-down') {
        return { color: c, weight: 2.5, opacity: 0.85, dashArray: '4 6' };
      }
      return { color: c, weight: 2, opacity: 0.9, fillOpacity: 0.35 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(p);
      const r =
        kind === 'taq'
          ? 11
          : kind === 'thermus'
            ? 9
            : kind === 'microbe'
              ? 7
              : kind === 'geyser'
                ? 8
                : kind === 'park'
                  ? 10
                  : 6;
      const marker = L.circleMarker(latlng, {
        radius: r,
        color: kind === 'taq' ? '#fff' : c,
        fillColor: c,
        fillOpacity: kind === 'taq' ? 0.95 : 0.85,
        weight: kind === 'taq' || kind === 'thermus' ? 2.5 : 1.5,
      });
      if (kind === 'taq') {
        marker.setStyle({ className: 'fp-taq-find' });
      }
      return marker;
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      let html = `<b>${escHtml(String(p['name'] ?? 'pin'))}</b>`;
      if (kind === 'taq') {
        html = `<b style="color:#ff00aa">★ ${escHtml(String(p['name']))}</b>`;
        html += `<br><i>FOUND — heat-stable DNA polymerase</i>`;
      }
      if (kind === 'thermus') {
        html = `<b style="color:#e74c3c">${escHtml(String(p['name']))}</b>`;
        html += `<br><i>organism · Mushroom Spring</i>`;
      }
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      if (p['enzyme']) html += `<br>enzyme ${escHtml(String(p['enzyme']))}`;
      if (p['from']) html += `<br>from <i>${escHtml(String(p['from']))}</i>`;
      if (p['why']) html += `<br>${escHtml(String(p['why']))}`;
      if (p['species']) html += `<br><i>${escHtml(String(p['species']))}</i>`;
      if (p['isolate']) html += `<br>${escHtml(String(p['isolate']))}`;
      if (p['tier']) html += `<br><span style="opacity:.7">tier ${escHtml(String(p['tier']))} · z${escHtml(String(p['min_zoom']))}–${escHtml(String(p['max_zoom']))}</span>`;
      return html;
    },
  });
}

/** Re-filter features on every zoom so color→microbe→Taq reveal. */
export function bindYellowstoneTaqZoom(map: L.Map): void {
  if (zoomHooked) return;
  zoomHooked = true;
  const sync = (): void => {
    currentZoom = map.getZoom();
    const src = getAllSources()[SOURCE_ID];
    if (!src?.enabled) return;
    src.lastBounds = null;
    void fetchSource(SOURCE_ID);
  };
  map.on('zoomend', sync);
  map.on('moveend', sync);
  sync();
}

/** Fly park → Mushroom Spring and zoom until Taq reveals. */
export async function diveYellowstoneTaq(map: L.Map): Promise<void> {
  const { enableSource } = await import('../datasources.js');
  await enableSource(SOURCE_ID);
  bindYellowstoneTaqZoom(map);
  map.flyTo([YELLOWSTONE_TAQ_FOCUS.lat, YELLOWSTONE_TAQ_FOCUS.lon], YELLOWSTONE_TAQ_FOCUS.zoomPark, {
    duration: 1.2,
  });
  window.setTimeout(() => {
    map.flyTo([YELLOWSTONE_TAQ_FOCUS.lat, YELLOWSTONE_TAQ_FOCUS.lon], YELLOWSTONE_TAQ_FOCUS.zoomFind, {
      duration: 2.4,
    });
  }, 1400);
}

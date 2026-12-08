// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Akida NPU × FootPrint — LOCAL.
 * eastGate AKD1000 scores membrane-probe locality; FootPrint absorbs the plate.
 * Silicon stays on LAN. Water lock: no OSINT seep to provider.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const URLS = [
  '/data/reality/akida-footprint.geojson',
  '/footprint/data/reality/akida-footprint.geojson',
] as const;

export function registerAkidaFootprintSource(): void {
  registerSource({
    id: dataSourceId('akida-footprint'),
    name: 'Akida NPU · membrane score (local)',
    category: 'Local',
    color: hexColorUnchecked('#e74c3c'),
    minZoom: 14,
    fetch: () => loadFeaturesFromUrls(URLS),
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = String(p['colorLock'] ?? '#e74c3c');
      const r = kind === 'akida-npu' ? 10 : 6;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: kind === 'akida-npu' ? 0.95 : 0.75,
        weight: kind === 'akida-npu' ? 3 : 2,
      });
    },
    popupContent: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      let html = `<strong>${escHtml(String(p['name'] ?? 'akida'))}</strong>`;
      if (p['chip']) html += `<div>chip ${escHtml(String(p['chip']))}</div>`;
      if (p['device']) html += `<div>device ${escHtml(String(p['device']))}</div>`;
      if (p['throughput_hz'] != null) {
        html += `<div>burst ${escHtml(String(Math.round(Number(p['throughput_hz']))))} Hz</div>`;
      }
      if (p['p50_us'] != null) html += `<div>p50 ${escHtml(String(p['p50_us']))} µs</div>`;
      if (p['label']) html += `<div>class <b>${escHtml(String(p['label']))}</b></div>`;
      if (p['sw_score'] != null) html += `<div>score ${escHtml(String(p['sw_score']))}</div>`;
      if (p['sw_us'] != null) html += `<div>esn ${escHtml(String(p['sw_us']))} µs</div>`;
      html += `<div class="muted">NPU on eastGate · FootPrint absorbs</div>`;
      return html;
    },
  });
}

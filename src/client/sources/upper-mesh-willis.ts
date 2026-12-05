// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * UPPER mesh — hud.primals.eco + footprint.primals.eco look DOWN.
 * Cloud layer = VPS Willis circle (syd.relay + grey multi-A ring).
 * Public plate · private LAN brains stay OFF this layer.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/upper-mesh-willis.geojson',
  '/footprint/data/reality/upper-mesh-willis.geojson',
  // HUD / eastGate absorb paths
  'https://hud.primals.eco/data/reality/upper-mesh-willis.geojson',
];

function colorFor(kind: string): string {
  switch (kind) {
    case 'upper-anchor':
      return '#7fdbff';
    case 'willis-cloud':
      return '#c39bd3';
    case 'willis-ring':
      return '#e8b4f8';
    case 'upper-uplink':
      return '#58a6ff';
    case 'upper-bond':
      return '#f2c85a';
    default:
      return '#a0b0c8';
  }
}

export function registerUpperMeshWillisSource(): void {
  registerSource({
    id: dataSourceId('upper-mesh-willis'),
    name: 'UPPER mesh · Willis cloud',
    category: 'Global',
    color: hexColorUnchecked('#c39bd3'),
    minZoom: 0,
    surfaces: ['leaflet', 'globe'],
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(kind);
      if (kind === 'willis-ring') {
        return { color: c, weight: 2.5, opacity: 0.75, dashArray: '8 6' };
      }
      if (kind === 'upper-uplink') {
        return { color: c, weight: 2, opacity: 0.85, dashArray: '4 4' };
      }
      if (kind === 'upper-bond') {
        return { color: c, weight: 3, opacity: 0.95 };
      }
      return { color: c, weight: 2, opacity: 0.9 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = colorFor(kind);
      const r = kind === 'upper-anchor' ? 9 : kind === 'willis-cloud' ? 7 : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: '#fff',
        fillColor: c,
        fillOpacity: 0.9,
        weight: 1.5,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'upper'))}</b>`;
      html += `<br><i>UPPER · ${escHtml(String(p['layer'] ?? ''))} · ${escHtml(String(p['role'] ?? ''))}</i>`;
      if (p['ip']) html += `<br>ip ${escHtml(String(p['ip']))}`;
      if (p['rtt_ms'] != null) html += `<br>rtt ${escHtml(String(p['rtt_ms']))} ms`;
      if (p['status']) html += `<br>status ${escHtml(String(p['status']))}`;
      if (p['url']) {
        html += `<br><a href="${escHtml(String(p['url']))}" target="_blank" rel="noopener">open</a>`;
      }
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      html += `<br><span class="muted">cloud = Willis VPS circle</span>`;
      return html;
    },
  });
}

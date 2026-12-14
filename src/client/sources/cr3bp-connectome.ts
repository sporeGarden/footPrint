// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * CR3BP three-body × Drosophila connectome reservoir × NPU seats — LOCAL.
 * Borrowed Costi et al. 2025 path; FootPrint absorbs status plate only
 * (no full graph.graphml in GIS). Water lock: compute stays on nest/NPU.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const URLS = [
  '/data/reality/cr3bp-connectome.geojson',
  '/footprint/data/reality/cr3bp-connectome.geojson',
] as const;

export function registerCr3bpConnectomeSource(): void {
  registerSource({
    id: dataSourceId('cr3bp-connectome'),
    name: 'CR3BP · connectome · NPU (local)',
    category: 'Local',
    color: hexColorUnchecked('#f5c542'),
    minZoom: 12,
    fetch: () => loadFeaturesFromUrls(URLS),
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      const c = String(p['colorLock'] ?? '#f5c542');
      const r = kind === 'cr3bp-task' ? 11 : kind === 'npu-seat' ? 9 : 7;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: kind === 'cr3bp-task' ? 0.95 : 0.8,
        weight: kind === 'cr3bp-task' ? 3 : 2,
      });
    },
    popupContent: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      let html = `<strong>${escHtml(String(p['name'] ?? 'cr3bp'))}</strong>`;
      if (p['seat']) html += `<div>seat ${escHtml(String(p['seat']))}</div>`;
      if (p['device']) html += `<div>device ${escHtml(String(p['device']))}</div>`;
      if (p['role']) html += `<div>${escHtml(String(p['role']))}</div>`;
      if (p['task']) html += `<div>task <b>${escHtml(String(p['task']))}</b></div>`;
      if (p['absorb']) html += `<div>absorb ${escHtml(String(p['absorb']))}</div>`;
      if (p['N_range']) html += `<div>N ${escHtml(String(p['N_range']))}</div>`;
      if (Array.isArray(p['arch'])) {
        html += `<div>arch ${escHtml((p['arch'] as string[]).join(' · '))}</div>`;
      }
      if (Array.isArray(p['horizons'])) {
        html += `<div>horizons ${escHtml((p['horizons'] as number[]).join(','))}</div>`;
      }
      html += `<div class="muted">borrowed · never stolen · NPU + three-body</div>`;
      return html;
    },
  });
}

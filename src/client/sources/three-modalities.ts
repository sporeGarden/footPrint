// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Three Modalities — Wave · Photon · Reaction (sporePrint coGen learner phase).
 * Attention / Curiosity / Interaction · 0 / 1 / null · P-side observables.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/three-modalities.geojson',
  '/footprint/data/reality/three-modalities.geojson',
];

function colorFor(props: Record<string, unknown>): string {
  const kind = String(props['kind'] ?? '');
  if (kind === 'modality-wave') return '#58a6ff';
  if (kind === 'modality-photon') return '#f5c542';
  if (kind === 'modality-reaction') return '#7ee787';
  if (kind === 'modality-core') return '#e6edf3';
  if (kind === 'modality-ray') return '#8b949e';
  return String(props['color'] ?? '#c0c8d4');
}

export function registerThreeModalitiesSource(): void {
  registerSource({
    id: dataSourceId('three-modalities'),
    name: 'Three Modalities · learner (0·1·null)',
    category: 'Global',
    color: hexColorUnchecked('#58a6ff'),
    minZoom: 0,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      return {
        color: c,
        weight: kind === 'modality-ray' ? 1.6 : 2,
        opacity: 0.85,
        fillOpacity: 0.7,
        dashArray: kind === 'modality-ray' ? '5 5' : undefined,
      };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(p);
      const kind = String(p['kind'] ?? '');
      const r = kind === 'modality-core' ? 9 : 6;
      return L.circleMarker(latlng, {
        radius: r,
        color: c,
        fillColor: c,
        fillOpacity: 0.85,
        weight: 1.5,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? p['id'] ?? 'modality'))}</b>`;
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      if (p['modality']) html += `<br><i>${escHtml(String(p['modality']))}</i>`;
      html += `<br><a href="https://protokarya.github.io/sporePrint/cogen/three-modalities/">coGen · three modalities</a>`;
      return html;
    },
  });
}

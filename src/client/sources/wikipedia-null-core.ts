// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wikipedia NULL CORE — names · capitals · cultural heritage · enwiki · t=0.
 *
 * NULL CENTER = Earth's core = Wikipedia null-space (portal at Null Island 0°,0°).
 * Anderson-QS selective permeability + KNN by type/color:
 *   city ⊂ state ⊂ nation ⊂ NULL CENTER — not all at once.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { getAndersonPerm, onAndersonPermChange } from '../anderson-perm.js';
import { getAllSources, registerSource, fetchSource } from '../datasources.js';
import { zoomBand } from '../globe/zoom-bands.js';
import { escHtml } from '../html.js';
import { filterWikiNullPermeable } from '../wiki-null-perm.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';
import type * as Leaflet from 'leaflet';

const LOCAL = [
  '/data/reality/wikipedia-null-core.geojson',
  '/footprint/data/reality/wikipedia-null-core.geojson',
];

const SOURCE_ID = 'wikipedia-null-core';

let cachedAll: GeoJSON.Feature[] | null = null;

function colorFor(wikiClass: string): string {
  switch (wikiClass) {
    case 'null-center':
      return '#ffffff';
    case 'null-trace':
      return 'rgba(195, 155, 211, 0.45)';
    case 'country':
      return '#f2c85a';
    case 'capital':
      return '#e67e22';
    case 'state-capital':
      return '#f5b041';
    case 'city':
      return '#58a6ff';
    case 'heritage':
    case 'unesco-bridge':
      return '#c39bd3';
    case 'mountain':
      return '#a04000';
    case 'continent':
      return '#2ecc71';
    default:
      return '#c0c8d4';
  }
}

async function loadAll(): Promise<GeoJSON.Feature[]> {
  if (cachedAll) return cachedAll;
  cachedAll = await loadFeaturesFromUrls(LOCAL);
  return cachedAll;
}

function currentMember(): 'mercator' | 'globe' | 'solar' | 'galaxy' {
  if (document.body.classList.contains('fp-member-galaxy')) return 'galaxy';
  if (document.body.classList.contains('fp-member-solar')) return 'solar';
  if (document.body.classList.contains('fp-member-globe')) return 'globe';
  return 'mercator';
}

export function registerWikipediaNullCoreSource(): void {
  registerSource({
    id: dataSourceId(SOURCE_ID),
    name: 'Wikipedia NULL CORE · Anderson perm',
    category: 'Global',
    color: hexColorUnchecked('#c39bd3'),
    minZoom: 0,
    fetch: async (bounds) => {
      const all = await loadAll();
      const span = Math.max(
        Math.abs(bounds.getEast() - bounds.getWest()),
        Math.abs(bounds.getNorth() - bounds.getSouth()),
      );
      const z =
        span > 80 ? 3 : span > 25 ? 6 : span > 8 ? 9 : span > 2 ? 12 : 14;
      const band = zoomBand(z, currentMember());
      return filterWikiNullPermeable(all, band, getAndersonPerm());
    },
    style: (feat) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const wc = String(p['wiki_class'] ?? '');
      const c = colorFor(wc);
      if (wc === 'null-trace' || p['kind'] === 'wikipedia-null-trace') {
        return {
          color: '#c39bd3',
          weight: 1.1,
          opacity: 0.35,
          dashArray: '3 6',
          fillOpacity: 0,
        };
      }
      return { color: c, weight: 1.5, opacity: 0.9, fillColor: c, fillOpacity: 0.7 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat?.properties ?? {}) as Record<string, unknown>;
      const wc = String(p['wiki_class'] ?? '');
      const c = colorFor(wc);
      const r =
        wc === 'null-center'
          ? 11
          : wc === 'continent'
            ? 9
            : wc === 'country'
              ? 7
              : wc === 'capital'
                ? 6.5
                : wc === 'state-capital' || wc === 'heritage'
                  ? 5.5
                  : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: wc === 'null-center' ? '#c39bd3' : '#fff',
        fillColor: c,
        fillOpacity: wc === 'null-center' ? 1 : 0.9,
        weight: wc === 'null-center' ? 2.4 : 1.2,
      });
    },
    popupContent: (f) => {
      const p = (f?.properties ?? {}) as Record<string, unknown>;
      const wc = String(p['wiki_class'] ?? '');
      let html = `<b>${escHtml(String(p['name'] ?? 'wiki'))}</b>`;
      if (wc === 'null-center') {
        html += `<br><i>NULL CENTER · Earth core · Wikipedia null-space</i>`;
        html += `<br>${escHtml(String(p['portal'] ?? 'Null Island portal'))}`;
      } else if (wc === 'null-trace') {
        html += `<br><i>TRACE IN → NULL CENTER</i>`;
        if (p['from_class']) html += `<br>${escHtml(String(p['from_class']))}`;
      } else {
        html += `<br><i>NULL CORE · ${escHtml(wc)} · Anderson perm</i>`;
        if (p['country']) html += `<br>${escHtml(String(p['country']))}`;
        if (p['admin']) html += `<br>${escHtml(String(p['admin']))}`;
      }
      if (p['wikipedia']) {
        html += `<br><a href="${escHtml(String(p['wikipedia']))}" target="_blank" rel="noopener">Wikipedia</a>`;
      }
      return html;
    },
  });

  const refetch = (): void => {
    const src = getAllSources()[SOURCE_ID];
    if (src) src.lastBounds = null;
    void fetchSource(SOURCE_ID);
    window.dispatchEvent(new CustomEvent('footprint:layers-changed'));
  };

  onAndersonPermChange(refetch);

  // Zoom band changes → re-permeate (city⊂state⊂nation)
  window.addEventListener('footprint:wiki-null-zoom', refetch as EventListener);
}

/** Call from map zoomend so leaflet plate follows band hierarchy. */
export function bindWikipediaNullCoreZoom(map: Leaflet.Map): void {
  map.on('zoomend moveend', () => {
    window.dispatchEvent(new CustomEvent('footprint:wiki-null-zoom'));
  });
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wikipedia DEEP WELL — expand beyond null-core. Drink · build · water-lock.
 *
 * Null-core = mouth (t=0 hierarchy). Deep-well = ocean of geolocated enwiki.
 * Anderson-QS + KNN keep the globe readable while the well grows forever.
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
  '/data/reality/wikipedia-deep-well.geojson',
  '/footprint/data/reality/wikipedia-deep-well.geojson',
];

const SOURCE_ID = 'wikipedia-deep-well';

let cachedAll: GeoJSON.Feature[] | null = null;

const CLASS_COLOR: Readonly<Record<string, string>> = {
  'deep-well-mouth': '#ffffff',
  country: '#f2c85a',
  capital: '#e67e22',
  'state-capital': '#f5b041',
  city: '#58a6ff',
  'city-mid': '#5dade2',
  'city-small': '#85c1e9',
  town: '#aed6f1',
  village: '#d4e6f1',
  river: '#3498db',
  lake: '#1abc9c',
  island: '#16a085',
  volcano: '#c0392b',
  'mountain-mid': '#a04000',
  mountain: '#a04000',
  archaeological: '#8e44ad',
  battle: '#922b21',
  university: '#2980b9',
  airport: '#7f8c8d',
  museum: '#9b59b6',
  castle: '#6c3483',
  forest: '#196f3d',
  desert: '#d4a574',
  glacier: '#aed6f1',
  sea: '#1a5276',
  bay: '#2471a3',
  waterfall: '#5dade2',
  cave: '#566573',
  dam: '#5d6d7e',
  bridge: '#b7950b',
  port: '#1a5276',
  'railway-station': '#85929e',
  library: '#5b2c6f',
  hospital: '#e74c3c',
  temple: '#f39c12',
  church: '#d5dbdb',
  mosque: '#27ae60',
  synagogue: '#5499c7',
  park: '#2ecc71',
  'nature-reserve': '#1e8449',
  crater: '#7b241c',
  mine: '#784212',
  'power-station': '#f1c40f',
  stadium: '#148f77',
  lighthouse: '#f7dc6f',
  peninsula: '#48c9b0',
  canal: '#3498db',
  shipwreck: '#5d6d7e',
  'human-ages-bridge': '#e67e22',
  heritage: '#c39bd3',
  'unesco-bridge': '#c39bd3',
  continent: '#2ecc71',
  'null-center': '#ffffff',
};

function colorFor(wikiClass: string): string {
  return CLASS_COLOR[wikiClass] ?? '#c0c8d4';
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

export function registerWikipediaDeepWellSource(): void {
  registerSource({
    id: dataSourceId(SOURCE_ID),
    name: 'Wikipedia DEEP WELL · drink',
    category: 'OSINT',
    color: hexColorUnchecked('#8e44ad'),
    minZoom: 0,
    fetch: async (bounds) => {
      const all = await loadAll();
      const span = Math.max(
        Math.abs(bounds.getEast() - bounds.getWest()),
        Math.abs(bounds.getNorth() - bounds.getSouth()),
      );
      const z =
        span > 80
          ? 2
          : span > 40
            ? 3
            : span > 20
              ? 4
              : span > 10
                ? 5
                : span > 5
                  ? 7
                  : span > 2
                    ? 9
                    : 12;
      const band = zoomBand(z, currentMember());
      return filterWikiNullPermeable(all, band, getAndersonPerm());
    },
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const c = colorFor(String(p['wiki_class'] ?? ''));
      return { color: c, weight: 1, opacity: 0.55, fillColor: c, fillOpacity: 0.35 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const wc = String(p['wiki_class'] ?? '');
      const featured = Boolean(p['featured']);
      const c = colorFor(wc);
      const r =
        wc === 'deep-well-mouth' || featured
          ? 9
          : wc === 'country' || wc === 'capital' || wc === 'human-ages-bridge'
            ? 6
            : wc.startsWith('city')
              ? 4
              : 3;
      return L.circleMarker(latlng, {
        radius: r,
        color: featured || wc === 'deep-well-mouth' ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: 0.85,
        weight: featured || wc === 'deep-well-mouth' ? 2 : 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'wiki'))}</b>`;
      if (p['wiki_class']) html += `<br>class <b>${escHtml(String(p['wiki_class']))}</b>`;
      if (p['qid']) html += `<br>${escHtml(String(p['qid']))}`;
      if (p['population'] != null) html += `<br>pop ${escHtml(String(p['population']))}`;
      if (p['elev_m'] != null) html += `<br>${escHtml(String(p['elev_m']))} m`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      if (p['wikipedia']) {
        html += `<br><a href="${escHtml(String(p['wikipedia']))}" target="_blank" rel="noopener">Wikipedia</a>`;
      }
      return html;
    },
  });
}

/** Re-fetch when Anderson perm flips so the well re-filters. */
export function bindWikipediaDeepWellZoom(map: Leaflet.Map): void {
  const refresh = () => {
    const src = getAllSources().find((s) => String(s.id) === SOURCE_ID);
    if (!src) return;
    void fetchSource(src.id, map.getBounds());
  };
  onAndersonPermChange(refresh);
  map.on('zoomend moveend', refresh);
}

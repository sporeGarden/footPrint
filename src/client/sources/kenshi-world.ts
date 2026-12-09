// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Kenshi world plate on FootPrint — ON GANYMEDE (Jupiter III).
 * Law: Egg→♃ inverted tide — ocean at Jupiter tip (Atlantis under). Kenshi ≈20% revealed seafloor.
 * Day/night from the Sun via orbit (~7.155d). Sky "planets" = other Jovian moons.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';

/** Cache-bust after ocean-blue remap (green water → blue). */
const BIOME_URLS = [
  '/data/game/biomemap.png?v=ocean-blue',
  '/footprint/data/game/biomemap.png?v=ocean-blue',
];
const GEO_URLS = ['/data/reality/kenshi-world.geojson', '/footprint/data/reality/kenshi-world.geojson'];

async function loadFeaturesFromUrls(urls: readonly string[]): Promise<readonly GeoJSON.Feature[]> {
  for (const url of urls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      const doc = (await r.json()) as GeoJSON.FeatureCollection;
      if (doc?.type === 'FeatureCollection' && Array.isArray(doc.features)) {
        return doc.features;
      }
    } catch {
      /* next */
    }
  }
  return [];
}

/**
 * Ganymede geosync seat (Wikipedia a = 0.00716 AU).
 * Flatland pad = Jupiter-facing day/dark plate LOCKED to that seat — only shown on dive zoom.
 */
export const GANYMEDE_GEOSYNC = { lon: 180.0, lat: 30.0, a_au: 0.00716 } as const;
/** Jupiter-facing Kenshi plate — west of geosync seat (toward ♃ at 166°). */
const BOUNDS = L.latLngBounds(L.latLng(25.5, 171.0), L.latLng(34.5, 179.5));
const GLOBE_BOUNDS = L.latLngBounds(L.latLng(20.0, 161.0), L.latLng(40.0, 189.0));
/** Dive zoom where Flatland may unseal from geosync pin. */
export const KENSHI_DIVE_ZOOM = 6;

let biomeOverlay: L.ImageOverlay | null = null;
let hostMap: L.Map | null = null;
let geosyncWired = false;

/** Used by kenshi-gate / disableSource to tear down biomemap with the vector layer. */
export function detachKenshiBiomeOverlay(): void {
  if (hostMap && biomeOverlay && hostMap.hasLayer(biomeOverlay)) {
    hostMap.removeLayer(biomeOverlay);
  }
  biomeOverlay = null;
}

/** True when Flatland may show — never at orrery overview (Kenshi = pin on geosync ring). */
export function kenshiSurfaceUnlocked(map?: L.Map | null): boolean {
  if (typeof document !== 'undefined' && document.body.classList.contains('jovian-orrery')) {
    return false;
  }
  const m = map ?? hostMap;
  if (!m) return false;
  return m.getZoom() >= KENSHI_DIVE_ZOOM;
}

/** Keep biomemap glued to geosync law: hidden on orrery, visible only on dive. */
export function syncKenshiGeosyncOverlay(map?: L.Map | null): void {
  const m = map ?? hostMap;
  if (!m || !biomeOverlay) return;
  const show = kenshiSurfaceUnlocked(m);
  if (show) {
    if (!m.hasLayer(biomeOverlay)) biomeOverlay.addTo(m);
    const el = (biomeOverlay as L.ImageOverlay & { getElement?: () => HTMLElement | undefined }).getElement?.();
    if (el) {
      el.style.visibility = '';
      el.style.opacity = '';
    }
  } else if (m.hasLayer(biomeOverlay)) {
    m.removeLayer(biomeOverlay);
  }
}

async function resolveBiomeUrl(): Promise<string | null> {
  for (const url of BIOME_URLS) {
    try {
      const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (r.ok) return url;
    } catch {
      /* next */
    }
  }
  // HEAD may fail on some static servers — try GET probe via Image
  return BIOME_URLS[0] ?? null;
}

export function attachKenshiWorldMap(map: L.Map): void {
  hostMap = map;
  if (geosyncWired) return;
  geosyncWired = true;
  const tick = () => syncKenshiGeosyncOverlay(map);
  map.on('zoomend moveend', tick);
  // class toggles (jovian-orrery) happen outside Leaflet events
  window.setInterval(tick, 800);
}

async function ensureBiomeOverlay(): Promise<void> {
  if (!hostMap || biomeOverlay) return;
  const url = await resolveBiomeUrl();
  if (!url) return;
  biomeOverlay = L.imageOverlay(url, BOUNDS, {
    opacity: 0.96,
    interactive: false,
    className: 'kenshi-biomemap-overlay',
    zIndex: 250,
  });
}

export function registerKenshiWorldSource(): void {
  registerSource({
    id: dataSourceId('kenshi-world'),
    name: 'Kenshi · Ganymede (Jupiter III)',
    category: 'Game',
    color: hexColorUnchecked('#f2c85a'),
    minZoom: 2,
    fetch: async () => {
      await ensureBiomeOverlay();
      syncKenshiGeosyncOverlay(hostMap);
      const feats = await loadFeaturesFromUrls(GEO_URLS);
      // Orrery: only keep geosync pin + moon sky — strip sprawling surface polygons
      if (!kenshiSurfaceUnlocked(hostMap)) {
        return feats.filter((f) => {
          const kind = String((f.properties as Record<string, unknown> | null)?.['kind'] ?? '');
          return (
            kind === 'tidal-lock' ||
            kind === 'kenshi-moon' ||
            kind === 'sky-moon' ||
            kind === 'ganymede-globe' ||
            kind === 'dark-ocean'
          );
        });
      }
      return feats;
    },
    style: (feat) => {
      const kind = String((feat.properties as Record<string, unknown> | null)?.['kind'] ?? '');
      if (kind === 'ganymede-globe' || kind === 'dark-ocean') {
        // True 3D Ganymede ellipsoid owns this seat — no flat ring / blue square
        return { color: '#000000', weight: 0, opacity: 0, fillOpacity: 0 };
      }
      if (kind === 'kenshi-world-bounds') {
        // Hidden at orrery — Flatland pad must not float off geosync ring
        if (!kenshiSurfaceUnlocked(hostMap)) {
          return { color: '#000000', weight: 0, opacity: 0, fillOpacity: 0 };
        }
        return { color: '#c4a35a', weight: 2, opacity: 0.75, fillOpacity: 0.03, dashArray: '8 4' };
      }
      if (kind === 'kenshi-route') {
        return { color: '#f2d48a', weight: 2, opacity: 0.9, dashArray: '4 6' };
      }
      if (kind === 'tidal-lock') {
        return { color: '#ff6b4a', weight: 2, opacity: 0.95, dashArray: '6 4' };
      }
      if (kind === 'kenshi-zone') {
        return { color: '#6a8a6a', weight: 1, opacity: 0.35, fillOpacity: 0.04, dashArray: '2 4' };
      }
      return { color: '#c4a35a', weight: 1, opacity: 0.6, fillOpacity: 0.1 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const kind = String(p['kind'] ?? '');
      if (kind === 'kenshi-zone') {
        return L.circleMarker(latlng, {
          radius: 4,
          color: '#7a9a7a',
          fillColor: '#2a4a2a',
          fillOpacity: 0.45,
          weight: 1,
        });
      }
      if (kind === 'kenshi-faction') {
        return L.circleMarker(latlng, {
          radius: 7,
          color: '#8ab4ff',
          fillColor: '#3a6fd8',
          fillOpacity: 0.85,
          weight: 2,
        });
      }
      if (kind === 'tidal-lock' || kind === 'kenshi-moon') {
        return L.circleMarker(latlng, {
          radius: kind === 'tidal-lock' ? 9 : 8,
          color: kind === 'tidal-lock' ? '#ff6b4a' : '#f2c85a',
          fillColor: kind === 'tidal-lock' ? '#ff6b4a' : '#f2c85a',
          fillOpacity: 0.95,
          weight: 2,
        });
      }
      if (kind === 'sky-moon') {
        return L.circleMarker(latlng, {
          radius: 6,
          color: '#c8d4e8',
          fillColor: String(p['name']) === 'Callisto' ? '#a8c0e0' : '#c8d4e8',
          fillOpacity: 0.92,
          weight: 2,
        });
      }
      if (kind === 'kenshi-camera') {
        return L.circleMarker(latlng, {
          radius: 8,
          color: '#ff6b4a',
          fillColor: '#ff6b4a',
          fillOpacity: 0.95,
          weight: 2,
        });
      }
      const life = String(p['life'] ?? '');
      if (life === 'beast' || kind === 'kenshi-beast') {
        return L.circleMarker(latlng, {
          radius: 5,
          color: '#7ecf8a',
          fillColor: '#3d8b4f',
          fillOpacity: 0.9,
          weight: 1,
        });
      }
      if (life === 'squad' || kind === 'kenshi-squad') {
        return L.circleMarker(latlng, {
          radius: 5,
          color: '#ff8ec8',
          fillColor: '#e04898',
          fillOpacity: 0.9,
          weight: 1,
        });
      }
      if (life === 'faction' || kind === 'kenshi-faction' || kind === 'kenshi-faction-heat') {
        return L.circleMarker(latlng, {
          radius: 5,
          color: '#8ab4ff',
          fillColor: '#3a6fd8',
          fillOpacity: 0.9,
          weight: 1,
        });
      }
      if (kind === 'kenshi-locale') {
        return L.circleMarker(latlng, {
          radius: 3,
          color: '#f2d48a88',
          fillColor: '#8b6914',
          fillOpacity: 0.55,
          weight: 1,
        });
      }
      const major =
        String(p['town_kind'] ?? '') === 'major' ||
        ['The Hub', 'Squin', 'Rebirth', 'Blister Hill', 'Heft', 'Shark', 'Mongrel'].includes(
          String(p['name'] ?? ''),
        );
      return L.circleMarker(latlng, {
        radius: major ? 6 : 4,
        color: '#f2d48a',
        fillColor: String(p['name']) === 'Rebirth' ? '#e8b86d' : major ? '#c4a35a' : '#8b6914',
        fillOpacity: 0.9,
        weight: 1,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      let html = `<b>${escHtml(String(p['name'] ?? 'kenshi'))}</b>`;
      if (p['faction']) html += `<br>${escHtml(String(p['faction']))}`;
      if (p['region']) html += `<br>region: ${escHtml(String(p['region']))}`;
      if (p['life']) html += `<br>life: ${escHtml(String(p['life']))}`;
      if (p['blurb']) html += `<br>${escHtml(String(p['blurb']))}`;
      if (p['designation']) html += `<br>${escHtml(String(p['designation']))}`;
      if (p['note']) html += `<br>${escHtml(String(p['note']))}`;
      if (p['zx'] != null) html += `<br>zone ${escHtml(String(p['zx']))},${escHtml(String(p['zy']))}`;
      if (p['celestial_anchor']) {
        html += `<br>sky anchor: ${escHtml(String(p['celestial_name'] ?? p['celestial_anchor']))}`;
        if (p['celestial_au'] != null) html += ` · ${escHtml(String(p['celestial_au']))} AU`;
      }
      if (p['wiki']) {
        html += `<br><a href="${escHtml(String(p['wiki']))}" target="_blank" rel="noopener">Kenshi Wiki</a>`;
      }
      if (p['kind'] === 'kenshi-camera') html += `<br><i>last play camera (planner live)</i>`;
      if (p['kind'] === 'dark-ocean') html += `<br><i>ocean face · points at Jupiter</i>`;
      if (p['kind'] === 'sky-moon') html += `<br><i>in Kenshi sky from Ganymede</i>`;
      html += `<br><i>revealed seafloor (~20% globe) · tip ocean→♃ / Atlantis · day via orbit</i>`;
      return html;
    },
  });
}

/** Exposed for gate / solar dive — full globe pad. */
export function kenshiGlobeBounds(): L.LatLngBounds {
  return GLOBE_BOUNDS;
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Kenshi.Reborn seat — SEPARATE map in the Jupiter orrery (Ganymede).
 * Law: NOT an Earth overlay. No Esri/OSM. No Earth mesh/continents.
 * Day face = Kenshi biomemap · dark ocean → Jupiter · sky = Callisto+siblings.
 */
import type * as L from 'leaflet';
import { disableSource, enableSource } from './datasources.js';
import { focusKenshiFlatland, KENSHI_FLATLAND, mountKenshiDual } from './kenshi-dual.js';
import {
  GANYMEDE_GEOSYNC,
  kenshiGlobeBounds,
  syncKenshiGeosyncOverlay,
} from './sources/kenshi-world.js';

/** Day-face pad (Leaflet-safe) = Flatland Mercator — sole shared-field plate. */
export const KENSHI_DAY: L.LatLngBoundsLiteral = KENSHI_FLATLAND;
/** Camera hard-lock rim (tight Ganymede dive). */
export const KENSHI_GLOBE: L.LatLngBoundsLiteral = [
  [20.0, 161.0],
  [40.0, 189.0],
];
/** Jupiter-centered orrery — all moons on real-AU rings (Himalia log-compressed). */
export const JOVIAN_ORRERY: L.LatLngBoundsLiteral = [
  [-1.314, 134.686],
  [61.314, 197.314],
];
/** Map origin is ALWAYS Jupiter — zoom scales around this seat. */
export const JUPITER_ORIGIN: L.LatLngTuple = [30.0, 166.0];

const EARTH_SOURCES = [
  'eastgate-mesh',
  'mi-cad',
  'us-national-parks',
  'bering-ice-bridge',
  'human-diaspora',
  'human-satellites',
  'admin-nations',
  'admin-us-states',
  'water-flow',
  'depth-height',
  'body-knn',
  'solar-system-local',
  'solar-moons', // Earth-cross-anchor Luna plate — not Kenshi sky
  'osm-buildings',
  'osm-power',
  'osm-pipelines',
  'osm-fences',
  'osm-water',
  'parcels',
  'fema',
  'zoning',
  'usgs',
  'soils',
  'mi-roads',
  'mi-framework',
] as const;

export function isKenshiSeat(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    const moon = (q.get('moon') || location.hash.replace('#', '')).toLowerCase();
    if (
      moon.includes('ganymede') ||
      moon.includes('kenshi') ||
      moon.includes('jupiter') ||
      moon.includes('orrery') ||
      moon === 'system'
    ) {
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

/** Jupiter-centered overview (not Flatland dive). */
export function isJovianOverviewSeat(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    const moon = (q.get('moon') || location.hash.replace('#', '')).toLowerCase();
    return moon.includes('jupiter') || moon.includes('orrery') || moon === 'system';
  } catch {
    return false;
  }
}

export function isTrueLocalOffline(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    return q.get('offline') === '1' || q.get('trueLocal') === '1';
  } catch {
    return false;
  }
}

function stripEarthTiles(map: L.Map): void {
  map.eachLayer((layer) => {
    const any = layer as L.Layer & { _url?: string; options?: { attribution?: string } };
    const url = typeof any._url === 'string' ? any._url : '';
    const attr = String(any.options?.attribution ?? '');
    if (
      /arcgisonline|openstreetmap|tile\.|basemap|server\.arcgisonline|googleapis|mapbox/i.test(url) ||
      /Esri|OpenStreetMap/i.test(attr)
    ) {
      map.removeLayer(layer);
    }
  });
}

function muteEarthSources(): void {
  for (const id of EARTH_SOURCES) {
    try {
      disableSource(id);
    } catch {
      /* optional / not registered */
    }
  }
}

function lockCameraFlatland(map: L.Map): void {
  const globe = kenshiGlobeBounds();
  map.setMaxBounds(globe.pad(0.05));
  map.setMinZoom(4);
  // Field = Flatland only; Globe is PIP / stage — not a second plate beside it
  map.fitBounds(KENSHI_FLATLAND as L.LatLngBoundsExpression, {
    padding: [36, 36],
    maxZoom: 8,
    animate: false,
  });
}

/**
 * Spatial ORIGIN = Jupiter (orbits / AU rings / spokes).
 * Camera stays free — do NOT pin the view to ♃.
 */
export function pinOriginToJupiter(map: L.Map, zoom?: number): void {
  // Convenience only: jump view to overview. Callers that need free roam skip this.
  if (zoom != null) map.setView(JUPITER_ORIGIN, zoom, { animate: false });
}

function lockCameraOrrery(map: L.Map, refit = true): void {
  document.body.classList.add('jovian-orrery');
  map.setMaxBounds(JOVIAN_ORRERY as L.LatLngBoundsExpression);
  map.setMinZoom(3);
  // Camera free. Math origin = Jupiter (see jovian-solar orbit clock).
  map.dragging?.enable();
  map.boxZoom?.enable();
  map.keyboard?.enable();
  if (refit) {
    map.setView(JUPITER_ORIGIN, Math.min(Math.max(map.getZoom(), 3), 5), { animate: false });
  }
  syncKenshiGeosyncOverlay(map);
}

/** After sources register — isolate Kenshi.Reborn from Earth entirely. */
export async function seatKenshiReborn(map: L.Map): Promise<void> {
  if (!isKenshiSeat()) return;

  const overview = isJovianOverviewSeat();
  document.body.classList.add('kenshi-seat', 'kenshi-orrery-only', 'kenshi-dual');
  if (overview) document.body.classList.add('jovian-orrery');
  document.documentElement.style.setProperty('--fp-map-void', '#050a14');
  map.getContainer().style.background = '#050a14';

  // Hide layer-control basemap switcher that offers Earth Satellite
  document.querySelectorAll('.leaflet-control-layers').forEach((el) => {
    (el as HTMLElement).style.display = 'none';
  });

  stripEarthTiles(map);
  muteEarthSources();

  void enableSource('jovian-system');
  void enableSource('kenshi-plate');
  await enableSource('kenshi-world');
  if (overview) {
    // Orrery: Kenshi = Ganymede geosync pin only — no Flatland sprawl / tri spokes
    try {
      disableSource('kenshi-celestial-tri');
    } catch {
      /* ok */
    }
  } else {
    void enableSource('kenshi-celestial-tri');
  }

  // PIP: Flatland primary in field · Globe corner mini (swap vice versa)
  await mountKenshiDual(map);
  if (overview) {
    lockCameraOrrery(map, true);
  } else {
    lockCameraFlatland(map);
    focusKenshiFlatland(map);
  }

  const harden = () => {
    stripEarthTiles(map);
    muteEarthSources();
    void enableSource('jovian-system');
    const orrery = document.body.classList.contains('jovian-orrery');
    const c = map.getCenter();
    if (orrery) {
      void enableSource('kenshi-world');
      try {
        disableSource('kenshi-celestial-tri');
      } catch {
        /* ok */
      }
      if (map.getZoom() < 3) map.setZoom(3, { animate: false });
      // Soft pad clamp only — camera free; origin stays Jupiter in orbit math
      if (c.lng < 130 || c.lng > 205 || c.lat < -8 || c.lat > 68) {
        map.panInsideBounds(JOVIAN_ORRERY as L.LatLngBoundsExpression, { animate: false });
      }
      lockCameraOrrery(map, false);
    } else {
      void enableSource('kenshi-world');
      void enableSource('kenshi-celestial-tri');
      if (c.lng < 155 || c.lng > 195 || c.lat < 15 || c.lat > 45 || map.getZoom() < 4) {
        lockCameraFlatland(map);
      }
      // Dive near geosync seat → keep Flatland glued to Ganymede
      const dLon = Math.abs(c.lng - GANYMEDE_GEOSYNC.lon);
      const dLat = Math.abs(c.lat - GANYMEDE_GEOSYNC.lat);
      if (dLon > 12 || dLat > 10) {
        map.panTo([GANYMEDE_GEOSYNC.lat, GANYMEDE_GEOSYNC.lon], { animate: false });
      }
    }
    syncKenshiGeosyncOverlay(map);
  };

  harden();
  setTimeout(harden, 300);
  setTimeout(harden, 900);
  setTimeout(harden, 2000);
  setTimeout(harden, 4000);

  map.on('baselayerchange', () => {
    stripEarthTiles(map);
  });
  map.on('zoomend moveend', harden);

  // Keep hardening while seated (Earth loaders race in late)
  const pulse = window.setInterval(() => {
    if (!isKenshiSeat()) {
      window.clearInterval(pulse);
      return;
    }
    harden();
  }, 2500);

  const logo = document.querySelector('.logo');
  if (logo) {
    logo.textContent = overview
      ? 'Jupiter · moons on real-AU rings'
      : 'Kenshi · egg→♃ · revealed seafloor';
  }
  const picker = document.getElementById('location-picker');
  if (picker instanceof HTMLSelectElement) {
    const opt = [...picker.options].find((o) => o.value === 'ganymede-kenshi');
    if (opt) picker.value = 'ganymede-kenshi';
  }

  // Drop Earth geocoder affordance — this seat is orrery-only
  const geo = document.getElementById('geocoder-input');
  if (geo instanceof HTMLInputElement) {
    geo.placeholder = overview ? 'Jovian moon / seat…' : 'Kenshi locale / town…';
    geo.disabled = true;
    geo.title = overview
      ? 'Earth geocoder off — Jupiter orrery seat'
      : 'Earth geocoder off — Kenshi is a separate Ganymede plate';
  }

  location.hash = overview ? 'jupiter-system' : 'ganymede-kenshi';
}

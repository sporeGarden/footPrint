// SPDX-License-Identifier: AGPL-3.0-or-later
import * as L from 'leaflet';
import type { NominatimResult } from '../types/nominatim.js';
import {
  GEOCODER_ZOOM,
  GEOCODER_ERROR_FLASH_MS,
  MAP_MAX_ZOOM,
  MAP_MAX_NATIVE_SAT,
  MAP_MAX_NATIVE_STREET,
} from '../constants.js';
import { endpointKey, getEndpoint, getKnownLocations, resolveMapViewDefaults } from '../core/manifest.js';
import { proxyGet } from './api.js';
import { lockLocalHome, reorientNorthUp } from './orient-screen.js';

let map: L.Map;

const tileLayers = {
  satellite: L.tileLayer(getEndpoint(endpointKey('basemap-satellite')), {
    attribution: 'Tiles &copy; Esri',
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: MAP_MAX_NATIVE_SAT,
    detectRetina: true,
  }),
  /** Higher-detail Esri Clarity where available — zoom all the way in. */
  satelliteHd: L.tileLayer(getEndpoint(endpointKey('basemap-satellite-hd')), {
    attribution: 'Clarity &copy; Esri',
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: MAP_MAX_NATIVE_SAT,
    detectRetina: true,
  }),
  street: L.tileLayer(getEndpoint(endpointKey('basemap-street')), {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: MAP_MAX_NATIVE_STREET,
    detectRetina: true,
  }),
  labels: L.tileLayer(getEndpoint(endpointKey('basemap-labels')), {
    attribution: 'Labels &copy; Esri',
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: MAP_MAX_NATIVE_SAT,
    opacity: 0.7,
  }),
} as const;

export function initMap(): L.Map {
  const startLocation = resolveStartLocation();

  map = L.map('map', {
    center: [...startLocation.center] as L.LatLngTuple,
    zoom: startLocation.zoom,
    maxZoom: MAP_MAX_ZOOM,
    zoomControl: true,
    layers: [tileLayers.satelliteHd],
  });

  const baseLayers: Record<string, L.TileLayer> = {
    'Satellite HD': tileLayers.satelliteHd,
    Satellite: tileLayers.satellite,
    Street: tileLayers.street,
  };
  const overlays: Record<string, L.TileLayer> = {
    'Road Labels': tileLayers.labels,
  };
  L.control.layers(baseLayers, overlays, { position: 'topright' }).addTo(map);

  initGeocoder();
  initLocationPicker();
  // Local/Hyper packs wake the map after globe hid it at 2×2 off-stage
  window.addEventListener('footprint:map-wake', () => {
    map.invalidateSize({ animate: false });
  });
  return map;
}

function resolveStartLocation(): { center: readonly [number, number]; zoom: number } {
  const hash = location.hash.replace('#', '');
  if (hash) {
    const loc = getKnownLocations().find((l) => l.id === hash);
    if (loc) return loc;
  }
  return resolveMapViewDefaults();
}

function initLocationPicker(): void {
  const picker = document.getElementById('location-picker');
  if (!(picker instanceof HTMLSelectElement)) return;

  for (const loc of getKnownLocations()) {
    const opt = document.createElement('option');
    opt.value = loc.id;
    opt.textContent = `${loc.name} — ${loc.description}`;
    opt.title = loc.description;
    picker.appendChild(opt);
  }

  picker.addEventListener('change', () => {
    const loc = getKnownLocations().find((l) => l.id === picker.value);
    if (loc) {
      location.hash = loc.id;
      picker.value = '';
      // Finding a local home reorients screen (N up). MSU is first local home.
      lockLocalHome(loc.name, map, [...loc.center] as L.LatLngTuple, loc.zoom);
      window.dispatchEvent(new CustomEvent('footprint:home-found', { detail: { name: loc.name, id: loc.id } }));
      if (loc.id === 'yellowstone-taq' || loc.id === 'yellowstone' || loc.id === 'old-faithful') {
        void import('./sources/yellowstone-taq.js').then(async ({ diveYellowstoneTaq, bindYellowstoneTaqZoom }) => {
          bindYellowstoneTaqZoom(map);
          const { enableSource } = await import('./datasources.js');
          await enableSource('yellowstone-taq');
          if (loc.id === 'yellowstone-taq') await diveYellowstoneTaq(map);
        });
      }
    }
  });

  window.addEventListener('hashchange', () => {
    const hash = location.hash.replace('#', '');
    const loc = getKnownLocations().find((l) => l.id === hash);
    if (loc) {
      lockLocalHome(loc.name, map, [...loc.center] as L.LatLngTuple, loc.zoom);
    }
  });
}

function initGeocoder(): void {
  const inputEl = document.getElementById('geocoder-input');
  const btn = document.getElementById('geocoder-btn');
  if (!(inputEl instanceof HTMLInputElement) || !btn) return;
  const input = inputEl;

  async function doSearch(): Promise<void> {
    if (!input) return;
    const q = input.value.trim();
    if (!q) return;

    try {
      const results = await proxyGet<readonly NominatimResult[]>(
        `${getEndpoint(endpointKey('nominatim'))}?format=json&q=${encodeURIComponent(q)}&limit=1`,
      );
      if (results.length > 0) {
        const first = results[0];
        if (first) {
          lockLocalHome(
            first.display_name?.split(',')[0]?.trim() || 'search',
            map,
            [parseFloat(first.lat), parseFloat(first.lon)],
            GEOCODER_ZOOM,
          );
          reorientNorthUp(first.display_name?.split(',')[0]?.trim() || 'search');
          input.value = first.display_name;
        }
      } else {
        input.style.borderColor = '#c0392b';
        setTimeout(() => {
          input.style.borderColor = '';
        }, GEOCODER_ERROR_FLASH_MS);
      }
    } catch {
      console.error('Geocoder request failed');
    }
  }

  btn.addEventListener('click', () => {
    void doSearch();
  });
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') void doSearch();
  });
}

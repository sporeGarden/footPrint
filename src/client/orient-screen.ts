// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Screen orientation — GLOBE + MAP first, then Polaris as FAR NORTH STAR.
 *
 * Load: geographic NORTH sits at the UPPER-RIGHT corner of the screen (45° CW).
 * Find local home (MSU first) → reorient; Polaris remains the far-sky north.
 * Upper-LEFT dock = directionality HUD.
 */
import type * as L from 'leaflet';
import './orient-screen.css';

/** Load bearing: north toward upper-right (clockwise from screen-up). */
export const LOAD_NORTH_BEARING_DEG = 45;
/** After home lock — classic north-up. */
export const HOME_NORTH_BEARING_DEG = 0;

export type OrientMode = 'load' | 'home' | 'custom';

type OrientState = {
  bearingDeg: number;
  mode: OrientMode;
  homeName: string | null;
};

let mapRef: L.Map | null = null;
let state: OrientState = {
  bearingDeg: LOAD_NORTH_BEARING_DEG,
  mode: 'load',
  homeName: null,
};

function applyCssBearing(deg: number): void {
  const root = document.documentElement;
  root.style.setProperty('--fp-map-bearing', `${String(deg)}deg`);
  root.dataset['fpOrient'] = state.mode;
  document.body.classList.toggle('fp-orient-load', state.mode === 'load');
  document.body.classList.toggle('fp-orient-home', state.mode === 'home');
}

function syncHud(): void {
  let dock = document.getElementById('fp-orient-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'fp-orient-dock';
    dock.innerHTML =
      `<button type="button" id="fp-orient-n" class="fp-orient-n" title="Reorient · North up">N</button>` +
      `<div class="fp-orient-meta">` +
      `<div class="fp-orient-title">DIRECTION</div>` +
      `<div class="fp-orient-line" id="fp-orient-line">GLOBE · MAP</div>` +
      `<div class="fp-orient-polaris" id="fp-orient-polaris">★ POLARIS · far N</div>` +
      `<div class="fp-orient-home" id="fp-orient-home">home · MSU first</div>` +
      `</div>`;
    document.body.appendChild(dock);
    dock.querySelector('#fp-orient-n')?.addEventListener('click', () => {
      reorientNorthUp('manual');
    });
  }
  const nBtn = dock.querySelector('#fp-orient-n');
  if (nBtn instanceof HTMLElement) {
    nBtn.style.transform = `rotate(${String(-state.bearingDeg)}deg)`;
    nBtn.dataset['bearing'] = String(state.bearingDeg);
  }
  const line = document.getElementById('fp-orient-line');
  if (line) {
    line.textContent =
      state.mode === 'load'
        ? `N → upper-right · ${String(state.bearingDeg)}°`
        : state.mode === 'home'
          ? `N UP · ${state.homeName ?? 'home'}`
          : `bearing ${String(state.bearingDeg)}°`;
  }
  const home = document.getElementById('fp-orient-home');
  if (home) {
    home.textContent = state.homeName
      ? `home · ${state.homeName}`
      : 'home · find MSU / yours → reorient';
  }
}

export function getMapBearingDeg(): number {
  return state.bearingDeg;
}

export function setMapBearing(deg: number, mode: OrientMode = 'custom'): void {
  state = { ...state, bearingDeg: ((deg % 360) + 360) % 360, mode };
  applyCssBearing(state.bearingDeg);
  syncHud();
  window.dispatchEvent(
    new CustomEvent('footprint:orient-changed', { detail: { ...state } }),
  );
  mapRef?.invalidateSize({ animate: false });
}

/** Load posture — north at UPPER-RIGHT. */
export function applyLoadOrientation(): void {
  state = { bearingDeg: LOAD_NORTH_BEARING_DEG, mode: 'load', homeName: state.homeName };
  applyCssBearing(state.bearingDeg);
  syncHud();
}

/** After user finds local home — reorient screen north-up. */
export function reorientNorthUp(homeName = 'home'): void {
  state = {
    bearingDeg: HOME_NORTH_BEARING_DEG,
    mode: 'home',
    homeName: homeName === 'manual' ? state.homeName : homeName,
  };
  applyCssBearing(state.bearingDeg);
  syncHud();
  window.dispatchEvent(
    new CustomEvent('footprint:orient-changed', { detail: { ...state } }),
  );
  mapRef?.invalidateSize({ animate: false });
}

/** Lock a local home (MSU first) and reorient. */
export function lockLocalHome(name: string, map: L.Map, center: L.LatLngExpression, zoom: number): void {
  map.setView(center, zoom, { animate: true });
  reorientNorthUp(name);
}

export function initOrientScreen(map: L.Map): void {
  mapRef = map;
  applyLoadOrientation();
  // Location picker / geocode / Local pack → reorient north-up (Polaris = far N)
  window.addEventListener('footprint:home-found', ((e: CustomEvent<{ name?: string }>) => {
    reorientNorthUp(e.detail?.name ?? 'home');
  }) as EventListener);
  window.addEventListener('footprint:fly-home', ((e: CustomEvent<{
    center: readonly [number, number];
    zoom: number;
    name: string;
  }>) => {
    const d = e.detail;
    if (!d) return;
    lockLocalHome(d.name, map, [d.center[0], d.center[1]], d.zoom);
  }) as EventListener);
}

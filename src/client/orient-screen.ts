// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ONE NORTH — unify MAP · GLOBE · ORRERY · eyes into a single geographic N = screen UP.
 * Polaris = far-sky ray along that same NORTH (not a second north).
 * MAG = dipole cant annotation only. Pi-eyes look; they do not redefine N.
 */
import type * as L from 'leaflet';
import { ONE_NORTH, northLawLine } from './shared-north.js';
import './orient-screen.css';

/** ONE NORTH — screen UP. Was 45° load cant; that was the wrong way. */
export const SHARED_NORTH_BEARING_DEG = ONE_NORTH.bearingDeg;
/** @deprecated use SHARED_NORTH_BEARING_DEG */
export const LOAD_NORTH_BEARING_DEG = SHARED_NORTH_BEARING_DEG;
/** @deprecated use SHARED_NORTH_BEARING_DEG */
export const HOME_NORTH_BEARING_DEG = SHARED_NORTH_BEARING_DEG;

export type OrientMode = 'shared' | 'home' | 'custom';

type OrientState = {
  bearingDeg: number;
  mode: OrientMode;
  homeName: string | null;
};

let mapRef: L.Map | null = null;
let state: OrientState = {
  bearingDeg: SHARED_NORTH_BEARING_DEG,
  mode: 'shared',
  homeName: null,
};

function applyCssBearing(deg: number): void {
  const root = document.documentElement;
  root.style.setProperty('--fp-map-bearing', `${String(deg)}deg`);
  root.dataset['fpOrient'] = state.mode;
  document.body.classList.toggle('fp-orient-shared', state.mode === 'shared' || state.mode === 'home');
  document.body.classList.toggle('fp-orient-home', state.mode === 'home');
  document.body.classList.toggle('fp-orient-load', false); // kill old cant class
  document.body.classList.toggle('fp-orient-custom', state.mode === 'custom');
}

function syncHud(): void {
  let dock = document.getElementById('fp-orient-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'fp-orient-dock';
    dock.innerHTML =
      `<button type="button" id="fp-orient-n" class="fp-orient-n" title="ONE NORTH · Polaris far along N">N</button>` +
      `<div class="fp-orient-meta">` +
      `<div class="fp-orient-title">ONE NORTH</div>` +
      `<div class="fp-orient-line" id="fp-orient-line">${northLawLine()}</div>` +
      `<div class="fp-orient-polaris" id="fp-orient-polaris">★ Polaris · far along NORTH</div>` +
      `<div class="fp-orient-home" id="fp-orient-home">home · MSU first</div>` +
      `</div>`;
    document.body.appendChild(dock);
    dock.querySelector('#fp-orient-n')?.addEventListener('click', () => {
      reorientNorthUp('manual');
    });
  }
  const title = dock.querySelector('.fp-orient-title');
  if (title) title.textContent = 'ONE NORTH';
  const nBtn = dock.querySelector('#fp-orient-n');
  if (nBtn instanceof HTMLElement) {
    // N glyph always points to geographic north on screen
    nBtn.style.transform = `rotate(${String(-state.bearingDeg)}deg)`;
    nBtn.dataset['bearing'] = String(state.bearingDeg);
  }
  const line = document.getElementById('fp-orient-line');
  if (line) {
    line.textContent =
      state.mode === 'custom'
        ? `bearing ${String(state.bearingDeg)}° · tap N = ONE NORTH`
        : `${northLawLine()} · ${state.homeName ?? 'shared'}`;
  }
  const polaris = document.getElementById('fp-orient-polaris');
  if (polaris) polaris.textContent = '★ Polaris · far along NORTH';
  const home = document.getElementById('fp-orient-home');
  if (home) {
    home.textContent = state.homeName
      ? `home · ${state.homeName}`
      : 'home · find MSU / yours → lock';
  }
}

export function getMapBearingDeg(): number {
  return state.bearingDeg;
}

/** True shared north — screen UP. */
export function isSharedNorth(): boolean {
  return state.bearingDeg === SHARED_NORTH_BEARING_DEG;
}

export function setMapBearing(deg: number, mode: OrientMode = 'custom'): void {
  state = { ...state, bearingDeg: ((deg % 360) + 360) % 360, mode };
  applyCssBearing(state.bearingDeg);
  syncHud();
  window.dispatchEvent(
    new CustomEvent('footprint:orient-changed', {
      detail: { ...state, sharedNorth: isSharedNorth(), polaris: 'far-N' },
    }),
  );
  mapRef?.invalidateSize({ animate: false });
}

/** Boot / reset — SHARED NORTH · SHARED POLARIS (no cant). */
export function applyLoadOrientation(): void {
  state = {
    bearingDeg: SHARED_NORTH_BEARING_DEG,
    mode: 'shared',
    homeName: state.homeName,
  };
  applyCssBearing(state.bearingDeg);
  syncHud();
  window.dispatchEvent(
    new CustomEvent('footprint:orient-changed', {
      detail: { ...state, sharedNorth: true, polaris: 'far-N' },
    }),
  );
}

/** Lock shared north-up (Polaris = far sky north). */
export function reorientNorthUp(homeName = 'home'): void {
  const nextHome = homeName === 'manual' ? state.homeName : homeName;
  state = {
    bearingDeg: SHARED_NORTH_BEARING_DEG,
    mode: nextHome ? 'home' : 'shared',
    homeName: nextHome,
  };
  applyCssBearing(state.bearingDeg);
  syncHud();
  window.dispatchEvent(
    new CustomEvent('footprint:orient-changed', {
      detail: { ...state, sharedNorth: true, polaris: 'far-N' },
    }),
  );
  mapRef?.invalidateSize({ animate: false });
}

/** Lock a local home (MSU first) and keep SHARED NORTH. */
export function lockLocalHome(name: string, map: L.Map, center: L.LatLngExpression, zoom: number): void {
  map.setView(center, zoom, { animate: true });
  reorientNorthUp(name);
}

export function initOrientScreen(map: L.Map): void {
  mapRef = map;
  applyLoadOrientation();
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

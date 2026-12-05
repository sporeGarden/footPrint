// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared zoom continuum — left 3D trackball · right 2D map/orrery plate.
 *
 *   city  → state → world → globe → orrery
 *   (in) ←———————— zoom —————————→ (out)
 *
 * Left  = sphere (Earth globe → heliocentric sphere orrery)
 * Right = flat   (city/state/world Mercator → flat concentric orrery)
 * Flat rings are desk pedagogy; true sun-orbit is the LEFT sphere.
 */
import type { Member } from './constants.js';
import { MERCATOR_FLOOR } from './constants.js';

export type ZoomBand = 'city' | 'state' | 'world' | 'globe' | 'orrery';

/** Map zoom floors for Mercator bands (Leaflet). */
export const ZOOM_CITY = 12;
export const ZOOM_STATE = 8;
export const ZOOM_WORLD = MERCATOR_FLOOR; // 3 — below → globe member

export function zoomBand(zoom: number, member: Member): ZoomBand {
  if (member === 'solar') return 'orrery';
  if (member === 'globe') return 'globe';
  if (zoom >= ZOOM_CITY) return 'city';
  if (zoom >= ZOOM_STATE) return 'state';
  return 'world';
}

export function bandLabel(band: ZoomBand): string {
  switch (band) {
    case 'city':
      return 'CITY';
    case 'state':
      return 'STATE · region';
    case 'world':
      return 'WORLD · Mercator';
    case 'globe':
      return 'GLOBE · sphere';
    case 'orrery':
      return 'ORRERY';
  }
}

/** Right-dock chrome: flat map vs flat orrery. */
export function rightDockTitle(band: ZoomBand): string {
  switch (band) {
    case 'city':
      return 'MAP · CITY';
    case 'state':
      return 'MAP · STATE';
    case 'world':
      return 'MAP · WORLD';
    case 'globe':
      return 'MERCATOR · FOV';
    case 'orrery':
      return 'FLAT ORRERY · rings';
  }
}

/** Left trackball chrome. */
export function leftDockTitle(band: ZoomBand): string {
  switch (band) {
    case 'city':
    case 'state':
    case 'world':
      return 'GLOBE · trackball';
    case 'globe':
      return 'GLOBE · sphere';
    case 'orrery':
      return 'ORRERY · sphere · ☉';
  }
}

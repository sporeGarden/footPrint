// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared zoom continuum — left 3D trackball · right 2D map/orrery plate.
 *
 *   LOCAL → CITY → STATE → world → globe → orrery → galaxy
 *   (in) ←———————— zoom ———————————————————————→ (out)
 *
 * LOCAL first (home / neighborhood desk), then CITY metro, then STATE region,
 * then WORLD · GLOBE · ORRERY · GALAXY (Oort Cloud → Milky Way → Andromeda+).
 *
 * Left  = sphere (Earth → orrery → Oort/MW → intergalactic)
 * Right = flat   (LOCAL/CITY/STATE/WORLD Mercator → flat orrery/galaxy)
 */
import type { Member } from './constants.js';
import { MERCATOR_FLOOR } from './constants.js';

export type ZoomBand = 'local' | 'city' | 'state' | 'world' | 'globe' | 'orrery' | 'galaxy';

/** Map zoom floors for Mercator bands (Leaflet). Higher = more zoomed in. */
export const ZOOM_LOCAL = 13; // home / neighborhood — FIRST
export const ZOOM_CITY = 10; // city metro
export const ZOOM_STATE = 7; // region
export const ZOOM_WORLD = MERCATOR_FLOOR; // 3 — below → globe member

/** Comfortable center of the Local band when applying the Local pack. */
export const ZOOM_LOCAL_HOME = 14;

export function zoomBand(zoom: number, member: Member): ZoomBand {
  if (member === 'galaxy') return 'galaxy';
  if (member === 'solar') return 'orrery';
  if (member === 'globe') return 'globe';
  if (zoom >= ZOOM_LOCAL) return 'local';
  if (zoom >= ZOOM_CITY) return 'city';
  if (zoom >= ZOOM_STATE) return 'state';
  return 'world';
}

export function bandLabel(band: ZoomBand): string {
  switch (band) {
    case 'local':
      return 'LOCAL';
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
    case 'galaxy':
      return 'GALAXY · Oort · MW';
  }
}

/** Right-dock chrome: flat map vs flat orrery/galaxy. */
export function rightDockTitle(band: ZoomBand): string {
  switch (band) {
    case 'local':
      return 'MAP · LOCAL';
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
    case 'galaxy':
      return 'FLAT GALAXY · log-ly';
  }
}

/** Left trackball chrome. */
export function leftDockTitle(band: ZoomBand): string {
  switch (band) {
    case 'local':
    case 'city':
    case 'state':
    case 'world':
      return 'GLOBE · trackball';
    case 'globe':
      return 'GLOBE · sphere';
    case 'orrery':
      return 'ORRERY · sphere · ☉';
    case 'galaxy':
      return 'GALAXY · Oort · Milky Way';
  }
}

/** Continuum hint for the active band. */
export function bandHint(band: ZoomBand): string {
  switch (band) {
    case 'local':
      return 'LOCAL · home desk · out → CITY → STATE → world → globe';
    case 'city':
      return 'CITY · metro · out → STATE → world · in → LOCAL';
    case 'state':
      return 'STATE · region · out → world → globe · in → CITY';
    case 'world':
      return 'WORLD · map projection · out → globe · in → STATE';
    case 'globe':
      return 'GLOBE · sphere · out → orrery · in → world map';
    case 'orrery':
      return 'ORRERY · out → Oort Cloud · Milky Way';
    case 'galaxy':
      return 'GALAXY · Oort → every MW star · Andromeda+ · in → orrery';
  }
}

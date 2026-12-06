// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared zoom continuum — MAP · GLOBE · ORRERY triad.
 *
 *   LOCAL → CITY → STATE → world → globe → orrery → galaxy
 *   (in) ←———————— zoom ———————————————————————→ (out)
 *
 * One face is CENTER; the other two are GUIDES. Zoom swaps among them.
 * Galaxy = orrery seat outward (Oort/MW/intergalactic paint).
 */
import type { Member } from './constants.js';
import { MERCATOR_FLOOR } from './constants.js';

export type ZoomBand =
  | 'hyperlocal'
  | 'local'
  | 'city'
  | 'state'
  | 'world'
  | 'globe'
  | 'orrery'
  | 'galaxy';

/** Map zoom floors for Mercator bands (Leaflet). Higher = more zoomed in. */
export const ZOOM_LOCAL = 13; // home / neighborhood — FIRST
export const ZOOM_CITY = 10; // city metro
export const ZOOM_STATE = 7; // region
export const ZOOM_WORLD = MERCATOR_FLOOR; // 3 — below → globe member

/** Comfortable center of the Local band when applying the Local pack. */
export const ZOOM_LOCAL_HOME = 14;
/** HYPER LOCAL — property / parcel / desk CAD (above neighborhood). */
export const ZOOM_HYPER_LOCAL = 18;

export function zoomBand(zoom: number, member: Member): ZoomBand {
  if (member === 'galaxy') return 'galaxy';
  if (member === 'solar') return 'orrery';
  if (member === 'globe') return 'globe';
  if (zoom >= ZOOM_HYPER_LOCAL) return 'hyperlocal';
  if (zoom >= ZOOM_LOCAL) return 'local';
  if (zoom >= ZOOM_CITY) return 'city';
  if (zoom >= ZOOM_STATE) return 'state';
  return 'world';
}

export function bandLabel(band: ZoomBand): string {
  switch (band) {
    case 'hyperlocal':
      return 'HYPER LOCAL';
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
    case 'hyperlocal':
      return 'MAP · HYPER LOCAL';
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
    case 'hyperlocal':
    case 'local':
    case 'city':
    case 'state':
    case 'world':
      return 'GUIDE · GLOBE';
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
    case 'hyperlocal':
      return 'HYPER LOCAL · property CAD · out → LOCAL · neighborhood';
    case 'local':
      return 'LOCAL · neighborhood · in → HYPER LOCAL · out → CITY → world → globe';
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

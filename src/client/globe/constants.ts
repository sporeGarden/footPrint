// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Globe trackball constants — BR lock + member floors.
 */
export type Member = 'mercator' | 'globe' | 'solar' | 'galaxy';
export type Mode = 'earth' | 'sky';

/** Zoom at/below which Mercator yields the stage to the globe. */
export const MERCATOR_FLOOR = 3;
export const HOME = { lat: 42.68860425, lon: -84.5432722 } as const; // BR lock · Lansing house
/** Cap arcs on globe — raised for Wikipedia capital→NULL CENTER spokes. */
export const MAX_ARCS = 2400;

/**
 * Geographic poles — straight spin axis.
 * Antarctica sits under GEO S; Greenland sits under the Arctic / GEO N region —
 * not ON the pin, but the axis still runs geo N↔S.
 */
export const GEO_NORTH = { lon: 0, lat: 90 } as const;
export const GEO_SOUTH = { lon: 0, lat: -90 } as const;

/**
 * Magnetic north cant — NOT collinear with the geo axis.
 * Bent toward Greenland (NW Greenland / Baffin teaching cant) and "out" toward
 * Polaris along the sky-north (geo) ray. Dipole wander · pedagogical.
 */
export const MAG_NORTH = { lon: -45, lat: 81.5 } as const; // bent → Greenland
export const MAG_SOUTH = { lon: 135, lat: -72 } as const; // tilted antipode (not −GEO N)

export function baseCornerSize(): number {
  if (typeof location === 'undefined') return 148;
  const q = new URLSearchParams(location.search);
  return q.get('earth') === '1' || q.get('view') === 'global' ? 280 : 148;
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared OSINT / private source ID lists — used by chrome + view packs.
 */

/** Public OSINT / CAD plates — house-private IDs intentionally excluded. */
export const DEFAULT_OSINT_SOURCE_IDS: readonly string[] = [
  'osint-tri',
  'lansing-privacy-triad',
  'unesco-heritage',
  'world-cad',
  'admin-nations',
  'admin-us-states',
  'water-flow',
  'depth-height',
  'body-knn',
  'au-golden',
  'earth-was-is-now',
  'hydrothermal-earth',
  'yellowstone-taq',
  'solar-celestial-triad',
  'planet-surfaces',
  'solar-moons',
  'intergalactic-targets',
  'milky-way-stars',
  'upper-mesh-willis',
  'antarctica-south-pole',
  'real-coasts-targets',
  'national-parks-world',
  'wikipedia-null-core',
  'us-national-parks',
  'mi-state-parks',
  'lansing-city-parks',
  'cosmos-tri',
  'mesh-ears',
  'mercator-cad',
  'eurasia-deeptime',
  'mi-cad',
  'website-atlas',
  'lithosphere-plates',
  'street-ground',
  'meteorology',
  'hydrosphere-globe',
  'biomes-desert-tundra',
];

/** Private — never auto-enable in public packs. */
export const PRIVATE_SOURCE_IDS: readonly string[] = [
  'house-inner-tri',
  'house-beacon-rays',
  'lan-wire-radio',
  'brain-triad-lan',
  'live-signal-tri',
  'lan-illuminate',
  'lan1-inner-full',
  'lan1-mountains',
  'gate-body',
];

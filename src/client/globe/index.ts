// SPDX-License-Identifier: AGPL-3.0-or-later
/** Globe trackball modules — math · land · celestial · compass · paint. */
export { HOME, MERCATOR_FLOOR, baseCornerSize } from './constants.js';
export type { Member, Mode } from './constants.js';
export {
  zoomBand,
  bandLabel,
  leftDockTitle,
  rightDockTitle,
  ZOOM_CITY,
  ZOOM_STATE,
  ZOOM_WORLD,
} from './zoom-bands.js';
export type { ZoomBand } from './zoom-bands.js';
export * from './math.js';
export {
  LAND_FALLBACK,
  loadGlobeBiomes,
  loadGlobeHydrosphere,
  loadGlobeLand,
  loadTriWeb,
  mirrorRingAcrossEquator,
  morphLandRing,
  ringMeanLat,
} from './land.js';
export type { GlobeBiomes, GlobeHydrosphere } from './land.js';
export {
  STARS,
  GALAXIES,
  eclipticToRaDec,
  galacticToRaDec,
  milkyWaySpine,
  milkyWayEdges,
  formatSkyYear,
  makeStarfield,
} from './celestial.js';
export {
  CONSTELLATIONS,
  CONSTELLATION_STARS,
  DIPPER_TO_POLARIS,
} from './constellations.js';
export { drawFullSkyField } from './paint-celestial.js';
export {
  orreryAt,
  mapAuRadius,
  ORRERY_PLANET_ORDER,
} from './orrery.js';
export type { OrreryBody, PlanetId } from './orrery.js';
export { createGlobePainters } from './paint.js';
export type { GlobePaintBag } from './paint-types.js';

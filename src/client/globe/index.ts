// SPDX-License-Identifier: AGPL-3.0-or-later
/** Globe trackball modules — math · land · celestial · compass · paint. */
export { HOME, MERCATOR_FLOOR, baseCornerSize } from './constants.js';
export type { Member, Mode } from './constants.js';
export {
  zoomBand,
  bandLabel,
  bandHint,
  leftDockTitle,
  rightDockTitle,
  ZOOM_CITY,
  ZOOM_LOCAL,
  ZOOM_LOCAL_HOME,
  ZOOM_HYPER_LOCAL,
  ZOOM_STATE,
  ZOOM_WORLD,
} from './zoom-bands.js';
export type { ZoomBand } from './zoom-bands.js';
export {
  SKY_YEAR_MIN,
  SKY_YEAR_MAX,
  DEFAULT_PANGEA_MA,
  ARC,
  stateToAngleDeg,
  angleDegToState,
  flatTimeLabel,
  nudgeFlatTime,
  pointerAngleDeg,
} from './flat-time.js';
export type { FlatTimeState } from './flat-time.js';
export { mountFlatTimeCircle } from './flat-time-circle.js';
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
export {
  PLANET_BODIES,
  WALK_BODY_IDS,
  SKELLIG_SUN_DANCER,
  planetBody,
  isWalkBody,
  getFocusedBody,
  setFocusedBody,
} from './planet-bodies.js';
export type { WalkBodyId, PlanetBodyMeta } from './planet-bodies.js';
export {
  PLANET_MYTHOLOGY,
  planetMyth,
  mythTag,
  withMythNote,
} from './planet-mythology.js';
export type { PlanetMyth } from './planet-mythology.js';
export {
  SOLAR_MOONS,
  moonsOf,
  walkableMoons,
  moonCountByParent,
  solarMoon,
  GANYMEDE_KENSHI,
} from './solar-moons.js';
export type { SolarMoon, MoonParent } from './solar-moons.js';
export { createGlobePainters } from './paint.js';
export type { GlobePaintBag } from './paint-types.js';
export {
  GALAXY_OUTER_LY,
  AU_IN_LY,
  PLANETARY_EDGE_LY,
  OORT_INNER_LY,
  OORT_OUTER_LY,
  OORT_STAGE_FRAC,
  MW_EDGE_LY,
  MW_STAGE_FRAC,
  GALAXY_CLASS_COLOR,
  mapLyRadius,
  lyLabel,
  SOL_TARGET,
} from './galaxy.js';
export type { GalaxyTarget, IgalClass } from './galaxy.js';
export { drawGalaxy, ensureGalaxyTargets, lastGalaxyPins } from './paint-galaxy.js';
export {
  ensureMwStars,
  generateMwPopulation,
  namedMwStars,
  mwStarCount,
  SOL_R_GC_LY,
} from './mw-stars.js';
export type { MwNamedStar, MwProcStar } from './mw-stars.js';

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wave 18 — gaia-globe-core redox entry (≤1000).
 * Peel path: mega JS → these TS modules → petalTongue / FootPrint.
 */

export type * from './types.js';
export { mulberry32, makeRngBag, resolveSeed } from './seed.js';
export {
  senseLocality,
  computeLocalityDepth,
  bootLocalityChannels,
} from './locality.js';
export { project } from './project.js';
export type { ProjectBag } from './project.js';

import type { GlobeSharedState, LocalityTier } from './types.js';
import { mulberry32, makeRngBag, resolveSeed } from './seed.js';
import {
  senseLocality,
  computeLocalityDepth,
  bootLocalityChannels,
} from './locality.js';
import { project } from './project.js';

export const VERSION = 'wave18.globe-core.peel1';

export function ensureG(): GlobeSharedState {
  if (!window.G) {
    window.G = {
      PI: Math.PI,
      TAU: Math.PI * 2,
      DEG: Math.PI / 180,
      cx: 0,
      cy: 0,
      R: 0,
      W: 0,
      H: 0,
      breathT: 0,
      face: 'outside',
      rotX: 0,
      rotY: 0,
      canvas: null,
      ctx: null,
      SEED: 0,
      IS_LOCAL: false,
      LOCALITY_DEPTH: 1.0,
      LOCALITY_TIER: 'remote',
      metalBands: [],
      golgiR: 0,
      drawModules: [],
    };
  }
  return window.G;
}

/** Browser boot: attach peels to window.GaiaGlobeRedox + seed G. */
export function attachBrowserApi(): void {
  const g = ensureG();
  window.GaiaGlobeRedox = {
    VERSION,
    mulberry32,
    resolveSeed,
    makeRngBag,
    senseLocality,
    bootLocalityChannels,
    computeLocalityDepth,
    project,
    ensureG,
  };

  const resolved = resolveSeed();
  const bag = makeRngBag(resolved.seed);
  g.SEED = resolved.seed;
  g.IS_LOCAL = resolved.isLocalHost;
  g.rng = bag.rng;

  const locality = senseLocality(resolved.seed, resolved.isLocalHost, resolved.fromUrl);
  const depth = computeLocalityDepth(locality);
  g.LOCALITY_DEPTH = depth.depth;
  g.LOCALITY_TIER = depth.tier;
  locality.depth = depth.depth;
  locality.tier = depth.tier as LocalityTier;
  locality.isLocal = depth.isLocal;

  window.GAIA_LOCALITY = locality;
  window.LOCALITY_DEPTH = depth.depth;
  window.LOCALITY_TIER = depth.tier;
  window.GAIA_SIBLINGS = bootLocalityChannels({
    seed: resolved.seed,
    locality,
    isLocalHost: resolved.isLocalHost,
  });

  g.project = (lat, lon) =>
    project(lat, lon, {
      cx: g.cx,
      cy: g.cy,
      R: g.R,
      rotX: g.rotX,
      rotY: g.rotY,
      face: g.face,
      DEG: g.DEG,
    });
}

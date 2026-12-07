//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-boot.js`; living source is TS. Build emits browser bundle. */
declare const window: any;
declare const globalThis: any;
declare const location: any;
declare const localStorage: any;
declare const performance: any;
declare const BroadcastChannel: any;
declare const requestAnimationFrame: any;
declare const fetch: any;
declare const crypto: any;
declare const history: any;
declare const screen: any;
declare const navigator: any;
declare const document: any;
declare const HTMLCanvasElement: any;
declare const CanvasRenderingContext2D: any;

// Wave 18 boot — seed G from peels before chassis. ≤1000.
// Load order: seed → locality → project → boot → gaia-globe-core (thinned).
export function attach(global: any) {
  var api = global.GaiaGlobeRedox;
  if (!api || !api.resolveSeed || !api.senseLocality || !api.project) {
    console.warn('[gaia-globe-boot] peels missing — chassis will use legacy inline');
    return;
  }

  var g = api.ensureG ? api.ensureG() : (global.G = global.G || {});
  var resolved = api.resolveSeed();
  var bag = api.makeRngBag(resolved.seed);

  g.SEED = resolved.seed;
  g.IS_LOCAL = resolved.isLocalHost;
  g.rng = bag.rng;
  g._rngRange = bag.rngRange;
  g._rngInt = bag.rngInt;
  g._rngPick = bag.rngPick;
  g._seedResolved = true;
  g._fromUrlSeed = resolved.fromUrl;

  var locality = api.senseLocality(resolved.seed, resolved.isLocalHost, resolved.fromUrl);
  var depth = api.computeLocalityDepth(locality);
  g.LOCALITY_DEPTH = depth.depth;
  g.LOCALITY_TIER = depth.tier;
  locality.depth = depth.depth;
  locality.tier = depth.tier;
  locality.isLocal = depth.isLocal;

  global.GAIA_LOCALITY = locality;
  global.LOCALITY_DEPTH = depth.depth;
  global.LOCALITY_TIER = depth.tier;
  global.GAIA_SIBLINGS = api.bootLocalityChannels({
    seed: resolved.seed,
    locality: locality,
    isLocalHost: resolved.isLocalHost
  });

  if (api.bindProjectToG) api.bindProjectToG();
  else {
    g.project = function (lat, lon) {
      return api.project(lat, lon, {
        cx: g.cx, cy: g.cy, R: g.R,
        rotX: g.rotX, rotY: g.rotY, face: g.face, DEG: g.DEG
      });
    };
  }

  global.__GAIA_GLOBE_PEEL1__ = {
    seed: resolved.seed,
    depth: depth.depth,
    tier: depth.tier,
    version: api.VERSION || 'wave18.globe-core.peel1'
  };
}


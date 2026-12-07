// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18 redox — shared HUD globe chassis types (≤1000). GIS Earth stays FootPrint petal. */

export type GlobeFace = 'outside' | 'inside';

export type LocalityTier =
  | 'hyper-local'
  | 'sub-local'
  | 'local'
  | 'meta-local'
  | 'remote';

export type TenseKey = 'was' | 'is' | 'now' | 'end';
export type VoxelKey = 'touch' | 'local' | 'solar' | 'zodiac' | 'deep';

export interface GlobePin {
  id: string;
  name: string;
  icon?: string;
  lat: number;
  lon: number;
  color?: string;
  sub?: string;
  href?: string;
  face?: GlobeFace | 'both';
  tense?: TenseKey;
  voxel?: VoxelKey;
  source?: string;
  gaiaDistance?: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
  visible: boolean;
  depth: number;
}

export interface LocalityFingerprint {
  tabId: number;
  seed: number;
  born: number;
  loadMs: number;
  screenX: number;
  screenY: number;
  screenW: number;
  screenH: number;
  screenAvailW: number;
  screenAvailH: number;
  windowW: number;
  windowH: number;
  outerW: number;
  outerH: number;
  cores: number;
  deviceMemory: number;
  maxTouch: number;
  connection: string;
  downlink: number;
  rtt: number;
  dpr: number;
  colorDepth: number;
  tzOffset: number;
  isLocal: boolean;
  multiScreen?: boolean;
  monitorGuess?: number;
  seedHex?: string;
  seedGeneration?: 'shared' | 'fresh';
  depth?: number;
  tier?: LocalityTier;
}

export interface SiblingTab {
  locality: LocalityFingerprint;
  seed: number;
  lastSeen: number;
  distance: number;
  screenDist: number;
  latencyDist: number;
  seedDist: number;
  monitorGuess?: number;
}

export interface SeedResolveResult {
  seed: number;
  isLocalHost: boolean;
  fromUrl: boolean;
  dayKey: string | null;
}

export interface GlobeSharedState {
  PI: number;
  TAU: number;
  DEG: number;
  cx: number;
  cy: number;
  R: number;
  W: number;
  H: number;
  breathT: number;
  face: GlobeFace;
  rotX: number;
  rotY: number;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  SEED: number;
  IS_LOCAL: boolean;
  LOCALITY_DEPTH: number;
  LOCALITY_TIER: LocalityTier | string;
  metalBands: unknown[];
  golgiR: number;
  drawModules: Array<(g: GlobeSharedState) => void>;
  rng?: () => number;
  project?: (lat: number, lon: number) => ProjectedPoint;
  PINS?: GlobePin[];
}

declare global {
  interface Window {
    G?: GlobeSharedState;
    GaiaGlobeRedox?: {
      mulberry32: (s: number) => () => number;
      resolveSeed: () => SeedResolveResult;
      makeRngBag: (seed: number) => {
        rng: () => number;
        rngRange: (lo: number, hi: number) => number;
        rngInt: (lo: number, hi: number) => number;
        rngPick: <T>(arr: T[]) => T;
      };
      senseLocality: (seed: number, isLocal: boolean, fromUrl: boolean) => LocalityFingerprint;
      bootLocalityChannels: (opts: {
        seed: number;
        locality: LocalityFingerprint;
        isLocalHost: boolean;
      }) => Record<number, SiblingTab>;
      computeLocalityDepth: (locality: LocalityFingerprint) => {
        depth: number;
        tier: LocalityTier;
        isLocal: boolean;
      };
      project: (
        lat: number,
        lon: number,
        bag: Pick<GlobeSharedState, 'cx' | 'cy' | 'R' | 'rotX' | 'rotY' | 'face' | 'DEG'>,
      ) => ProjectedPoint;
      ensureG: () => GlobeSharedState;
      VERSION: string;
    };
    GAIA_LOCALITY?: LocalityFingerprint;
    GAIA_SIBLINGS?: Record<number, SiblingTab>;
    LOCALITY_DEPTH?: number;
    LOCALITY_TIER?: string;
    GAIA_HARDWARE_LATENCY?: number;
  }
}

export {};

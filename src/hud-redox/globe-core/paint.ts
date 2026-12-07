// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Wave 18 — paint peel contracts (JS jelly emitted beside chassis).
 * Living implementations still in `static/js/redox/globe-core/gaia-globe-paint-*.js`
 * until bag-typed rewrite lands; Rust seed/project: `crates/gaia-globe-seed`.
 */

import type { GlobeFace, GlobePin, ProjectedPoint } from './types.js';

export interface PaintEnv {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  R: number;
  W: number;
  H: number;
  PI: number;
  TAU: number;
  DEG: number;
  rotX: number;
  rotY: number;
  face: GlobeFace | string;
  breathT: number;
  SEED: number;
  PINS: GlobePin[];
  glassAge: number;
  GLASS_FADE_TICKS: number;
  [key: string]: unknown;
}

export type PaintFn = (env: PaintEnv) => void;

export const PAINT_PEELS = ['paintGlass', 'paintLife', 'paintReach'] as const;
export type PaintPeelName = (typeof PAINT_PEELS)[number];

/** Re-export project shape for paint callers. */
export type { ProjectedPoint };

// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18 peel — orthographic + perspective project (≤1000). */

import type { GlobeFace, ProjectedPoint } from './types.js';

export interface ProjectBag {
  cx: number;
  cy: number;
  R: number;
  rotX: number;
  rotY: number;
  face: GlobeFace | string;
  DEG: number;
}

/**
 * Project lat/lon onto the HUD glass facet.
 * GIS Earth is NOT owned here — FootPrint petal owns real coasts.
 */
export function project(lat: number, lon: number, bag: ProjectBag): ProjectedPoint {
  const { DEG, rotX, rotY, face, cx, cy, R } = bag;
  const phi = lat * DEG;
  const lam = lon * DEG;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const cl = Math.cos(lam + rotY);
  const sl = Math.sin(lam + rotY);
  const x = cp * sl;
  const y = sp * Math.cos(rotX) - cp * cl * Math.sin(rotX);
  let z = sp * Math.sin(rotX) + cp * cl * Math.cos(rotX);
  if (face === 'inside') z = -z;
  const perspD = 2.8;
  const scale = perspD / (perspD - z * 0.7);
  const px = cx + x * R * scale;
  const py = cy - y * R * scale;
  return { x: px, y: py, z, scale, visible: z > -0.2, depth: (1 + z) / 2 };
}

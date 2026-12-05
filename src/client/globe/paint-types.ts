// SPDX-License-Identifier: AGPL-3.0-or-later
import type {
  Arc,
  GlobeBiomes,
  GlobeHydrosphere,
  GlobeLandPlate,
  GlobePin,
  PlateSeam,
} from './land.js';

export type GlobePaintBag = {
  ctx: CanvasRenderingContext2D | null;
  canvas: HTMLCanvasElement;
  dust: { x: number; y: number; s: number }[];
  skyYear: number;
  lookAlt: number;
  lookAz: number;
  whenMa: number;
  landPlate: GlobeLandPlate | null;
  /** Lakes · reefs · ice sheets / shelves */
  hydro: GlobeHydrosphere | null;
  /** Deserts · tundras */
  biomes: GlobeBiomes | null;
  arcs: Arc[];
  pins: GlobePin[];
  /** Lithosphere plate seams on the single outer globe */
  plateSeams: PlateSeam[];
};

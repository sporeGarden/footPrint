// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * GALAXY view — orrery expands past Sol to intergalactic targets.
 * Log light-year stage: Sol → Local Group (Andromeda) → clusters → furthest wiki/OSINT.
 */
export type IgalClass =
  | 'sol'
  | 'mw-center'
  | 'local-group'
  | 'andromeda'
  | 'nearby'
  | 'cluster'
  | 'furthest'
  | 'horizon';

export type GalaxyTarget = {
  id: string;
  name: string;
  igal_class: IgalClass;
  /** distance from Sol in light-years */
  dist_ly: number;
  ra?: number;
  dec?: number;
  wikipedia?: string;
  note?: string;
  color: string;
};

/** Outer stage ≈ CMB comoving horizon (~46.5 Gly). */
export const GALAXY_OUTER_LY = 46_500_000_000;

/** 1 AU in light-years. */
export const AU_IN_LY = 1 / 63241.1;

/** Pluto-ish planetary nest edge (AU → ly). */
export const PLANETARY_EDGE_LY = 40 * AU_IN_LY;

/** Inner Oort / Hills cloud (~2,000 AU). */
export const OORT_INNER_LY = 2_000 * AU_IN_LY;

/** Outer Oort Cloud rim (~100,000 AU ≈ 1.58 ly). */
export const OORT_OUTER_LY = 100_000 * AU_IN_LY;

/** Milky Way zone edge — after Oort, every MW star. */
export const MW_EDGE_LY = 100_000;

/** Stage fraction at outer Oort — first thing after orrery zoom-out. */
export const OORT_STAGE_FRAC = 0.11;

/** Fraction of stage radius owned by the Milky Way (Oort → MW edge). */
export const MW_STAGE_FRAC = 0.52;

export const GALAXY_CLASS_COLOR: Record<IgalClass, string> = {
  sol: '#f2c85a',
  'mw-center': '#ff8c42',
  'local-group': '#7fdbff',
  andromeda: '#e8f0ff',
  nearby: '#58a6ff',
  cluster: '#c39bd3',
  furthest: '#ff6b8a',
  horizon: '#f5f6fa',
};

/**
 * Piecewise map ly → 0…1 radius.
 *   Sol/planets → Oort Cloud → Milky Way → intergalactic
 * So after orrery zoom-out you read Oort, then the MW.
 */
export function mapLyRadius(distLy: number, outerLy = GALAXY_OUTER_LY): number {
  const d = Math.max(1e-9, distLy);
  const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

  // Planetary nest (inside ~Pluto)
  if (d <= PLANETARY_EDGE_LY) {
    const t = d / PLANETARY_EDGE_LY;
    return 0.006 + 0.014 * clamp01(t);
  }

  // Oort Cloud shell (Pluto → ~100k AU)
  if (d <= OORT_OUTER_LY) {
    const lo = Math.log10(PLANETARY_EDGE_LY);
    const hi = Math.log10(OORT_OUTER_LY);
    const t = (Math.log10(d) - lo) / (hi - lo);
    return 0.02 + (OORT_STAGE_FRAC - 0.02) * clamp01(t);
  }

  // Milky Way (Oort → MW edge)
  if (d <= MW_EDGE_LY) {
    const lo = Math.log10(OORT_OUTER_LY);
    const hi = Math.log10(MW_EDGE_LY);
    const t = (Math.log10(d) - lo) / (hi - lo);
    return OORT_STAGE_FRAC + (MW_STAGE_FRAC - OORT_STAGE_FRAC) * clamp01(t);
  }

  // Intergalactic (MW edge → CMB)
  const o = Math.max(MW_EDGE_LY * 10, outerLy);
  const t = Math.log10(d / MW_EDGE_LY) / Math.log10(o / MW_EDGE_LY);
  return MW_STAGE_FRAC + (1 - MW_STAGE_FRAC) * clamp01(t);
}

export function lyLabel(distLy: number): string {
  if (distLy >= 1_000_000_000) return `${(distLy / 1_000_000_000).toFixed(1)} Gly`;
  if (distLy >= 1_000_000) return `${(distLy / 1_000_000).toFixed(2)} Mly`;
  if (distLy >= 1000) return `${(distLy / 1000).toFixed(0)} kly`;
  return `${Math.round(distLy)} ly`;
}

/** Seed Sol so the stage always has a home pin. */
export const SOL_TARGET: GalaxyTarget = {
  id: 'igal-sol',
  name: 'Sol · home star',
  igal_class: 'sol',
  dist_ly: 0.0000158, // ~1 AU in ly
  color: GALAXY_CLASS_COLOR.sol,
  note: 'Orrery nest · scroll-in returns to solar system',
};

export function targetFromFeature(f: GeoJSON.Feature): GalaxyTarget | null {
  const p = (f.properties ?? {}) as Record<string, unknown>;
  if (String(p['kind'] ?? '') !== 'intergalactic-target') return null;
  const dist = Number(p['dist_ly'] ?? 0);
  if (!Number.isFinite(dist) || dist < 0) return null;
  const cls = String(p['igal_class'] ?? 'nearby') as IgalClass;
  return {
    id: String(p['id'] ?? p['qid'] ?? f.id ?? 'igal'),
    name: String(p['name'] ?? 'target'),
    igal_class: cls in GALAXY_CLASS_COLOR ? cls : 'nearby',
    dist_ly: dist,
    ra: typeof p['ra'] === 'number' ? p['ra'] : undefined,
    dec: typeof p['dec'] === 'number' ? p['dec'] : undefined,
    wikipedia: typeof p['wikipedia'] === 'string' ? p['wikipedia'] : undefined,
    note: typeof p['note'] === 'string' ? p['note'] : undefined,
    color: GALAXY_CLASS_COLOR[cls in GALAXY_CLASS_COLOR ? cls : 'nearby'],
  };
}

/** Place angle from RA (or stable hash of id) around the stage. */
export function targetAngleRad(t: GalaxyTarget, spin = 0): number {
  if (typeof t.ra === 'number') {
    return (t.ra * Math.PI) / 180 + spin;
  }
  let h = 0;
  for (let i = 0; i < t.id.length; i++) h = (h * 31 + t.id.charCodeAt(i)) | 0;
  return ((h % 360) * Math.PI) / 180 + spin;
}

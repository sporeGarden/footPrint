// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18 peel — viewer seed + mulberry32 PRNG (≤1000). */

import type { SeedResolveResult } from './types.js';

/** mulberry32 — deterministic PRNG (Tommy Ettinger, public domain). */
export function mulberry32(s: number): () => number {
  return function next() {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRngBag(seed: number) {
  const rng = mulberry32(seed);
  const rngRange = (lo: number, hi: number) => lo + rng() * (hi - lo);
  const rngInt = (lo: number, hi: number) => Math.floor(rngRange(lo, hi));
  const rngPick = <T>(arr: T[]): T => arr[rngInt(0, arr.length)]!;
  return { rng, rngRange, rngInt, rngPick };
}

/**
 * Resolve HUD seed: melted localhost shares one daily master seed;
 * public visitors get unique seed unless ?seed= is shared.
 */
export function resolveSeed(
  loc: Location = location,
  store: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null,
  hist: History | null = typeof history !== 'undefined' ? history : null,
): SeedResolveResult {
  const isLocalHost = loc.hostname === 'localhost' || loc.hostname === '127.0.0.1';
  const urlSeed = new URLSearchParams(loc.search).get('seed');
  let seed: number;
  let dayKey: string | null = null;

  if (isLocalHost && !urlSeed) {
    dayKey = new Date().toISOString().slice(0, 10);
    let storedSeed: string | null = null;
    let storedDay: string | null = null;
    try {
      storedSeed = store?.getItem('gaia-master-seed') ?? null;
      storedDay = store?.getItem('gaia-master-seed-day') ?? null;
    } catch {
      /* private mode */
    }

    if (storedSeed && storedDay === dayKey) {
      seed = parseInt(storedSeed, 10);
    } else {
      seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
      try {
        store?.setItem('gaia-master-seed', String(seed));
        store?.setItem('gaia-master-seed-day', dayKey);
      } catch {
        /* ignore */
      }
    }
  } else {
    seed = urlSeed
      ? parseInt(urlSeed, 10)
      : crypto.getRandomValues(new Uint32Array(1))[0]!;
  }

  if (!urlSeed && hist) {
    try {
      const u = new URL(loc.href);
      u.searchParams.set('seed', String(seed));
      hist.replaceState(null, '', u);
    } catch {
      /* ignore */
    }
  }

  return { seed, isLocalHost, fromUrl: Boolean(urlSeed), dayKey };
}

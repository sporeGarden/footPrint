// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ONE FLAT CIRCLE OF TIME — amalgamate TIME (sky/zodiac year) + WHEN (Ma / Pangaea).
 *
 * Angle 0° at screen TOP = NOW = aligned with ONE NORTH.
 *
 *   0° → +150°  past sky years     NOW → SKY_MIN (−4000)
 * 150° → +300°  deep WHEN Ma       0 → pangeaMa (Pangaea)
 *   0° → −60°   future sky years   NOW → SKY_MAX (2100)  (stored as 300°…360°)
 *
 * Mutual exclusion: deep Ma ⇒ whenMa > 0 and skyYear pinned at SKY_MIN;
 * sky epoch ⇒ whenMa = 0.
 */
import { formatSkyYear } from './celestial.js';

export const SKY_YEAR_MIN = -4000;
export const SKY_YEAR_MAX = 2100;
export const DEFAULT_PANGEA_MA = 250;

/** Arc extents on the flat circle (degrees clockwise from NOW / north). */
export const ARC = {
  pastSkyEnd: 150,
  /** Pangaea lands just shy of futureStart so arcs don't collide. */
  deepEnd: 299,
  futureStart: 300, // 300→359 = future
} as const;

export type FlatTimeState = {
  skyYear: number;
  whenMa: number;
};

export type FlatTimeTick = {
  angleDeg: number;
  label: string;
  kind: 'now' | 'sky' | 'deep' | 'future';
};

export function nowYear(d = new Date()): number {
  return d.getFullYear();
}

/** Normalize to [0, 360). */
export function normAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Pointer angle from circle center — 0° at TOP (north), clockwise positive
 * (screen: atan2(dx, -dy)).
 */
export function pointerAngleDeg(cx: number, cy: number, x: number, y: number): number {
  return normAngle((Math.atan2(x - cx, cy - y) * 180) / Math.PI);
}

/** Future arc stops shy of 360° so it never collapses onto NOW at 0°. */
const FUTURE_END = 359;

export function stateToAngleDeg(
  state: FlatTimeState,
  pangeaMa = DEFAULT_PANGEA_MA,
  now = nowYear(),
): number {
  const pangea = Math.max(1, pangeaMa);
  if (state.whenMa > 0.5) {
    const u = Math.min(1, Math.max(0, state.whenMa / pangea));
    return ARC.pastSkyEnd + u * (ARC.deepEnd - ARC.pastSkyEnd);
  }
  // exact NOW = top of circle (ONE NORTH)
  if (Math.abs(state.skyYear - now) < 0.5) return 0;
  if (state.skyYear > now) {
    const span = Math.max(1, SKY_YEAR_MAX - now);
    const u = Math.min(1, Math.max(0, (state.skyYear - now) / span));
    // future sits in 300…359 (approaching NOW from the west, never 360)
    return ARC.futureStart + u * (FUTURE_END - ARC.futureStart);
  }
  const span = Math.max(1, now - SKY_YEAR_MIN);
  const u = Math.min(1, Math.max(0, (now - state.skyYear) / span));
  return u * ARC.pastSkyEnd;
}

export function angleDegToState(
  angleDeg: number,
  pangeaMa = DEFAULT_PANGEA_MA,
  now = nowYear(),
): FlatTimeState {
  const a = normAngle(angleDeg);
  const pangea = Math.max(1, pangeaMa);

  // snap near-north to NOW
  if (a < 1 || a > FUTURE_END) {
    return { skyYear: now, whenMa: 0 };
  }
  if (a <= ARC.pastSkyEnd) {
    const u = a / ARC.pastSkyEnd;
    const year = Math.round(now - u * (now - SKY_YEAR_MIN));
    return { skyYear: clampSky(year), whenMa: 0 };
  }
  if (a < ARC.futureStart) {
    // deep WHEN 150…299
    const u = (a - ARC.pastSkyEnd) / (ARC.deepEnd - ARC.pastSkyEnd);
    const ma = Math.min(1, Math.max(0, u)) * pangea;
    return { skyYear: SKY_YEAR_MIN, whenMa: Math.round(ma * 2) / 2 };
  }
  // future sky 300…359
  const u = (a - ARC.futureStart) / (FUTURE_END - ARC.futureStart);
  const year = Math.round(now + u * (SKY_YEAR_MAX - now));
  return { skyYear: clampSky(year), whenMa: 0 };
}

function clampSky(y: number): number {
  return Math.max(SKY_YEAR_MIN, Math.min(SKY_YEAR_MAX, y));
}

export function flatTimeLabel(
  state: FlatTimeState,
  pangeaMa = DEFAULT_PANGEA_MA,
): string {
  if (state.whenMa >= pangeaMa - 1) return 'PANGAEA';
  if (state.whenMa > 0.5) return `${state.whenMa.toFixed(0)} Ma`;
  if (Math.abs(state.skyYear - nowYear()) < 1) return 'NOW';
  return formatSkyYear(state.skyYear);
}

export function flatTimeKind(
  state: FlatTimeState,
): 'now' | 'sky' | 'deep' | 'future' {
  if (state.whenMa > 0.5) return 'deep';
  const n = nowYear();
  if (Math.abs(state.skyYear - n) < 1) return 'now';
  if (state.skyYear > n) return 'future';
  return 'sky';
}

/** Fixed ticks around the dial for paint. */
export function flatTimeTicks(pangeaMa = DEFAULT_PANGEA_MA, now = nowYear()): FlatTimeTick[] {
  return [
    { angleDeg: 0, label: 'NOW', kind: 'now' },
    {
      angleDeg: stateToAngleDeg({ skyYear: 0, whenMa: 0 }, pangeaMa, now),
      label: '1 CE',
      kind: 'sky',
    },
    {
      angleDeg: stateToAngleDeg({ skyYear: SKY_YEAR_MIN, whenMa: 0 }, pangeaMa, now),
      label: '−4k',
      kind: 'sky',
    },
    {
      angleDeg: stateToAngleDeg({ skyYear: SKY_YEAR_MIN, whenMa: pangeaMa / 2 }, pangeaMa, now),
      label: `${(pangeaMa / 2).toFixed(0)} Ma`,
      kind: 'deep',
    },
    {
      angleDeg: stateToAngleDeg({ skyYear: SKY_YEAR_MIN, whenMa: pangeaMa }, pangeaMa, now),
      label: 'Pangaea',
      kind: 'deep',
    },
    {
      angleDeg: stateToAngleDeg({ skyYear: SKY_YEAR_MAX, whenMa: 0 }, pangeaMa, now),
      label: String(SKY_YEAR_MAX),
      kind: 'future',
    },
  ];
}

/** Nudge state along the circle (signed steps; + = clockwise = pastward). */
export function nudgeFlatTime(
  state: FlatTimeState,
  steps: number,
  pangeaMa = DEFAULT_PANGEA_MA,
  stepDeg = 4,
): FlatTimeState {
  const a = stateToAngleDeg(state, pangeaMa);
  return angleDegToState(a + steps * stepDeg, pangeaMa);
}

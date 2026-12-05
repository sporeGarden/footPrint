// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  ARC,
  SKY_YEAR_MAX,
  SKY_YEAR_MIN,
  angleDegToState,
  flatTimeKind,
  flatTimeLabel,
  nudgeFlatTime,
  pointerAngleDeg,
  stateToAngleDeg,
} from './flat-time.js';

describe('flat-time · ONE FLAT CIRCLE', () => {
  const now = 2026;
  const pangea = 250;

  it('NOW sits at top (0°) — aligned with ONE NORTH', () => {
    expect(stateToAngleDeg({ skyYear: now, whenMa: 0 }, pangea, now)).toBe(0);
    expect(flatTimeKind({ skyYear: now, whenMa: 0 })).toBe('now');
    expect(flatTimeLabel({ skyYear: now, whenMa: 0 }, pangea)).toBe('NOW');
  });

  it('past sky years occupy 0→150° clockwise', () => {
    const a = stateToAngleDeg({ skyYear: SKY_YEAR_MIN, whenMa: 0 }, pangea, now);
    expect(a).toBeCloseTo(ARC.pastSkyEnd, 5);
    const back = angleDegToState(a, pangea, now);
    expect(back.whenMa).toBe(0);
    expect(back.skyYear).toBe(SKY_YEAR_MIN);
  });

  it('deep WHEN occupies 150→300° and pins sky to min', () => {
    const a = stateToAngleDeg({ skyYear: SKY_YEAR_MIN, whenMa: pangea }, pangea, now);
    expect(a).toBeCloseTo(ARC.deepEnd, 5);
    const back = angleDegToState(a, pangea, now);
    expect(back.whenMa).toBe(pangea);
    expect(back.skyYear).toBe(SKY_YEAR_MIN);
    expect(flatTimeLabel(back, pangea)).toBe('PANGAEA');
  });

  it('future sky occupies 300→360°', () => {
    const a = stateToAngleDeg({ skyYear: SKY_YEAR_MAX, whenMa: 0 }, pangea, now);
    expect(a).toBeGreaterThanOrEqual(ARC.futureStart);
    const back = angleDegToState(a, pangea, now);
    expect(back.whenMa).toBe(0);
    expect(back.skyYear).toBe(SKY_YEAR_MAX);
  });

  it('round-trips mid sky past through the circle', () => {
    const mid = Math.round((now + SKY_YEAR_MIN) / 2);
    const a = stateToAngleDeg({ skyYear: mid, whenMa: 0 }, pangea, now);
    const back = angleDegToState(a, pangea, now);
    expect(back.whenMa).toBe(0);
    expect(Math.abs(back.skyYear - mid)).toBeLessThanOrEqual(2);
  });

  it('pointer angle: top of circle = 0° (north)', () => {
    expect(pointerAngleDeg(50, 50, 50, 10)).toBeCloseTo(0, 5);
  });

  it('nudge clockwise moves into the past', () => {
    const next = nudgeFlatTime({ skyYear: now, whenMa: 0 }, 5, pangea, 4);
    expect(next.skyYear).toBeLessThan(now);
    expect(next.whenMa).toBe(0);
  });
});

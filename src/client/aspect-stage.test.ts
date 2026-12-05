// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  LANDSCAPE_ASPECT,
  PORTRAIT_ASPECT,
  DESKTOP_ASPECT,
  MOBILE_ASPECT,
  computeStageFrame,
  detectAspectMode,
  fitAspectBox,
  setAspectForce,
} from './aspect-stage.js';

describe('aspect-stage', () => {
  it('landscape is 16:9 and portrait is 90° cant 9:16', () => {
    expect(LANDSCAPE_ASPECT).toBeCloseTo(16 / 9, 6);
    expect(PORTRAIT_ASPECT).toBeCloseTo(9 / 16, 6);
    expect(LANDSCAPE_ASPECT * PORTRAIT_ASPECT).toBeCloseTo(1, 6);
    expect(DESKTOP_ASPECT).toBe(LANDSCAPE_ASPECT);
    expect(MOBILE_ASPECT).toBe(PORTRAIT_ASPECT);
  });

  it('detects by orientation — not device class', () => {
    setAspectForce('auto');
    expect(detectAspectMode(1920, 1080)).toBe('landscape'); // wide monitor
    expect(detectAspectMode(1080, 1920)).toBe('portrait'); // monitor stood up
    expect(detectAspectMode(390, 844)).toBe('portrait'); // phone
    expect(detectAspectMode(844, 390)).toBe('landscape'); // phone rotated
  });

  it('force overrides viewport', () => {
    setAspectForce('portrait');
    expect(detectAspectMode(1920, 1080)).toBe('portrait');
    setAspectForce('landscape');
    expect(detectAspectMode(390, 844)).toBe('landscape');
    setAspectForce('auto');
  });

  it('fits 16:9 inside a wide viewport (pillarbox)', () => {
    const box = fitAspectBox(2000, 900, LANDSCAPE_ASPECT);
    expect(box.height).toBe(900);
    expect(box.width).toBe(Math.round(900 * (16 / 9)));
    expect(box.left).toBeGreaterThan(0);
  });

  it('fits 9:16 inside a tall viewport', () => {
    const box = fitAspectBox(400, 800, PORTRAIT_ASPECT);
    expect(box.width).toBe(400);
    expect(box.height).toBe(Math.round(400 / (9 / 16)));
  });

  it('computeStageFrame picks ratio by orientation', () => {
    setAspectForce('auto');
    const land = computeStageFrame(1600, 900);
    expect(land.mode).toBe('landscape');
    expect(land.ratio).toBeCloseTo(LANDSCAPE_ASPECT, 6);
    const port = computeStageFrame(400, 800);
    expect(port.mode).toBe('portrait');
    expect(port.ratio).toBeCloseTo(PORTRAIT_ASPECT, 6);
  });
});

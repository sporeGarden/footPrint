// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * LUNA — celestial mirror (Ptolemy · old mathematicians · sea longitude).
 *
 * Law:
 *   ☉ illuminates → ⊕ Earth sees → ☾ Luna mirrors.
 *   The galaxy crescent (MW limb) is the same gesture at celestial scale.
 *   COUNTER-IMPOSE: Luna's dark bite faces opposite the MW dense crescent
 *   (mirror inverts — as above, so below).
 *
 * Sea navigation: lunar-distance method = remote timekeeping at sea
 * (longitude before chronometers; Harrison completes the clock).
 */
import { moonPhase, type MoonPhase } from '../astro.js';

export type CrescentSeat = 'luna' | 'mw' | 'universe' | 'earth-sea';

export type LunaMirrorState = {
  readonly phase: MoonPhase;
  /** radians — direction of Luna's lit limb (phase bite offset axis) */
  readonly lunaLitAngle: number;
  /** radians — MW dense crescent limb (counter-imposed = lit + π) */
  readonly mwCrescentAngle: number;
  /** radians — far-universe/CMB limb echo (same as Luna lit — align, not counter) */
  readonly universeAlignAngle: number;
  readonly law: string;
};

/** Phase fraction 0..1 → lit-limb axis on a disk (0 = +X). */
export function lunaLitAngleFromPhase(fraction: number): number {
  // New → dark; waxing → lit grows from right; full → all lit; waning → lit shrinks.
  // Use illuminated fraction to place the terminator axis.
  return (fraction - 0.5) * Math.PI;
}

export function lunaMirrorState(dt: Date = new Date()): LunaMirrorState {
  const phase = moonPhase(dt);
  const lunaLitAngle = lunaLitAngleFromPhase(phase.fraction);
  const mwCrescentAngle = lunaLitAngle + Math.PI; // COUNTER-IMPOSE
  const universeAlignAngle = lunaLitAngle; // far sky aligns with lit (Sun→mirror chain)
  return {
    phase,
    lunaLitAngle,
    mwCrescentAngle,
    universeAlignAngle,
    law: '☉→⊕→☾ mirror · MW crescent COUNTER-IMPOSES Luna · sea lunar-distance = remote time',
  };
}

/** Draw a foreshortened crescent rim (dense limb) on an ellipse. */
export function drawCrescentLimb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  limbAngle: number,
  opts: {
    color?: string;
    width?: number;
    span?: number; // radians of arc around limb
    label?: string;
  } = {},
): void {
  const color = opts.color ?? 'rgba(232,240,255,0.85)';
  const width = opts.width ?? 2.2;
  const span = opts.span ?? Math.PI * 0.85;
  const a0 = limbAngle - span / 2;
  const a1 = limbAngle + span / 2;
  ctx.beginPath();
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    const x = cx + Math.cos(t) * rx;
    const y = cy + Math.sin(t) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();

  // soft glow on dense limb
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    const x = cx + Math.cos(t) * rx;
    const y = cy + Math.sin(t) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color.replace(/[\d.]+\)$/, '0.25)');
  ctx.lineWidth = width * 4;
  ctx.stroke();

  if (opts.label) {
    const lx = cx + Math.cos(limbAngle) * rx * 0.92;
    const ly = cy + Math.sin(limbAngle) * ry * 0.92;
    ctx.fillStyle = color;
    ctx.font = '9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, lx, ly);
  }
}

/** Tiny Luna glyph with phase bite — the mirror pin. */
export function drawLunaMirrorPin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fraction: number,
  label = '☾ LUNA MIRROR',
): void {
  ctx.fillStyle = '#c0c8d4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,10,16,0.85)';
  ctx.beginPath();
  ctx.arc(x + (0.5 - fraction) * r * 2, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,240,255,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(192,200,212,0.95)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + r + 6, y + 3);
}

export const LUNA_MIRROR_SEATS: readonly { id: CrescentSeat; note: string }[] = [
  { id: 'luna', note: 'Orrery ☾ — phase bite · Ptolemy lunar theory' },
  { id: 'mw', note: 'Galaxy MW limb — COUNTER-IMPOSES Luna lit' },
  { id: 'universe', note: 'Far rings / CMB echo — ALIGNS with Luna lit (Sun chain)' },
  { id: 'earth-sea', note: 'Sea lunar-distance · longitude · remote timekeeping' },
];

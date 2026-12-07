// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Flat circle of time — one dial that amalgamates TIME + WHEN.
 * NOW at top (= ONE NORTH). Drag clockwise into past sky → deep Ma.
 */
import './flat-time-circle.css';
import {
  ARC,
  DEFAULT_PANGEA_MA,
  type FlatTimeState,
  flatTimeKind,
  flatTimeLabel,
  flatTimeTicks,
  normAngle,
  pointerAngleDeg,
  stateToAngleDeg,
  angleDegToState,
} from './flat-time.js';

export type FlatTimeCircleApi = {
  el: HTMLElement;
  setState: (state: FlatTimeState) => void;
  setPangeaMa: (ma: number) => void;
  getState: () => FlatTimeState;
  destroy: () => void;
};

export type FlatTimeCircleOpts = {
  initial?: FlatTimeState;
  pangeaMa?: number;
  onChange: (state: FlatTimeState) => void;
};

export function mountFlatTimeCircle(
  host: HTMLElement,
  opts: FlatTimeCircleOpts,
): FlatTimeCircleApi {
  let pangeaMa = opts.pangeaMa ?? DEFAULT_PANGEA_MA;
  let state: FlatTimeState = opts.initial ?? {
    skyYear: new Date().getFullYear(),
    whenMa: 0,
  };
  let dragging = false;

  const root = document.createElement('div');
  root.className = 'fp-flat-time';
  root.title =
    'ONE FLAT CIRCLE OF TIME · 2D↔3D bisect · NOW at N · clockwise = past sky → Ma / Pangaea (morphs the sphere) · from orrery/galaxy deep WHEN steps onto the globe';

  const canvas = document.createElement('canvas');
  canvas.width = 120;
  canvas.height = 120;
  canvas.className = 'fp-flat-time-canvas';
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', 'Flat circle of time');
  root.appendChild(canvas);

  const read = document.createElement('div');
  read.className = 'fp-flat-time-read';
  root.appendChild(read);

  const sub = document.createElement('div');
  sub.className = 'fp-flat-time-sub';
  sub.textContent = 'TIME · WHEN · one circle';
  root.appendChild(sub);

  host.appendChild(root);

  const ctx = canvas.getContext('2d');

  function paint(): void {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.42;
    ctx.clearRect(0, 0, w, h);

    // disc
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8, 12, 18, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 51, 64, 0.95)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // arc wedges: past sky (gold) · deep (cyan) · future (soft violet)
    const wedge = (fromDeg: number, toDeg: number, color: string): void => {
      const a0 = ((fromDeg - 90) * Math.PI) / 180;
      const a1 = ((toDeg - 90) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1, false);
      ctx.strokeStyle = color;
      ctx.lineWidth = 7;
      ctx.lineCap = 'butt';
      ctx.stroke();
    };
    wedge(0, ARC.pastSkyEnd, 'rgba(242, 200, 90, 0.55)');
    wedge(ARC.pastSkyEnd, ARC.deepEnd, 'rgba(88, 166, 255, 0.55)');
    wedge(ARC.futureStart, 360, 'rgba(180, 140, 220, 0.45)');

    // tick marks + labels
    ctx.font = '7px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const tick of flatTimeTicks(pangeaMa)) {
      const rad = ((tick.angleDeg - 90) * Math.PI) / 180;
      const ix = cx + Math.cos(rad) * (r - 4);
      const iy = cy + Math.sin(rad) * (r - 4);
      const ox = cx + Math.cos(rad) * (r + 1);
      const oy = cy + Math.sin(rad) * (r + 1);
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
      ctx.strokeStyle =
        tick.kind === 'now'
          ? '#f5f6fa'
          : tick.kind === 'deep'
            ? 'rgba(88,166,255,0.9)'
            : 'rgba(242,200,90,0.85)';
      ctx.lineWidth = tick.kind === 'now' ? 2 : 1;
      ctx.stroke();
      if (tick.kind === 'now' || tick.kind === 'deep' || tick.label === '−4k') {
        const lx = cx + Math.cos(rad) * (r - 14);
        const ly = cy + Math.sin(rad) * (r - 14);
        ctx.fillStyle =
          tick.kind === 'now' ? '#f5f6fa' : tick.kind === 'deep' ? '#8ec7ff' : '#f2c85a';
        ctx.fillText(tick.label, lx, ly);
      }
    }

    // NOW north pip (top)
    ctx.beginPath();
    ctx.moveTo(cx, cy - r - 2);
    ctx.lineTo(cx - 4, cy - r + 6);
    ctx.lineTo(cx + 4, cy - r + 6);
    ctx.closePath();
    ctx.fillStyle = '#f5f6fa';
    ctx.fill();

    // needle
    const ang = stateToAngleDeg(state, pangeaMa);
    const nrad = ((ang - 90) * Math.PI) / 180;
    const nx = cx + Math.cos(nrad) * (r - 8);
    const ny = cy + Math.sin(nrad) * (r - 8);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = '#f5f6fa';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
    const kind = flatTimeKind(state);
    ctx.fillStyle =
      kind === 'deep' ? '#58a6ff' : kind === 'future' ? '#c4a0e8' : '#f2c85a';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // hub
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#f5f6fa';
    ctx.fill();

    read.textContent = flatTimeLabel(state, pangeaMa);
    read.dataset['kind'] = kind;
    canvas.setAttribute('aria-valuetext', read.textContent);
  }

  function applyFromPointer(clientX: number, clientY: number): void {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const ang = pointerAngleDeg(canvas.width / 2, canvas.height / 2, x, y);
    state = angleDegToState(ang, pangeaMa);
    paint();
    opts.onChange(state);
  }

  const onDown = (e: PointerEvent): void => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    root.classList.add('fp-flat-time-dragging');
    applyFromPointer(e.clientX, e.clientY);
  };
  const onMove = (e: PointerEvent): void => {
    if (!dragging) return;
    applyFromPointer(e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent): void => {
    dragging = false;
    root.classList.remove('fp-flat-time-dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const a = stateToAngleDeg(state, pangeaMa);
      const delta = e.deltaY > 0 ? 6 : -6;
      state = angleDegToState(normAngle(a + delta), pangeaMa);
      paint();
      opts.onChange(state);
    },
    { passive: false },
  );

  paint();

  return {
    el: root,
    setState: (next) => {
      state = next;
      paint();
    },
    setPangeaMa: (ma) => {
      pangeaMa = Math.max(1, ma);
      paint();
    },
    getState: () => ({ ...state }),
    destroy: () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      root.remove();
    },
  };
}

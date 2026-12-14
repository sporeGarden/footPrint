// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * FootPrint stage ratios follow ORIENTATION (device-agnostic):
 *   R / landscape · 16:9  — desk browser · monitors often · phones when rotated
 *   L / portrait  · 9:16  — mobile browser · phones often · monitors when stood up
 *   Gaia square   · 1:1   — 9:9 ≡ 16:16 (same square, counted in L or R units)
 *
 * Same frame, reoriented. Force with ?aspect=landscape|portrait or tap the chip.
 * Aliases: desktop→landscape · mobile→portrait · gaia→square (HUD triad; FootPrint stage stays L/R).
 */
export const LANDSCAPE_ASPECT = 16 / 9;
export const PORTRAIT_ASPECT = 9 / 16; // 90° cant of 16:9

/** @deprecated use LANDSCAPE_ASPECT */
export const DESKTOP_ASPECT = LANDSCAPE_ASPECT;
/** @deprecated use PORTRAIT_ASPECT */
export const MOBILE_ASPECT = PORTRAIT_ASPECT;

export type AspectMode = 'landscape' | 'portrait';
export type AspectForce = AspectMode | 'auto';

export type StageFrame = {
  mode: AspectMode;
  /** Target width/height ratio for the stage (w/h). */
  ratio: number;
  width: number;
  height: number;
  left: number;
  top: number;
  viewportW: number;
  viewportH: number;
  forced: boolean;
};

const ORIENT_MQ = '(orientation: portrait)';
const FORCE_KEY = 'footprint_aspect_force';

let forceMode: AspectForce = 'auto';

function normalizeForce(raw: string | null): AspectForce | null {
  if (raw === 'landscape' || raw === 'portrait' || raw === 'auto') return raw;
  if (raw === 'desktop') return 'landscape';
  if (raw === 'mobile') return 'portrait';
  return null;
}

export function getAspectForce(): AspectForce {
  return forceMode;
}

export function setAspectForce(mode: AspectForce): void {
  forceMode = mode;
  try {
    if (mode === 'auto') localStorage.removeItem(FORCE_KEY);
    else localStorage.setItem(FORCE_KEY, mode);
  } catch {
    /* ignore */
  }
  if (typeof location !== 'undefined') {
    const u = new URL(location.href);
    if (mode === 'auto') u.searchParams.delete('aspect');
    else u.searchParams.set('aspect', mode);
    history.replaceState({}, '', u.toString());
  }
}

function readInitialForce(): AspectForce {
  if (typeof location !== 'undefined') {
    const fromQ = normalizeForce(new URLSearchParams(location.search).get('aspect'));
    if (fromQ) return fromQ;
  }
  try {
    const fromLs = normalizeForce(localStorage.getItem(FORCE_KEY));
    if (fromLs && fromLs !== 'auto') return fromLs;
  } catch {
    /* ignore */
  }
  return 'auto';
}

/**
 * Orientation only — not device class.
 * Tall viewport / portrait MQ → 9:16 · wide → 16:9.
 * Works for phone, tablet, and monitors stood on end.
 */
export function detectAspectMode(
  vw = typeof window !== 'undefined' ? window.innerWidth : 1280,
  vh = typeof window !== 'undefined' ? window.innerHeight : 720,
): AspectMode {
  if (forceMode === 'landscape') return 'landscape';
  if (forceMode === 'portrait') return 'portrait';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia(ORIENT_MQ).matches) return 'portrait';
  }
  // Portrait when taller than wide (monitor or phone)
  if (vh > vw * 1.02) return 'portrait';
  return 'landscape';
}

/** Fit a ratio box inside the viewport (letterbox / pillarbox). */
export function fitAspectBox(
  vw: number,
  vh: number,
  ratio: number,
): { width: number; height: number; left: number; top: number } {
  const viewRatio = vw / Math.max(1, vh);
  let width: number;
  let height: number;
  if (viewRatio > ratio) {
    height = vh;
    width = Math.round(vh * ratio);
  } else {
    width = vw;
    height = Math.round(vw / ratio);
  }
  return {
    width,
    height,
    left: Math.round((vw - width) / 2),
    top: Math.round((vh - height) / 2),
  };
}

export function computeStageFrame(
  vw = typeof window !== 'undefined' ? window.innerWidth : 1280,
  vh = typeof window !== 'undefined' ? window.innerHeight : 720,
): StageFrame {
  const mode = detectAspectMode(vw, vh);
  const ratio = mode === 'portrait' ? PORTRAIT_ASPECT : LANDSCAPE_ASPECT;
  const chromeH = mode === 'portrait' ? 90 : 74;
  const usableH = Math.max(240, vh - chromeH);
  const box = fitAspectBox(vw, usableH, ratio);
  return {
    mode,
    ratio,
    viewportW: vw,
    viewportH: vh,
    forced: forceMode !== 'auto',
    width: box.width,
    height: box.height,
    left: box.left,
    top: box.top,
  };
}

/** Apply body classes + CSS vars for the current stage. */
export function applyAspectStage(frame?: StageFrame): StageFrame {
  const f = frame ?? computeStageFrame();
  if (typeof document === 'undefined') return f;
  const { body } = document;
  const isPortrait = f.mode === 'portrait';
  body.classList.toggle('fp-aspect-landscape', !isPortrait);
  body.classList.toggle('fp-aspect-portrait', isPortrait);
  // Back-compat aliases (desktop=landscape · mobile=portrait)
  body.classList.toggle('fp-aspect-desktop', !isPortrait);
  body.classList.toggle('fp-aspect-mobile', isPortrait);
  body.classList.toggle('fp-aspect-forced', f.forced);
  body.dataset['fpAspect'] = f.mode;
  const root = document.documentElement;
  root.style.setProperty('--fp-aspect', String(f.ratio));
  root.style.setProperty('--fp-stage-w', `${String(f.width)}px`);
  root.style.setProperty('--fp-stage-h', `${String(f.height)}px`);
  root.style.setProperty('--fp-stage-left', `${String(f.left)}px`);
  root.style.setProperty('--fp-stage-top', `${String(f.top)}px`);
  root.style.setProperty('--fp-aspect-label', isPortrait ? '9:16' : '16:9');
  return f;
}

function cycleForce(): AspectForce {
  // auto → landscape → portrait → auto
  if (forceMode === 'auto') return 'landscape';
  if (forceMode === 'landscape') return 'portrait';
  return 'auto';
}

function ensureAspectChip(mode: AspectMode, forced: boolean): void {
  let chip = document.getElementById('fp-aspect-chip');
  if (!chip) {
    chip = document.createElement('button');
    chip.id = 'fp-aspect-chip';
    chip.type = 'button';
    chip.title =
      'Tap: landscape 16:9 ↔ portrait 9:16 · phone OR monitor · same frame reoriented';
    document.body.appendChild(chip);
    chip.addEventListener('click', () => {
      setAspectForce(cycleForce());
      window.dispatchEvent(new Event('footprint:aspect-force'));
    });
  }
  chip.textContent = forced ? `${mode} ★` : mode;
}

export function initAspectStage(): () => void {
  forceMode = readInitialForce();
  const sync = (): void => {
    const frame = applyAspectStage();
    ensureAspectChip(frame.mode, frame.forced);
    window.dispatchEvent(new CustomEvent('footprint:aspect-changed', { detail: frame }));
  };
  sync();
  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', sync);
  window.addEventListener('footprint:aspect-force', sync);
  const mq = window.matchMedia(ORIENT_MQ);
  const onMq = (): void => {
    sync();
  };
  if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
  else mq.addListener(onMq);
  return () => {
    window.removeEventListener('resize', sync);
    window.removeEventListener('orientationchange', sync);
    window.removeEventListener('footprint:aspect-force', sync);
    if (typeof mq.removeEventListener === 'function') mq.removeEventListener('change', onMq);
    else mq.removeListener(onMq);
  };
}

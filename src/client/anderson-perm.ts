// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Anderson-QS selective permeability — sporePrint three windows.
 *
 *   NULL (k=0)  — void · only the core
 *   SOFT (k⅔)   — flux · show there + needed (hierarchy + KNN)
 *   HARD (k=1)  — crystallized skin · denser but still ordered
 *
 * Law: atmosphere IS the window · show needed · hide the rest behind layers.
 */
import './anderson-perm.css';

export type AndersonPerm = 'null' | 'soft' | 'hard';

export const ANDERSON_K: Record<AndersonPerm, number> = {
  null: 0,
  soft: 2 / 3,
  hard: 1,
};

const STORE = 'fp.anderson.perm';
const EVENT = 'footprint:anderson-perm';

let current: AndersonPerm = 'soft';

export function getAndersonPerm(): AndersonPerm {
  return current;
}

export function setAndersonPerm(next: AndersonPerm): void {
  current = next;
  try {
    localStorage.setItem(STORE, next);
  } catch {
    /* ignore */
  }
  document.documentElement.dataset['fpPerm'] = next;
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { perm: next, k: ANDERSON_K[next] } }),
  );
}

export function initAndersonPerm(): AndersonPerm {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORE);
  } catch {
    saved = null;
  }
  const next: AndersonPerm =
    saved === 'null' || saved === 'soft' || saved === 'hard' ? saved : 'soft';
  setAndersonPerm(next);
  ensurePermChrome();
  return next;
}

export function onAndersonPermChange(fn: (p: AndersonPerm) => void): () => void {
  const handler = ((e: CustomEvent<{ perm: AndersonPerm }>) => {
    fn(e.detail.perm);
  }) as EventListener;
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** Boom · phase transition soft ↔ hard (sporePrint). */
export function andersonBoom(): void {
  setAndersonPerm(current === 'hard' ? 'soft' : 'hard');
}

function ensurePermChrome(): void {
  if (document.getElementById('fp-anderson-perm')) return;
  const el = document.createElement('div');
  el.id = 'fp-anderson-perm';
  el.setAttribute('aria-label', 'Anderson-QS selective permeability');
  el.innerHTML =
    `<span class="fp-perm-label">PERM</span>` +
    (['null', 'soft', 'hard'] as const)
      .map(
        (id) =>
          `<button type="button" data-perm="${id}" title="Anderson-QS ${id} · k=${ANDERSON_K[id].toFixed(2)}">${id.toUpperCase()}</button>`,
      )
      .join('') +
    `<button type="button" data-boom="1" title="Anderson Boom · soft↔hard">BOOM</button>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const p = t.closest('[data-perm]') as HTMLElement | null;
    if (p?.dataset['perm']) {
      const id = p.dataset['perm'];
      if (id === 'null' || id === 'soft' || id === 'hard') setAndersonPerm(id);
    }
    if (t.closest('[data-boom]')) andersonBoom();
    syncChrome();
  });
  syncChrome();
}

function syncChrome(): void {
  const el = document.getElementById('fp-anderson-perm');
  if (!el) return;
  el.querySelectorAll('[data-perm]').forEach((b) => {
    b.classList.toggle('on', (b as HTMLElement).dataset['perm'] === current);
  });
}

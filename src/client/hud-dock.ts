// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * HUD docks — Layers / Properties float above the full-sky canvas.
 * Close · collapse · drag · snap to corners. Persists per panel.
 */
import './hud-dock.css';

const STORE_KEY = 'fp_hud_docks_v1';

type Corner = 'tl' | 'tr' | 'bl' | 'br';
type DockState = {
  hidden: boolean;
  collapsed: boolean;
  x: number;
  y: number;
  corner?: Corner;
};

type DockLayout = Record<string, DockState>;

const CORNER_PAD = 12;
const TOOLBAR_H = () => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--toolbar-h');
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : 48;
};
const STATUS_H = 28;

function loadLayout(): DockLayout {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as DockLayout;
  } catch {
    return {};
  }
}

function saveLayout(layout: DockLayout): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(layout));
  } catch {
    /* ignore quota */
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function cornerPos(corner: Corner, w: number, h: number): { x: number; y: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const top = TOOLBAR_H() + CORNER_PAD;
  const bottom = vh - STATUS_H - CORNER_PAD - h;
  const left = CORNER_PAD;
  const right = vw - CORNER_PAD - w;
  switch (corner) {
    case 'tl':
      return { x: left, y: top };
    case 'tr':
      return { x: right, y: top };
    case 'bl':
      return { x: left, y: bottom };
    case 'br':
      return { x: right, y: bottom };
  }
}

function nearestCorner(x: number, y: number, w: number, h: number): Corner {
  const spots: { c: Corner; d: number }[] = (['tl', 'tr', 'bl', 'br'] as Corner[]).map((c) => {
    const p = cornerPos(c, w, h);
    return { c, d: Math.hypot(p.x - x, p.y - y) };
  });
  spots.sort((a, b) => a.d - b.d);
  return spots[0]!.c;
}

function applyPos(el: HTMLElement, x: number, y: number): void {
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  el.style.right = 'auto';
  el.style.bottom = 'auto';
}

type DockOpts = {
  id: string;
  el: HTMLElement;
  title: string;
  defaultCorner: Corner;
};

const docks = new Map<string, { el: HTMLElement; chrome: HTMLElement }>();
let layout: DockLayout = {};
let reopenBar: HTMLElement | null = null;
let snapGuide: HTMLElement | null = null;
let active = false;

function ensureChrome(): void {
  if (!reopenBar) {
    reopenBar = document.createElement('div');
    reopenBar.id = 'fp-hud-reopen';
    document.body.appendChild(reopenBar);
  }
  if (!snapGuide) {
    snapGuide = document.createElement('div');
    snapGuide.className = 'fp-hud-snap-guide';
    document.body.appendChild(snapGuide);
  }
}

function refreshReopen(): void {
  if (!reopenBar) return;
  reopenBar.innerHTML = '';
  for (const [id, { el }] of docks) {
    if (!el.classList.contains('fp-hud-hidden')) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = id === 'layers' ? 'Layers' : id === 'props' ? 'Properties' : id;
    btn.title = `Show ${btn.textContent} panel`;
    btn.addEventListener('click', () => setHidden(id, false));
    reopenBar.appendChild(btn);
  }
}

function persist(id: string, el: HTMLElement): void {
  const st = layout[id] ?? {
    hidden: false,
    collapsed: false,
    x: 12,
    y: TOOLBAR_H() + 10,
  };
  st.hidden = el.classList.contains('fp-hud-hidden');
  st.collapsed = el.classList.contains('fp-hud-collapsed');
  st.x = parseFloat(el.style.left) || st.x;
  st.y = parseFloat(el.style.top) || st.y;
  layout[id] = st;
  saveLayout(layout);
}

function setHidden(id: string, hidden: boolean): void {
  const d = docks.get(id);
  if (!d) return;
  d.el.classList.toggle('fp-hud-hidden', hidden);
  // props also uses .collapsed for empty state — keep dock usable
  if (id === 'props' && !hidden) d.el.classList.remove('collapsed');
  persist(id, d.el);
  refreshReopen();
}

function setCollapsed(id: string, collapsed: boolean): void {
  const d = docks.get(id);
  if (!d) return;
  d.el.classList.toggle('fp-hud-collapsed', collapsed);
  const btn = d.chrome.querySelector<HTMLButtonElement>('[data-hud="collapse"]');
  if (btn) btn.textContent = collapsed ? '▢' : '—';
  persist(id, d.el);
}

function wireDrag(id: string, el: HTMLElement, chrome: HTMLElement): void {
  let dragging = false;
  let ox = 0;
  let oy = 0;

  const onMove = (e: PointerEvent): void => {
    if (!dragging) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let x = e.clientX - ox;
    let y = e.clientY - oy;
    x = clamp(x, 0, window.innerWidth - w);
    y = clamp(y, TOOLBAR_H(), window.innerHeight - STATUS_H - 40);
    applyPos(el, x, y);

    const corner = nearestCorner(x, y, w, h);
    const snap = cornerPos(corner, w, h);
    const near = Math.hypot(snap.x - x, snap.y - y) < 56;
    if (snapGuide) {
      snapGuide.classList.toggle('show', near);
      if (near) {
        snapGuide.style.left = `${snap.x}px`;
        snapGuide.style.top = `${snap.y}px`;
        snapGuide.style.width = `${w}px`;
        snapGuide.style.height = `${Math.min(h, 120)}px`;
      }
    }
  };

  const onUp = (e: PointerEvent): void => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('fp-hud-dragging');
    chrome.releasePointerCapture(e.pointerId);
    snapGuide?.classList.remove('show');
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let x = parseFloat(el.style.left) || 0;
    let y = parseFloat(el.style.top) || 0;
    const corner = nearestCorner(x, y, w, h);
    const snap = cornerPos(corner, w, h);
    if (Math.hypot(snap.x - x, snap.y - y) < 72) {
      x = snap.x;
      y = snap.y;
      applyPos(el, x, y);
      if (layout[id]) layout[id]!.corner = corner;
    }
    persist(id, el);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };

  chrome.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragging = true;
    el.classList.add('fp-hud-dragging');
    const rect = el.getBoundingClientRect();
    ox = e.clientX - rect.left;
    oy = e.clientY - rect.top;
    chrome.setPointerCapture(e.pointerId);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

function mountDock(opts: DockOpts): void {
  const { id, el, title, defaultCorner } = opts;
  el.classList.add('fp-hud-dock');

  // wrap existing children in body
  let body = el.querySelector<HTMLElement>(':scope > .fp-hud-body');
  if (!body) {
    body = document.createElement('div');
    body.className = 'fp-hud-body';
    while (el.firstChild) body.appendChild(el.firstChild);
    el.appendChild(body);
  }

  let chrome = el.querySelector<HTMLElement>(':scope > .fp-hud-chrome');
  if (!chrome) {
    chrome = document.createElement('div');
    chrome.className = 'fp-hud-chrome';
    chrome.innerHTML =
      `<span class="fp-hud-title">${title}</span>` +
      `<button type="button" data-hud="collapse" title="Collapse">—</button>` +
      `<button type="button" data-hud="close" title="Close panel">×</button>`;
    el.insertBefore(chrome, body);
  }

  chrome.querySelector('[data-hud="close"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setHidden(id, true);
  });
  chrome.querySelector('[data-hud="collapse"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setCollapsed(id, !el.classList.contains('fp-hud-collapsed'));
  });

  // Section fold for layer panel headers
  if (id === 'layers') {
    body.querySelectorAll<HTMLElement>('.panel-header').forEach((head) => {
      if (head.dataset['hudSec']) return;
      head.dataset['hudSec'] = '1';
      head.classList.add('fp-hud-section-head');
      const section = document.createElement('div');
      section.className = 'fp-hud-section';
      const parent = head.parentElement;
      if (!parent) return;
      // group header + following siblings until next header
      const nodes: Node[] = [];
      let n: Node | null = head.nextSibling;
      while (n && !(n instanceof HTMLElement && n.classList.contains('panel-header'))) {
        nodes.push(n);
        n = n.nextSibling;
      }
      head.replaceWith(section);
      section.appendChild(head);
      const secBody = document.createElement('div');
      secBody.className = 'fp-hud-sec-body';
      for (const node of nodes) secBody.appendChild(node);
      section.appendChild(secBody);
      const foldBtn = document.createElement('button');
      foldBtn.type = 'button';
      foldBtn.className = 'fp-hud-sec-btn';
      foldBtn.textContent = '▾';
      foldBtn.title = 'Fold section';
      head.appendChild(foldBtn);
      const toggle = (): void => {
        section.classList.toggle('fp-hud-sec-collapsed');
        foldBtn.textContent = section.classList.contains('fp-hud-sec-collapsed') ? '▸' : '▾';
      };
      head.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement).closest('button:not(.fp-hud-sec-btn)')) return;
        if (ev.target === foldBtn || (ev.target as HTMLElement).closest('.fp-hud-sec-btn')) {
          ev.preventDefault();
          toggle();
          return;
        }
        // clicking title also folds; + buttons keep working
        if ((ev.target as HTMLElement).closest('button')) return;
        toggle();
      });
    });
  }

  docks.set(id, { el, chrome });
  wireDrag(id, el, chrome);

  const saved = layout[id];
  const w = el.offsetWidth || 260;
  const h = Math.min(el.offsetHeight || 320, 200);
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    applyPos(el, saved.x, saved.y);
    if (saved.hidden) el.classList.add('fp-hud-hidden');
    if (saved.collapsed) setCollapsed(id, true);
  } else {
    const p = cornerPos(defaultCorner, w, h);
    applyPos(el, p.x, p.y);
  }
}

function enable(): void {
  if (active) {
    refreshReopen();
    return;
  }
  active = true;
  layout = loadLayout();
  ensureChrome();

  const layers = document.getElementById('layer-panel');
  const props = document.getElementById('props-panel');
  if (layers instanceof HTMLElement) {
    mountDock({ id: 'layers', el: layers, title: 'Layers · Places · Sources', defaultCorner: 'tl' });
  }
  if (props instanceof HTMLElement) {
    props.classList.remove('collapsed'); // show dock chrome; content may still be empty
    mountDock({ id: 'props', el: props, title: 'Properties', defaultCorner: 'tr' });
  }
  refreshReopen();
}

function disable(): void {
  if (!active) return;
  active = false;
  for (const [id, { el }] of docks) {
    persist(id, el);
    el.classList.remove(
      'fp-hud-dock',
      'fp-hud-hidden',
      'fp-hud-collapsed',
      'fp-hud-dragging',
    );
    el.style.left = '';
    el.style.top = '';
    el.style.right = '';
    el.style.bottom = '';
    // unwrap chrome/body lightly — leave structure; mercator flex still works
    const chrome = el.querySelector(':scope > .fp-hud-chrome');
    chrome?.remove();
    const body = el.querySelector<HTMLElement>(':scope > .fp-hud-body');
    if (body) {
      while (body.firstChild) el.appendChild(body.firstChild);
      body.remove();
    }
  }
  docks.clear();
  if (reopenBar) reopenBar.innerHTML = '';
  snapGuide?.classList.remove('show');
}

/** Sync docks when member mode changes (globe/solar = float, mercator = docked flex). */
export function syncHudDocks(member: 'mercator' | 'globe' | 'solar'): void {
  if (member === 'mercator') disable();
  else enable();
}

export function initHudDocks(): void {
  layout = loadLayout();
  ensureChrome();
  // If already in globe (earth=1), enable after DOM ready
  if (
    document.body.classList.contains('fp-member-globe') ||
    document.body.classList.contains('fp-member-solar')
  ) {
    enable();
  }
  document.addEventListener('fp-hud-toggle', () => {
    const layers = document.getElementById('layer-panel');
    if (layers instanceof HTMLElement && docks.has('layers')) {
      persist('layers', layers);
      refreshReopen();
    }
  });
  window.addEventListener('resize', () => {
    if (!active) return;
    for (const [id, { el }] of docks) {
      if (el.classList.contains('fp-hud-hidden')) continue;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let x = parseFloat(el.style.left) || CORNER_PAD;
      let y = parseFloat(el.style.top) || TOOLBAR_H() + CORNER_PAD;
      x = clamp(x, 0, window.innerWidth - w);
      y = clamp(y, TOOLBAR_H(), window.innerHeight - STATUS_H - 40);
      applyPos(el, x, y);
      persist(id, el);
    }
  });
}

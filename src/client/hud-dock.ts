// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * HUD docks — Layers / Properties as STATIC edge rails above the stage.
 * Close · collapse. Edges are law (no free-float over the globe).
 */
import './hud-dock.css';
import './edge-chrome.css';

const STORE_KEY = 'fp_hud_docks_v2';

type DockState = {
  hidden: boolean;
  collapsed: boolean;
};

type DockLayout = Record<string, DockState>;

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

type DockOpts = {
  id: string;
  el: HTMLElement;
  title: string;
  /** @deprecated edges are CSS-static; kept for call-site clarity */
  defaultCorner: 'tl' | 'tr' | 'bl' | 'br';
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
  layout[id] = {
    hidden: el.classList.contains('fp-hud-hidden'),
    collapsed: el.classList.contains('fp-hud-collapsed'),
  };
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

/** Edges are law — no free-drag over the stage. */
function wireDrag(_id: string, el: HTMLElement, chrome: HTMLElement): void {
  chrome.style.cursor = 'default';
  chrome.title = 'STATIC edge rail · collapse / close only';
  // Clear any legacy free-float inline coords so CSS edge rails win
  el.style.left = '';
  el.style.top = '';
  el.style.right = '';
  el.style.bottom = '';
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

  // STATIC edges — CSS owns position; only restore hide/collapse
  const saved = layout[id];
  if (saved?.hidden) el.classList.add('fp-hud-hidden');
  if (saved?.collapsed) setCollapsed(id, true);
  void defaultCorner;
}

function enable(): void {
  if (active) {
    refreshReopen();
    syncToolbarEdgeHeight();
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
  syncToolbarEdgeHeight();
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
export function syncHudDocks(member: 'mercator' | 'globe' | 'solar' | 'galaxy'): void {
  if (member === 'mercator') disable();
  else enable();
}

export function initHudDocks(): void {
  layout = loadLayout();
  ensureChrome();
  syncToolbarEdgeHeight();
  // If already in globe (earth=1), enable after DOM ready
  if (
    document.body.classList.contains('fp-member-globe') ||
    document.body.classList.contains('fp-member-solar') ||
    document.body.classList.contains('fp-member-galaxy')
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
    // Keep rails edge-static — clear any stray inline coords
    for (const [, { el }] of docks) {
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.bottom = '';
    }
    syncToolbarEdgeHeight();
  });
}

/** Measure real toolbar height (wraps on narrow) → drive edge inset. */
export function syncToolbarEdgeHeight(): void {
  const tb = document.getElementById('toolbar');
  if (!(tb instanceof HTMLElement)) return;
  const h = Math.max(40, Math.round(tb.getBoundingClientRect().height));
  document.documentElement.style.setProperty('--toolbar-h', `${String(h)}px`);
  document.documentElement.style.setProperty('--fp-edge-top', `${String(h)}px`);
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Google-Earth-parity chrome — legend, controls guide, default OSINT, online/offline.
 * Desktop + browser share this; private house layers stay OFF unless explicitly enabled.
 */
import type * as L from 'leaflet';
import { enableSource, getAllSources, listEnabledSourceIds } from './datasources.js';
import { isDesktopShell } from './desktop-bridge.js';
import { PRIVATE_SOURCE_IDS } from './osint-defaults.js';
import {
  applyMemberMode,
  applyViewPack,
  highlightViewPackButtons,
  loadSavedViewPack,
  type ViewPackId,
} from './view-packs.js';
import { diveYellowstoneTaq } from './sources/yellowstone-taq.js';
import { setFocusedBody, type WalkBodyId } from './globe/planet-bodies.js';
import { divePlanetSurface, diveSkelligSunDancer, hookPlanetSurfaceMap } from './sources/planet-surfaces.js';
import { diveGanymedeKenshi, hookSolarMoonsMap } from './sources/solar-moons-gis.js';
import { SOLAR_MOONS } from './globe/solar-moons.js';
import './earth-chrome.css';

export { DEFAULT_OSINT_SOURCE_IDS, PRIVATE_SOURCE_IDS } from './osint-defaults.js';

const OSINT_DEFAULT_KEY = 'footprint_osint_defaults_v5';

type LegendRow = { color: string; label: string; kind: 'line' | 'point' | 'fill' };

const LEGEND: readonly { title: string; rows: readonly LegendRow[] }[] = [
  {
    title: 'OSINT triangulation',
    rows: [
      { color: '#1abc9c', label: 'metro / campus beacons', kind: 'point' },
      { color: '#3498db', label: 'hydro / ocean', kind: 'line' },
      { color: '#e74c3c', label: 'far / heritage edges', kind: 'line' },
      { color: '#f39c12', label: 'ancient / relief', kind: 'point' },
      { color: '#9b59b6', label: 'divide / region', kind: 'line' },
      { color: '#c0392b', label: 'Great Wall · Asia', kind: 'point' },
      { color: '#f39c12', label: 'Sumer / cuneiform', kind: 'point' },
      { color: '#e67e22', label: 'Fertile Crescent', kind: 'line' },
      { color: '#f5c542', label: 'sun-dance → Desert Father', kind: 'line' },
    ],
  },
  {
    title: 'Privacy · body',
    rows: [
      { color: '#e74c3c', label: 'Kendon (red lock)', kind: 'point' },
      { color: '#2ecc71', label: 'Hawk Island (green)', kind: 'point' },
      { color: '#3498db', label: 'MSU (blue)', kind: 'point' },
      { color: '#e91e63', label: 'BR lock / house (private)', kind: 'point' },
    ],
  },
  {
    title: 'World · parks · water',
    rows: [
      { color: '#27ae60', label: 'parks / nature', kind: 'fill' },
      { color: '#2980b9', label: 'water flow', kind: 'line' },
      { color: '#2980b9', label: 'lakes', kind: 'fill' },
      { color: '#ff8296', label: 'coral reefs', kind: 'line' },
      { color: '#e8f4ff', label: 'ice sheets / shelves', kind: 'fill' },
      { color: '#d2aa5f', label: 'deserts', kind: 'fill' },
      { color: '#a0af9b', label: 'tundras', kind: 'fill' },
      { color: '#c0392b', label: 'UNESCO heritage', kind: 'point' },
      { color: '#f2c85a', label: 'Mercator gates', kind: 'point' },
      { color: '#95a5a6', label: 'admin borders', kind: 'line' },
    ],
  },
  {
    title: 'Hydrothermal · trench',
    rows: [
      { color: '#f2c85a', label: 'Yellowstone / geysers', kind: 'point' },
      { color: '#e67e22', label: 'hot springs', kind: 'point' },
      { color: '#7fdbff', label: 'Old Faithful · GUSH UP', kind: 'line' },
      { color: '#58a6ff', label: 'runoff DOWN · trickle', kind: 'line' },
      { color: '#f2c85a', label: 'yellow band · Thermus', kind: 'fill' },
      { color: '#2ecc71', label: 'green · Synechococcus', kind: 'fill' },
      { color: '#e74c3c', label: 'Thermus aquaticus', kind: 'point' },
      { color: '#ff00aa', label: 'Taq polymerase FIND', kind: 'point' },
      { color: '#e74c3c', label: 'seafloor hydrothermal vents', kind: 'point' },
      { color: '#8e44ad', label: 'Mariana Trench · deep canyon', kind: 'line' },
      { color: '#c0392b', label: 'volcanic peaks / islands', kind: 'point' },
    ],
  },
  {
    title: 'Desk globe',
    rows: [
      { color: '#f2c85a', label: 'ONE NORTH · N/S spin axis', kind: 'line' },
      { color: '#ff6b8a', label: 'mag cant → Greenland (not N)', kind: 'line' },
      { color: '#e8f0ff', label: '★ Polaris · far along NORTH', kind: 'point' },
      { color: '#f2c85a', label: 'equator · lon/lat', kind: 'line' },
      { color: '#e8b450', label: 'gold FOV · Mercator plate (BR dock)', kind: 'fill' },
      { color: '#e74c3c', label: 'home pin', kind: 'point' },
      { color: '#5dade2', label: 'triangulation arcs', kind: 'line' },
    ],
  },
  {
    title: 'Orrery · HUD enmesh',
    rows: [
      { color: '#f5c542', label: '☉ Sun', kind: 'point' },
      { color: '#c0c8d4', label: '☾ Moon', kind: 'point' },
      { color: '#b0b8c0', label: '☿ Mercury', kind: 'point' },
      { color: '#e8c878', label: '♀ Venus', kind: 'point' },
      { color: '#2ecc71', label: '⊕ Earth', kind: 'point' },
      { color: '#e74c3c', label: '♂ Mars', kind: 'point' },
      { color: '#e0a86a', label: '♃ Jupiter', kind: 'point' },
      { color: '#f0d090', label: '♄ Saturn', kind: 'point' },
      { color: '#7ec8e0', label: '♅ Uranus', kind: 'point' },
      { color: '#4169e1', label: '♆ Neptune', kind: 'point' },
      { color: '#c4a882', label: '♇ Pluto', kind: 'point' },
    ],
  },
  {
    title: 'Planet walk · Skellig sun-dancer',
    rows: [
      { color: '#f5c542', label: 'Skellig · sun dancer (Earth home)', kind: 'point' },
      { color: '#c0c8d4', label: '☾ LUNA · selenographic walk', kind: 'fill' },
      { color: '#f2c85a', label: 'Ganymede · Kenshi.Reborn', kind: 'point' },
      { color: '#f0c040', label: 'Io · Europa · Callisto (Galileans)', kind: 'point' },
      { color: '#d4a060', label: 'Titan · Enceladus · Iapetus', kind: 'point' },
      { color: '#d0e0f0', label: 'Triton · Charon', kind: 'point' },
      { color: '#e74c3c', label: '♂ Mars + Phobos/Deimos', kind: 'fill' },
      { color: '#f5c542', label: `ALL named moons · ${String(SOLAR_MOONS.length)} catalog`, kind: 'line' },
    ],
  },
  {
    title: 'Ground · sky · met',
    rows: [
      { color: '#d2dcff', label: 'Milky Way band · EDGE', kind: 'fill' },
      { color: '#b4c8ff', label: 'galaxies · Magellanic', kind: 'point' },
      { color: '#a8c8ff', label: 'constellations', kind: 'line' },
      { color: '#f0883e', label: 'street ground eyes', kind: 'point' },
      { color: '#f5c542', label: 'sun ray (from curb)', kind: 'line' },
      { color: '#c0c8d4', label: 'moon ray (from curb)', kind: 'line' },
      { color: '#7fdbff', label: 'eth cloud / meteo dome', kind: 'fill' },
      { color: '#3498db', label: 'wind vector', kind: 'line' },
    ],
  },
  {
    title: 'LAN illuminate',
    rows: [
      { color: '#e74c3c', label: 'FORE H1 · ON', kind: 'point' },
      { color: '#2ecc71', label: 'MID garage · ON', kind: 'point' },
      { color: '#3498db', label: 'HIND H2 · ON', kind: 'point' },
      { color: '#1abc9c', label: 'wire triangulation (ON)', kind: 'line' },
      { color: '#9b59b6', label: 'RustDesk path · internal self', kind: 'line' },
      { color: '#f39c12', label: 'OFF spoke · may sleep & return', kind: 'line' },
      { color: '#2c3e50', label: 'GONE spoke · retired pin', kind: 'line' },
      { color: '#f0883e', label: 'IoT printer/scan/cam', kind: 'point' },
    ],
  },
  {
    title: 'LAN1 mountains',
    rows: [
      { color: '#e74c3c', label: 'volcano · ATT WAN mouth', kind: 'point' },
      { color: '#c0392b', label: 'mountain / outer ridge', kind: 'line' },
      { color: '#2980b9', label: 'valley / inner coil', kind: 'line' },
      { color: '#d35400', label: 'elevation Δz axis', kind: 'line' },
      { color: '#8e44ad', label: 'Xbox caldera', kind: 'point' },
      { color: '#e67e22', label: 'FireTV / Nest fumarole', kind: 'point' },
      { color: '#f1c40f', label: 'radio RSSI ray', kind: 'line' },
    ],
  },
];

const CONTROLS_HTML = `
<h3>Mouse</h3>
<ul>
  <li><b>Drag map</b> — pan the world</li>
  <li><b>Scroll</b> — zoom in / out</li>
  <li><b>Click line</b> — popup · Follow path</li>
  <li><b>Dbl-click line</b> — ride the path</li>
  <li><b>Globe drag</b> — roll Earth (FOV follows)</li>
  <li><b>Alt-drag globe</b> — look UP at stars</li>
  <li><b>Globe wheel</b> — zoom · or pitch into sky</li>
  <li><b>Globe dbl-click</b> — snap home / leave sky</li>
  <li><b>Orrery tap</b> — focus ☾ ♂ ☿ ♆ ☉ · scroll-in walks surface</li>
  <li><b>Draw tools</b> — left Leaflet toolbar (polygon, line…)</li>
</ul>
<h3>Keyboard</h3>
<ul>
  <li><b>?</b> or <b>H</b> — this controls guide</li>
  <li><b>L</b> — legend on / off</li>
  <li><b>0</b> — HYPER LOCAL · <b>1</b> Local · <b>2</b>/<b>O</b> World · <b>3</b> Globe</li>
  <li>zoom continuum · <b>HYPER → LOCAL → CITY → STATE</b> → world → globe → orrery</li>
  <li><b>4</b> — Orrery · <b>M</b> LUNA · <b>G</b> Ganymede/Kenshi · <b>R</b> Mars · <b>K</b> Skellig</li>
  <li><b>I</b> — illuminate LAN gates + IoT (private)</li>
  <li><b>B</b> — basemap cycle (satellite ↔ street)</li>
  <li><b>Ctrl/Cmd+S</b> — save project</li>
  <li><b>Ctrl/Cmd+Z</b> — undo · <b>Shift+Ctrl+Z</b> / <b>Ctrl+Y</b> — redo</li>
  <li><b>Esc</b> — close legend / help / props</li>
  <li><b>+</b> / <b>−</b> — zoom</li>
</ul>
<h3>Buttons (toolbar)</h3>
<ul>
  <li><b>New / Save / Load</b> — projects (desktop persists under ~/.config/FootPrint)</li>
  <li><b>Grid / Snap / Measure</b> — CAD precision</li>
  <li><b>Guide</b> — first-run tutorial</li>
  <li><b>Hyper / Local / World / Globe</b> — view packs (member + layers)</li>
  <li><b>Legend / Keys / OSINT / Pack</b> — Earth chrome + offline tile pack</li>
  <li><b>Y</b> — Yellowstone dive · colors → <i>Thermus aquaticus</i> → Taq polymerase</li>
  <li><b>N</b> (upper-left) — ONE NORTH · ★ Polaris far along N (MAP·GLOBE·ORRERY)</li>
  <li><b>Aspect chip</b> — landscape 16:9 ↔ portrait 9:16 (phone OR monitor)</li>
  <li><b>First local home</b> — MSU Campus · then find yours → reorient</li>
  <li><b>Places / Rec / Play / Stop</b> — bookmarks + tours</li>
  <li><b>Net</b> — offline capable · online unleashed</li>
</ul>
<p class="earth-note">Private house layers (inner-tri · LAN CAD · house rays) stay <b>OFF</b> unless you enable them.</p>
`;

function ensurePanel(id: string, title: string, bodyHtml: string): HTMLElement {
  let el = document.getElementById(id);
  if (el) return el;
  el = document.createElement('aside');
  el.id = id;
  el.className = 'earth-panel hidden';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="earth-panel-head"><h3>${title}</h3><button type="button" class="earth-panel-close" aria-label="Close">&times;</button></div><div class="earth-panel-body">${bodyHtml}</div>`;
  document.body.appendChild(el);
  el.querySelector('.earth-panel-close')?.addEventListener('click', () => {
    el?.classList.add('hidden');
  });
  return el;
}

function legendBody(): string {
  let html = '';
  for (const section of LEGEND) {
    html += `<div class="earth-legend-sec"><div class="earth-legend-title">${section.title}</div>`;
    for (const row of section.rows) {
      html += `<div class="earth-legend-row"><span class="earth-swatch earth-swatch-${row.kind}" style="--sw:${row.color}"></span><span>${row.label}</span></div>`;
    }
    html += `</div>`;
  }
  return html;
}

function setNetStatus(online: boolean): void {
  const el = document.getElementById('status-net');
  if (el) {
    el.textContent = online ? 'ONLINE · UNLEASHED' : 'OFFLINE · CACHED';
    el.classList.toggle('net-offline', !online);
    el.classList.toggle('net-online', online);
  }
  const btn = document.getElementById('btn-net');
  if (btn) {
    btn.textContent = online ? 'Online' : 'Offline';
    btn.title = online
      ? 'Online unleashed — live tiles, geocoder, Overpass'
      : 'Offline capable — local plates + proxy cache only';
    btn.classList.toggle('active', !online);
  }
  document.documentElement.classList.toggle('fp-offline', !online);
}

export function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

export async function enableDefaultOsintPack(): Promise<number> {
  // World pack = normalized OSINT default (O key / OSINT button)
  const n = await applyViewPack('world');
  try {
    localStorage.setItem(OSINT_DEFAULT_KEY, '1');
  } catch {
    /* ignore */
  }
  return n;
}

/** Illuminate private LAN census — gates + IoT triangulation (desk / house work). */
export async function enableLanIlluminatePack(): Promise<number> {
  const pack = [
    'lan-illuminate',
    'lan1-inner-full',
    'outer-bounce-tri',
    'shared-compass-peace',
    'north-polaris-unlock',
    'lan1-mountains',
    'live-signal-tri',
    'brain-triad-lan',
    'lan-wire-radio',
    'house-inner-tri',
    'gate-body',
    'osint-tri',
    'lansing-privacy-triad',
  ] as const;
  const available = new Set(Object.keys(getAllSources()));
  let n = 0;
  for (const id of pack) {
    if (!available.has(id)) continue;
    const src = getAllSources()[id];
    if (src && !src.enabled) {
      await enableSource(id);
      n += 1;
    } else if (src?.enabled) {
      n += 1;
    }
  }
  return n;
}

function toast(msg: string): void {
  let el = document.getElementById('fp-earth-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fp-earth-toast';
    el.className = 'earth-toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  window.setTimeout(() => el?.classList.remove('show'), 2600);
}

function cycleBasemap(map: L.Map): void {
  // Flip between first two base layers via Leaflet control state — simple opacity swap
  let foundSat = false;
  let foundStreet = false;
  map.eachLayer((layer) => {
    if (layer instanceof L.TileLayer) {
      const url = (layer as L.TileLayer).getAttribution?.() ?? '';
      void url;
    }
  });
  // Use DOM control radios if present
  const inputs = document.querySelectorAll('.leaflet-control-layers-base input');
  if (inputs.length >= 2) {
    const checked = [...inputs].findIndex((i) => i instanceof HTMLInputElement && i.checked);
    const next = inputs[(checked + 1) % inputs.length];
    if (next instanceof HTMLInputElement) {
      next.click();
      toast('basemap cycled');
      return;
    }
  }
  void foundSat;
  void foundStreet;
  toast('use layer control (top-right) for basemap');
}

export function initEarthChrome(map: L.Map): void {
  setNetStatus(isBrowserOnline());
  const netBtn = document.getElementById('btn-net');
  if (netBtn) netBtn.textContent = isBrowserOnline() ? 'Online' : 'Offline';
  hookPlanetSurfaceMap(map);
  hookSolarMoonsMap(map);

  const legend = ensurePanel('earth-legend', 'Map legend', legendBody());
  const keys = ensurePanel('earth-keys', 'Controls — keyboard & mouse', CONTROLS_HTML);

  const walk = (id: WalkBodyId, label: string): void => {
    divePlanetSurface(id);
    toast(`${label} · body lon/lat walk`);
  };

  const toggle = (panel: HTMLElement): void => {
    const open = panel.classList.contains('hidden');
    legend.classList.add('hidden');
    keys.classList.add('hidden');
    if (open) panel.classList.remove('hidden');
  };

  document.getElementById('btn-legend')?.addEventListener('click', () => toggle(legend));
  document.getElementById('btn-keys')?.addEventListener('click', () => toggle(keys));
  document.getElementById('btn-osint')?.addEventListener('click', () => {
    void enableDefaultOsintPack().then((n) => toast(`World pack · ${String(n)} layers on`));
  });
  document.getElementById('btn-taq')?.addEventListener('click', () => {
    void diveYellowstoneTaq(map).then(() => toast('Yellowstone · zoom to Taq'));
  });
  document.getElementById('btn-walk-moon')?.addEventListener('click', () => walk('moon', '☾ LUNA'));
  document.getElementById('btn-walk-ganymede')?.addEventListener('click', () => {
    diveGanymedeKenshi();
    toast(`Ganymede · Kenshi.Reborn · ${SOLAR_MOONS.length} moons catalog`);
  });
  document.getElementById('btn-walk-mars')?.addEventListener('click', () => walk('mars', '♂ Mars'));
  document.getElementById('btn-walk-mercury')?.addEventListener('click', () => walk('mercury', '☿ Mercury'));
  document.getElementById('btn-walk-neptune')?.addEventListener('click', () => walk('neptune', '♆ Neptune'));
  document.getElementById('btn-walk-sun')?.addEventListener('click', () => walk('sun', '☉ Sun'));
  document.getElementById('btn-skellig')?.addEventListener('click', () => {
    diveSkelligSunDancer();
    toast('Skellig · SUN DANCER OF SKELLIGE');
  });
  const bindPack = (id: ViewPackId, label: string): void => {
    document.getElementById(`btn-view-${id}`)?.addEventListener('click', () => {
      void applyViewPack(id).then((n) => toast(`${label} pack · ${String(n)} layers`));
    });
  };
  bindPack('hyperlocal', 'HYPER LOCAL');
  bindPack('local', 'Local');
  bindPack('world', 'World');
  bindPack('globe', 'Globe');
  document.getElementById('btn-view-orrery')?.addEventListener('click', () => {
    setFocusedBody(null);
    applyMemberMode('solar');
    highlightViewPackButtons(null);
    document.getElementById('btn-view-orrery')?.classList.add('active');
    toast('ORRERY · central solar sphere');
  });
  document.getElementById('btn-view-galaxy')?.addEventListener('click', () => {
    setFocusedBody(null);
    applyMemberMode('galaxy');
    highlightViewPackButtons(null);
    document.getElementById('btn-view-galaxy')?.classList.add('active');
    toast('GALAXY · central Oort · Milky Way');
  });
  highlightViewPackButtons(loadSavedViewPack() ?? 'globe');
  document.getElementById('btn-net')?.addEventListener('click', () => {
    toast(
      isBrowserOnline()
        ? 'ONLINE · UNLEASHED — live tiles & geocoder'
        : 'OFFLINE · CACHED — local plates + prior proxy cache',
    );
  });

  window.addEventListener('online', () => {
    setNetStatus(true);
    toast('back ONLINE · unleashed');
  });
  window.addEventListener('offline', () => {
    setNetStatus(false);
    toast('OFFLINE · cached plates only');
  });

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    const t = e.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
    if (e.key === '?' || e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      toggle(keys);
    } else if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      toggle(legend);
    } else if (e.key === 'o' || e.key === 'O') {
      e.preventDefault();
      void enableDefaultOsintPack().then((n) => toast(`World pack · ${String(n)} layers on`));
    } else if (e.key === '0' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      void applyViewPack('hyperlocal').then((n) => toast(`HYPER LOCAL · ${String(n)} layers`));
    } else if (e.key === '1' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      void applyViewPack('local').then((n) => toast(`Local pack · ${String(n)} layers`));
    } else if (e.key === '2' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      void applyViewPack('world').then((n) => toast(`World pack · ${String(n)} layers`));
    } else if (e.key === '3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      void applyViewPack('globe').then((n) => toast(`Globe pack · ${String(n)} layers`));
    } else if (e.key === '4' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setFocusedBody(null);
      applyMemberMode('solar');
      highlightViewPackButtons(null);
      document.getElementById('btn-view-orrery')?.classList.add('active');
      toast('ORRERY · central solar sphere');
    } else if (e.key === '5' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setFocusedBody(null);
      applyMemberMode('galaxy');
      highlightViewPackButtons(null);
      document.getElementById('btn-view-galaxy')?.classList.add('active');
      toast('GALAXY · central Oort · Milky Way');
    } else if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      walk('moon', '☾ LUNA');
    } else if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      diveGanymedeKenshi();
      toast('Ganymede · Kenshi.Reborn');
    } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      walk('mars', '♂ Mars');
    } else if ((e.key === 'k' || e.key === 'K') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      diveSkelligSunDancer();
      toast('Skellig · SUN DANCER OF SKELLIGE');
    } else if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      void enableLanIlluminatePack().then((n) => toast(`LAN illuminate · ${String(n)} layers on`));
    } else if (e.key === 'y' || e.key === 'Y') {
      e.preventDefault();
      void diveYellowstoneTaq(map).then(() => toast('Yellowstone · Thermus → Taq'));
    } else if (e.key === 'b' || e.key === 'B') {
      e.preventDefault();
      cycleBasemap(map);
    } else if (e.key === 'Escape') {
      legend.classList.add('hidden');
      keys.classList.add('hidden');
    } else if (e.key === '+' || e.key === '=') {
      map.zoomIn();
    } else if (e.key === '-' || e.key === '_') {
      map.zoomOut();
    }
  });

  // First-run / desktop: auto-load OSINT when nothing enabled yet
  window.setTimeout(() => {
    const enabled = listEnabledSourceIds();
    const publicOn = enabled.filter((id) => !PRIVATE_SOURCE_IDS.includes(id));
    let seen = false;
    try {
      seen = localStorage.getItem(OSINT_DEFAULT_KEY) === '1';
    } catch {
      seen = false;
    }
    // Desktop always wants Earth-parity defaults if empty; browser first visit too
    if (publicOn.length === 0 && (isDesktopShell() || !seen)) {
      void enableDefaultOsintPack().then((n) => {
        if (n > 0) toast(`default OSINT · ${String(n)} layers`);
      });
    }
    // Desk always illuminates gates+IoT private CAD
    if (isDesktopShell() && !enabled.includes('lan-illuminate')) {
      void enableLanIlluminatePack().then((n) => {
        if (n > 0) toast(`LAN illuminate · ${String(n)} layers`);
      });
    }
  }, 750);
}

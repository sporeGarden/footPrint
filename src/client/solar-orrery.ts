// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Sol-centered REAL TIME orrery — Mercury…Neptune + Luna.
 * Law: ORIGIN = ☉. Linear AU through Jupiter; outer giants log-compressed.
 * Jupiter dive → existing jovian-solar (Kenshi = Ganymede RING III).
 */
import type * as L from 'leaflet';
import { enableSource } from './datasources.js';
import { publishSolarSky, type BodyPose } from './solar-sky.js';

type PlanetSeat = {
  id: string;
  name: string;
  glyph: string;
  zoom: number;
  jovian?: boolean;
  luna?: boolean;
};

/** Navigation seats — live positions come from the orbit clock. */
const PLANETS: readonly PlanetSeat[] = [
  { id: 'sun', name: 'Sol', glyph: '☉', zoom: 2 },
  { id: 'mercury', name: 'Mercury', glyph: '☿', zoom: 4 },
  { id: 'venus', name: 'Venus', glyph: '♀', zoom: 4 },
  { id: 'earth', name: 'Earth', glyph: '♁', zoom: 5 },
  { id: 'luna', name: 'Luna', glyph: '☾', zoom: 6, luna: true },
  { id: 'mars', name: 'Mars', glyph: '♂', zoom: 4 },
  { id: 'jupiter', name: 'Jupiter', glyph: '♃', zoom: 4, jovian: true },
  { id: 'saturn', name: 'Saturn', glyph: '♄', zoom: 4 },
  { id: 'uranus', name: 'Uranus', glyph: '♅', zoom: 4 },
  { id: 'neptune', name: 'Neptune', glyph: '♆', zoom: 4 },
];

const SOLAR_ZOOM = 2;
const GEO_URLS = ['/data/reality/solar-system.geojson', '/footprint/data/reality/solar-system.geojson'];

/**
 * Real heliocentric orbits (Wikipedia / NSSDC) — ORIGIN = Sol.
 * Outer a shown true in popup; map rings log-compressed beyond Jupiter.
 */
const REAL_ORBITS = {
  mercury: { ring: 'I', a_km: 57_909_050, a_au: 0.3871, period_d: 87.969 },
  venus: { ring: 'II', a_km: 108_208_000, a_au: 0.7233, period_d: 224.701 },
  earth: { ring: 'III', a_km: 149_597_870.7, a_au: 1.0, period_d: 365.256, home: true },
  mars: { ring: 'IV', a_km: 227_939_200, a_au: 1.5237, period_d: 686.98 },
  jupiter: { ring: 'V', a_km: 778_479_000, a_au: 5.2038, period_d: 4332.59, dive: true },
  saturn: { ring: 'VI', a_km: 1_426_666_422, a_au: 9.537, period_d: 10759.22 },
  uranus: { ring: 'VII', a_km: 2_870_658_186, a_au: 19.191, period_d: 30685.4 },
  neptune: { ring: 'VIII', a_km: 4_498_396_441, a_au: 30.069, period_d: 60189.0 },
  luna: { ring: '♁I', a_km: 384_400, a_au: 0.00257, period_d: 27.322, sync: true, parent: 'earth' },
} as const;

const MS_PER_DAY = 86_400_000;
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
/** Mean longitude at J2000 (deg) — schematic Meeus-class seeds. */
const MEAN_LON_J2000_DEG: Record<string, number> = {
  mercury: 252.251,
  venus: 181.979,
  earth: 100.464,
  mars: 355.453,
  jupiter: 34.404,
  saturn: 49.944,
  uranus: 313.232,
  neptune: 304.88,
  luna: 218.316,
};

type OrbitBody = {
  id: string;
  name: string;
  ring: string;
  rDeg: number;
  periodD: number;
  parentId: string | null;
  home: boolean;
  dive: boolean;
  sync: boolean;
  color: string;
  px: number;
  marker: L.CircleMarker;
  label: L.Marker | null;
  /** Moon ring re-centered on live parent each tick. */
  parentRing: L.Polyline | null;
};

let host: L.Map | null = null;
let layer: L.LayerGroup | null = null;
let bodiesLayer: L.LayerGroup | null = null;
let panel: HTMLElement | null = null;
let Lref: typeof L | null = null;
let orbitBodies: OrbitBody[] = [];
let orbitRaf = 0;
let orbitTimer = 0;
/** Spatial ORIGIN — always Sol. Camera is independent. */
let sunLon = 0;
let sunLat = 0;
const livePos = new Map<string, { lat: number; lon: number }>();

async function drinkSolar(): Promise<GeoJSON.FeatureCollection | null> {
  for (const url of GEO_URLS) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) continue;
      return (await r.json()) as GeoJSON.FeatureCollection;
    } catch {
      /* next */
    }
  }
  return null;
}

function ensurePanel(): HTMLElement {
  if (panel) return panel;
  panel = document.createElement('div');
  panel.id = 'solar-orrery-panel';
  panel.setAttribute('role', 'navigation');
  panel.setAttribute('aria-label', 'Solar orrery Mercury to Neptune');
  panel.innerHTML = `
    <div class="so-head"><b>SOL ORRERY</b> · origin=☉ · REAL TIME</div>
    <div class="so-law">Linear AU through <span>♃ Jupiter</span> · outer log · Luna around ♁ · dive ♃ → Kenshi</div>
    <div class="so-orbits" id="so-orbits"></div>
    <div class="so-row" id="so-planets"></div>
    <div class="so-row" id="so-extra" style="margin-top:6px"></div>
    <div class="so-hint">wall clock = orbital clock · UTC <span id="so-utc">—</span></div>
  `;
  Object.assign(panel.style, {
    position: 'absolute',
    right: '12px',
    bottom: '48px',
    zIndex: '1000',
    maxWidth: '320px',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid #f5c54266',
    background: '#0c1016ee',
    color: '#e0dcd6',
    font: '11px/1.35 ui-monospace,monospace',
    boxShadow: '0 8px 24px #0008',
  } as CSSStyleDeclaration);
  const style = document.createElement('style');
  style.textContent = `
    #solar-orrery-panel .so-head { color:#f5c542; margin-bottom:4px; letter-spacing:.04em; }
    #solar-orrery-panel .so-law { color:#8a857e; margin-bottom:8px; }
    #solar-orrery-panel .so-law span { color:#c4a35a; }
    #solar-orrery-panel .so-row { display:flex; flex-wrap:wrap; gap:6px; }
    #solar-orrery-panel .so-btn {
      border:1px solid #2a3040; background:#141719; color:#e0dcd6;
      border-radius:999px; padding:4px 10px; cursor:pointer; font:inherit;
    }
    #solar-orrery-panel .so-btn:hover, #solar-orrery-panel .so-btn.on {
      border-color:#f5c542; color:#f5c542;
    }
    #solar-orrery-panel .so-btn.home { border-color:#4a9fd466; color:#4a9fd4; }
    #solar-orrery-panel .so-btn.jovian { border-color:#f2c85a66; color:#f2c85a; }
    #solar-orrery-panel .so-hint { margin-top:8px; color:#5a5650; font-size:10px; }
    #solar-orrery-panel .so-orbits {
      margin: 6px 0 8px; padding: 6px 8px; border: 1px solid #2a3040; border-radius: 8px;
      color: #c8c2b8; font-size: 10px; line-height: 1.45; max-height: 140px; overflow:auto;
    }
    #solar-orrery-panel .so-orbits b { color: #f5c542; }
    #solar-orrery-panel .so-orbits .home { color: #4a9fd4; }
    #solar-orrery-panel .so-orbits .outer { color: #887766; }
    .so-body-label {
      background: transparent; border: 0; color: #f5c542; font: 700 10px/1 ui-monospace, monospace;
      text-shadow: 0 0 4px #000, 0 1px 2px #000; white-space: nowrap; margin-left: 6px;
    }
    .so-body-label.home { color: #6ec0f0; }
    .so-body-label.moon { color: #c0c8d4; }
  `;
  document.head.appendChild(style);
  const mapEl = document.getElementById('map');
  (mapEl?.parentElement ?? document.body).appendChild(panel);

  const orbits = panel.querySelector('#so-orbits');
  if (orbits) {
    orbits.innerHTML = [
      `<div><b>I</b> Mercury · 0.387 AU · 88d</div>`,
      `<div><b>II</b> Venus · 0.723 AU · 225d</div>`,
      `<div class="home"><b>III</b> Earth · 1 AU · 365d · Luna 27.3d</div>`,
      `<div><b>IV</b> Mars · 1.524 AU · 687d</div>`,
      `<div><b>V</b> Jupiter · 5.204 AU · 11.9y · dive → Kenshi</div>`,
      `<div class="outer"><b>VI–VIII</b> Saturn…Neptune · log ring · true AU in popup</div>`,
    ].join('');
  }

  const row = panel.querySelector('#so-planets');
  if (row) {
    for (const p of PLANETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className =
        'so-btn' + (p.id === 'earth' ? ' home' : '') + (p.jovian ? ' jovian' : '') + (p.id === 'sun' ? ' on' : '');
      b.textContent = `${p.glyph} ${p.name}`;
      b.title = p.jovian ? 'Dive Jupiter REAL-TIME moons / Kenshi' : `Fly to ${p.name}`;
      b.addEventListener('click', () => void goSeat(p));
      row.appendChild(b);
    }
    const overview = document.createElement('button');
    overview.type = 'button';
    overview.className = 'so-btn';
    overview.textContent = 'Sol system';
    overview.title = 'Overview — all planets on REAL TIME rings';
    overview.addEventListener('click', () => goSolarOverview());
    row.appendChild(overview);
  }
  const extra = panel.querySelector('#so-extra');
  if (extra && !extra.querySelector('#btn-cr3bp-npu')) {
    const cr3 = document.createElement('button');
    cr3.type = 'button';
    cr3.id = 'btn-cr3bp-npu';
    cr3.className = 'so-btn jovian';
    cr3.textContent = 'CR3BP · NPU';
    cr3.title = 'Three-body connectome reservoir · NPU seats (local status plate)';
    cr3.addEventListener('click', () => {
      void enableSource('cr3bp-connectome');
      void enableSource('akida-footprint');
      location.hash = 'cr3bp-connectome';
    });
    extra.appendChild(cr3);
  }
  return panel;
}

function enterSolarMode(): void {
  document.body.classList.add('solar-orrery');
  if (host) {
    host.dragging?.enable();
    host.boxZoom?.enable();
    host.keyboard?.enable();
  }
}

function leaveSolarMode(): void {
  document.body.classList.remove('solar-orrery');
}

function goSolarOverview(): void {
  if (!host || !Lref) return;
  enterSolarMode();
  host.setView([sunLat, sunLon], SOLAR_ZOOM);
  void enableSource('solar-orrery');
  void enableSource('solar-system-local');
  location.hash = 'solar-orrery';
}

async function goSeat(p: PlanetSeat): Promise<void> {
  if (!host) return;
  if (p.id === 'sun') {
    goSolarOverview();
    return;
  }
  if (p.jovian) {
    // Hand off to Jupiter-centered orrery (Kenshi path)
    leaveSolarMode();
    location.hash = 'jupiter-system';
    const btn = document.getElementById('btn-solar-jovian');
    btn?.click();
    if (!btn) {
      host.setView([30, 166], 4);
      void enableSource('jovian-system');
    }
    return;
  }
  enterSolarMode();
  const live = livePos.get(p.id);
  const zoom = p.zoom;
  if (live) host.setView([live.lat, live.lon], zoom);
  else host.setView([sunLat, sunLon], SOLAR_ZOOM);
  void enableSource('solar-orrery');
  if (p.luna || p.id === 'earth') void enableSource('solar-moons');
  location.hash = p.id;
}

function stopOrbitClock(): void {
  if (orbitRaf) {
    cancelAnimationFrame(orbitRaf);
    orbitRaf = 0;
  }
  if (orbitTimer) {
    window.clearTimeout(orbitTimer);
    orbitTimer = 0;
  }
  orbitBodies = [];
}

function daysSinceJ2000(nowMs = Date.now()): number {
  return (nowMs - J2000_MS) / MS_PER_DAY;
}

function realPhaseRad(bodyId: string, periodD: number, nowMs = Date.now()): number {
  const seedDeg = MEAN_LON_J2000_DEG[bodyId] ?? 0;
  const meanDeg = seedDeg + (360 * daysSinceJ2000(nowMs)) / Math.max(periodD, 1e-6);
  return ((meanDeg % 360) * Math.PI) / 180;
}

function heliocentricLatLon(rDeg: number, phaseRad: number): [number, number] {
  return [sunLat + rDeg * Math.sin(phaseRad), sunLon + rDeg * Math.cos(phaseRad)];
}

function tickOrbits(): void {
  if (!host || !Lref || orbitBodies.length === 0) return;
  const now = Date.now();
  const utcEl = document.getElementById('so-utc');
  if (utcEl) utcEl.textContent = new Date(now).toISOString().replace(/\.\d+Z$/, 'Z');

  const bodies: Record<string, BodyPose> = {
    sun: { id: 'sun', name: 'Sol', lat: sunLat, lon: sunLon, kind: 'star' },
  };

  // Planets first so Luna can parent off live Earth
  const planets = orbitBodies.filter((b) => !b.parentId);
  const moons = orbitBodies.filter((b) => b.parentId);

  for (const body of planets) {
    const ang = realPhaseRad(body.id, body.periodD, now);
    const [lat, lon] = heliocentricLatLon(body.rDeg, ang);
    body.marker.setLatLng([lat, lon]);
    body.label?.setLatLng([lat, lon]);
    livePos.set(body.id, { lat, lon });
    bodies[body.id] = {
      id: body.id,
      name: body.name,
      lat,
      lon,
      kind: 'planet',
      home: body.home,
    };
  }

  for (const body of moons) {
    const parent = body.parentId ? livePos.get(body.parentId) : null;
    const ox = parent?.lon ?? sunLon;
    const oy = parent?.lat ?? sunLat;
    const ang = realPhaseRad(body.id, body.periodD, now);
    const lon = ox + body.rDeg * Math.cos(ang);
    const lat = oy + body.rDeg * Math.sin(ang);
    body.marker.setLatLng([lat, lon]);
    body.label?.setLatLng([lat, lon]);
    if (body.parentRing && Lref) {
      const n = 48;
      const ring: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const t = (2 * Math.PI * i) / n;
        ring.push([oy + body.rDeg * Math.sin(t), ox + body.rDeg * Math.cos(t)]);
      }
      body.parentRing.setLatLngs(ring);
    }
    livePos.set(body.id, { lat, lon });
    bodies[body.id] = {
      id: body.id,
      name: body.name,
      lat,
      lon,
      kind: 'moon',
      parent: body.parentId ?? undefined,
    };
  }

  publishSolarSky({ ts: now, sun: { lat: sunLat, lon: sunLon }, bodies });
  orbitTimer = window.setTimeout(() => {
    orbitRaf = requestAnimationFrame(tickOrbits);
  }, 250);
}

function startOrbitClock(): void {
  stopOrbitClock();
  orbitRaf = requestAnimationFrame(tickOrbits);
}

async function paintLayer(): Promise<void> {
  if (!host || !Lref || !layer) return;
  stopOrbitClock();
  layer.clearLayers();
  bodiesLayer?.clearLayers();
  if (!bodiesLayer) bodiesLayer = Lref.layerGroup().addTo(host);
  const doc = await drinkSolar();
  const feats = doc?.features ?? [];
  const pending: Array<{
    id: string;
    name: string;
    kind: string;
    lon: number;
    lat: number;
    rDeg: number;
    periodD: number;
    px: number;
    color: string;
    parentId: string | null;
    home: boolean;
    dive: boolean;
    sync: boolean;
    props: Record<string, unknown>;
  }> = [];

  for (const f of feats) {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const kind = String(p['kind'] ?? '');
    if (f.geometry?.type === 'Point') {
      const [lon, lat] = f.geometry.coordinates as [number, number];
      const isSun = String(p['id']) === 'sun' || kind === 'star';
      const px = Number(p['display_radius_px']);
      const radius = Number.isFinite(px) && px > 0 ? px : isSun ? 28 : 8;
      const color = String(p['color'] ?? '#f5c542');

      if (isSun) {
        sunLon = lon;
        sunLat = lat;
        Lref.circleMarker([lat, lon], {
          radius: radius + 14,
          color: '#f5c54255',
          fillColor: '#f5c54222',
          fillOpacity: 0.4,
          weight: 1,
          interactive: false,
        }).addTo(layer);
        const s = Lref.circleMarker([lat, lon], {
          radius,
          color: '#ffe08a',
          fillColor: '#f5c542',
          fillOpacity: 0.95,
          weight: 3,
        });
        s.bindPopup(
          `<b>Sol</b><br>${String(p['designation'] ?? '☉')}<br>⌀ ${String(p['diameter_km'] ?? '')} km<br><i>orbital center — planets in REAL TIME</i>`,
        );
        s.on('click', () => goSolarOverview());
        s.addTo(layer);
        continue;
      }

      if (kind === 'planet' || kind === 'moon') {
        const rDeg = Number(p['map_radius_deg']);
        const periodD = Number(p['period_d']);
        pending.push({
          id: String(p['id'] ?? ''),
          name: String(p['name'] ?? ''),
          kind,
          lon,
          lat,
          rDeg: Number.isFinite(rDeg) && rDeg > 0 ? rDeg : Math.hypot(lon - sunLon, lat - sunLat),
          periodD: Number.isFinite(periodD) && periodD > 0 ? periodD : 365.256,
          px: radius,
          color,
          parentId: kind === 'moon' ? String(p['parent'] ?? 'earth') : null,
          home: p['home'] === true || String(p['id']) === 'earth',
          dive: String(p['dive'] ?? '') === 'jovian-system' || String(p['id']) === 'jupiter',
          sync: p['tidal_lock'] === true,
          props: p,
        });
        continue;
      }
    } else if (f.geometry?.type === 'LineString' && kind === 'orbit') {
      // Moon rings reparent live in tickOrbits — skip static Earth-centered seeds
      if (String(p['parent'] ?? 'sun') !== 'sun') continue;
      const latlngs = (f.geometry.coordinates as [number, number][]).map(
        ([olon, olat]) => [olat, olon] as [number, number],
      );
      const bodyId = String(p['body'] ?? '');
      const real = REAL_ORBITS[bodyId as keyof typeof REAL_ORBITS];
      const compressed = String(p['scale'] ?? '').includes('log') || String(p['scale'] ?? '') === 'display-floored';
      const isHome = bodyId === 'earth';
      Lref.polyline(latlngs, {
        color: isHome ? '#4a9fd4' : compressed ? '#887766' : colorFor(bodyId, String(p['color'] ?? '#f5c542')),
        dashArray: compressed ? '2 8' : isHome ? '6 4' : '4 6',
        weight: isHome ? 2 : 1.2,
        opacity: compressed ? 0.4 : isHome ? 0.8 : 0.5,
      })
        .bindPopup(
          real
            ? `<b>RING ${real.ring}${isHome ? ' · HOME' : ''}</b><br>${String(p['name'] ?? '')}<br>a ${real.a_km.toLocaleString()} km · ${real.a_au} AU<br>P ${real.period_d} d${'sync' in real && real.sync ? ' · tidally locked' : ''}${'dive' in real && real.dive ? '<br>dive → Jupiter orrery / Kenshi' : ''}`
            : `<b>${String(p['name'] ?? 'orbit')}</b>`,
        )
        .addTo(layer);
    } else if (f.geometry?.type === 'Polygon' && kind === 'system-bounds') {
      const ring = (f.geometry.coordinates[0] as [number, number][]).map(
        ([olon, olat]) => [olat, olon] as [number, number],
      );
      Lref.polygon(ring, {
        color: '#f5c542',
        weight: 1,
        dashArray: '8 6',
        fillOpacity: 0.02,
      })
        .bindPopup('ORIGIN = Sol<br>Mercury…Neptune + Luna · REAL TIME<br>♃ dive → Kenshi RING III')
        .addTo(layer);
    }
  }

  // Rebuild moon rings around live Earth later via markers only —
  // static GeoJSON Earth-centered Luna ring is a seed; clock reparents.
  bodiesLayer.clearLayers();
  orbitBodies = [];

  for (const m of pending) {
    const real = REAL_ORBITS[m.id as keyof typeof REAL_ORBITS];
    const periodD = real?.period_d ?? m.periodD;
    const ring = real?.ring ?? '?';
    const sync = ('sync' in (real ?? {}) && (real as { sync?: boolean }).sync) || m.sync;
    const phase0 = realPhaseRad(m.id, periodD);
    let lat0: number;
    let lon0: number;
    if (m.parentId) {
      // Seed near static Earth seat; tick reparents to live Earth
      lon0 = m.lon;
      lat0 = m.lat;
    } else {
      [lat0, lon0] = heliocentricLatLon(m.rDeg, phase0);
    }
    const marker = Lref.circleMarker([lat0, lon0], {
      radius: m.home ? Math.max(m.px, 10) : m.px,
      color: m.color,
      fillColor: m.color,
      fillOpacity: 0.92,
      weight: m.home || m.dive ? 3 : 2,
    });
    const p = m.props;
    const diam = p['diameter_km'] != null ? `<br>⌀ ${String(p['diameter_km'])} km` : '';
    const aLine = real
      ? `<br>a ${real.a_km.toLocaleString()} km · ${real.a_au} AU`
      : p['semi_major_au'] != null
        ? `<br>a ${String(p['semi_major_au'])} AU`
        : '';
    marker.bindPopup(
      `<b>RING ${ring}${m.home ? ' · HOME' : ''}</b><br>${m.name}<br>${String(p['designation'] ?? '')}${diam}${aLine}<br>P ${periodD} d · <b>REAL TIME</b> · origin ☉${sync ? '<br>tidally locked' : ''}${m.dive ? '<br><i>click → Jupiter / Kenshi dive</i>' : ''}${m.parentId ? `<br>parent ${m.parentId}` : ''}`,
    );
    marker.on('click', () => {
      if (m.dive) {
        void goSeat(PLANETS.find((s) => s.jovian)!);
        return;
      }
      const seat = PLANETS.find((s) => s.id === m.id);
      if (seat) void goSeat(seat);
    });
    marker.addTo(bodiesLayer);

    const label = Lref.marker([lat0, lon0], {
      interactive: false,
      keyboard: false,
      icon: Lref.divIcon({
        className: '',
        html: `<div class="so-body-label${m.home ? ' home' : ''}${m.parentId ? ' moon' : ''}">${ring} ${m.name.split('·')[0]?.trim() ?? m.name}</div>`,
        iconSize: [140, 14],
        iconAnchor: [-8, 7],
      }),
    }).addTo(bodiesLayer);

    let parentRing: L.Polyline | null = null;
    if (m.parentId) {
      const n = 48;
      const seed: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const t = (2 * Math.PI * i) / n;
        seed.push([lat0 + m.rDeg * Math.sin(t), lon0 + m.rDeg * Math.cos(t)]);
      }
      parentRing = Lref.polyline(seed, {
        color: '#c0c8d4',
        dashArray: '2 6',
        weight: 1.1,
        opacity: 0.55,
      })
        .bindPopup(
          real
            ? `<b>RING ${ring}</b><br>${m.name}<br>a ${real.a_km.toLocaleString()} km · ${real.a_au} AU<br>P ${periodD} d · around ${m.parentId}`
            : m.name,
        )
        .addTo(bodiesLayer);
    }

    orbitBodies.push({
      id: m.id,
      name: m.name,
      ring,
      rDeg: m.rDeg,
      periodD,
      parentId: m.parentId,
      home: m.home,
      dive: m.dive,
      sync,
      color: m.color,
      px: m.px,
      marker,
      label,
      parentRing,
    });
  }

  startOrbitClock();
}

function colorFor(bodyId: string, fallback: string): string {
  const map: Record<string, string> = {
    mercury: '#b0a090',
    venus: '#e8c87a',
    earth: '#4a9fd4',
    mars: '#c45a3a',
    jupiter: '#c4a35a',
    saturn: '#e0d090',
    uranus: '#7ec8e3',
    neptune: '#3a6fd4',
    luna: '#c0c8d4',
  };
  return map[bodyId] ?? fallback;
}

function wireToolbar(map: L.Map): void {
  let solBtn = document.getElementById('btn-solar-orrery');
  if (!solBtn) {
    const right = document.querySelector('.toolbar-right');
    if (right) {
      solBtn = document.createElement('button');
      solBtn.id = 'btn-solar-orrery';
      solBtn.title = 'Sol orrery · Mercury…Neptune + Luna · REAL TIME';
      solBtn.setAttribute('aria-label', 'Solar orrery');
      solBtn.textContent = 'Sol orrery';
      const jov = right.querySelector('#btn-solar-jovian');
      if (jov) right.insertBefore(solBtn, jov);
      else right.appendChild(solBtn);
    }
  }
  solBtn?.addEventListener('click', () => {
    goSolarOverview();
    ensurePanel();
  });
}

export function initSolarOrrery(map: L.Map): void {
  host = map;
  Lref = (window as unknown as { L: typeof L }).L;
  if (!Lref) return;
  layer = Lref.layerGroup().addTo(map);
  ensurePanel();
  wireToolbar(map);
  void enableSource('solar-orrery');
  void paintLayer();

  map.on('zoomend', () => {
    if (map.getZoom() <= SOLAR_ZOOM + 1) ensurePanel();
  });

  const q = new URLSearchParams(location.search);
  const target = (q.get('orrery') || q.get('sol') || location.hash.replace('#', '')).toLowerCase();
  if (target.includes('solar') || target === 'orrery' || target === 'sol') {
    goSolarOverview();
    return;
  }
  const seat = PLANETS.find((p) => p.id === target || target.includes(p.id));
  if (seat && !seat.jovian) void goSeat(seat);
}

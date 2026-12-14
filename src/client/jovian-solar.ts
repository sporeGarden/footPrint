// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Solar → Jupiter → moons navigator for FootPrint.
 * Law: Jupiter CENTER. Moons on real-AU rings. Kenshi = Ganymede (tidally locked).
 * Sky "planets" in Kenshi = other Jovian moons.
 */
import type * as L from 'leaflet';
import { enableSource } from './datasources.js';
import { pinOriginToJupiter } from './kenshi-seat.js';
import { publishJovianSky, type MoonPose } from './jovian-sky.js';

type MoonSeat = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  zoom: number;
  dive?: boolean;
  dark?: boolean;
};

/** Seats from Wikipedia/JPL scale wire — moons on rings around Jupiter (166, 30). */
const JOVIAN: readonly MoonSeat[] = [
  { id: 'jupiter', name: 'Jupiter', lat: 30.0, lon: 166.0, zoom: 4 },
  { id: 'amalthea', name: 'Amalthea', lat: 31.817, lon: 167.525, zoom: 7 },
  { id: 'io', name: 'Io', lat: 35.329, lon: 164.572, zoom: 6 },
  { id: 'europa', name: 'Europa', lat: 33.002, lon: 157.752, zoom: 6 },
  { id: 'ganymede', name: 'Ganymede · Kenshi', lat: 30.0, lon: 180.0, zoom: 6, dive: true },
  { id: 'callisto', name: 'Callisto', lat: 11.137, lon: 150.172, zoom: 6, dive: true },
  { id: 'himalia', name: 'Himalia', lat: 4.613, lon: 180.657, zoom: 6 },
  { id: 'dark', name: 'Jupiter dark ocean', lat: 30.0, lon: 173.0, zoom: 7, dark: true },
];

const SOLAR_ZOOM = 2;
/** Jupiter-centered pad — fits all real-AU rings (Himalia log-compressed). */
const JOVIAN_BOUNDS: [[number, number], [number, number]] = [
  [-1.314, 134.686],
  [61.314, 197.314],
];
const JUPITER_CENTER: [number, number] = [30.0, 166.0];

const GEO_URLS = ['/data/reality/jovian-system.geojson', '/footprint/data/reality/jovian-system.geojson'];

/**
 * Real Jovian moons (Wikipedia / NSSDC) — ORIGIN = Jupiter.
 * Kenshi = Ganymede on RING III (tidally locked / geosync spin-orbit).
 * Io:Europa:Ganymede Laplace resonance = 4:2:1 mean motion.
 */
const REAL_ORBITS = {
  amalthea: { ring: 'V', a_km: 181_366, a_au: 0.00121, period_d: 0.498, sync: true },
  io: { ring: 'I', a_km: 421_800, a_au: 0.00282, period_d: 1.769, sync: true, laplace: 4 },
  europa: { ring: 'II', a_km: 671_100, a_au: 0.00449, period_d: 3.551, sync: true, laplace: 2 },
  ganymede: { ring: 'III', a_km: 1_070_400, a_au: 0.00716, period_d: 7.155, sync: true, laplace: 1 },
  callisto: { ring: 'IV', a_km: 1_882_700, a_au: 0.01259, period_d: 16.689, sync: true },
  himalia: { ring: 'VI', a_km: 11_388_690, a_au: 0.07613, period_d: 248.29, sync: false },
} as const;

/** Unix ms → Julian days (TT≈UTC for our schematic). */
const MS_PER_DAY = 86_400_000;
/** J2000.0 epoch (2000-01-01 12:00 TT) as Unix ms. */
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
/**
 * Mean longitude at J2000 (deg) — schematic Meeus-class seeds so REAL TIME
 * puts moons near true sky order. Laplace Io/Europa/Ganymede held by periods.
 */
const MEAN_LON_J2000_DEG: Record<string, number> = {
  amalthea: 200.0,
  io: 342.346,
  europa: 171.091,
  ganymede: 317.541, // RING III · Kenshi
  callisto: 182.628,
  himalia: 45.0,
};

type OrbitBody = {
  id: string;
  name: string;
  ring: string;
  rDeg: number;
  periodD: number;
  phase0: number;
  /** Laplace mean-motion multiplier vs Ganymede (4/2/1); else null → period ratio. */
  laplaceN: number | null;
  px: number;
  kenshi: boolean;
  sync: boolean;
  marker: L.CircleMarker;
  label: L.Marker | null;
  spoke: L.Polyline | null;
  geosyncHalo: L.Circle | null;
};

let host: L.Map | null = null;
let layer: L.LayerGroup | null = null;
let moonsLayer: L.LayerGroup | null = null;
let panel: HTMLElement | null = null;
let Lref: typeof L | null = null;
let orbitBodies: OrbitBody[] = [];
let orbitRaf = 0;
let orbitTimer = 0;
/** Spatial ORIGIN of the orrery — always Jupiter. Camera is independent. */
let jupiterLon = 166.0;
let jupiterLat = 30.0;

async function drinkJovian(): Promise<GeoJSON.FeatureCollection | null> {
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
  panel.id = 'jovian-solar-panel';
  panel.setAttribute('role', 'navigation');
  panel.setAttribute('aria-label', 'Solar and Jovian moons');
  panel.innerHTML = `
    <div class="jv-head"><b>SOLAR</b> · origin=♃ · real AU rings</div>
    <div class="jv-law"><span>KENSHI = Ganymede RING III</span> · a 0.00716 AU · P 7.155d · tidally locked</div>
    <div class="jv-orbits" id="jv-orbits"></div>
    <div class="jv-row" id="jv-planets"></div>
    <div class="jv-row" id="jv-moons" style="margin-top:6px"></div>
    <div class="jv-hint">REAL TIME · wall clock = orbital clock · Laplace ≈4:2:1 · UTC <span id="jv-utc">—</span></div>
  `;
  Object.assign(panel.style, {
    position: 'absolute',
    left: '12px',
    bottom: '48px',
    zIndex: '1000',
    maxWidth: '340px',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid #f2c85a66',
    background: '#0c1016ee',
    color: '#e0dcd6',
    font: '11px/1.35 ui-monospace,monospace',
    boxShadow: '0 8px 24px #0008',
  } as CSSStyleDeclaration);
  const style = document.createElement('style');
  style.textContent = `
    #jovian-solar-panel .jv-head { color:#f2c85a; margin-bottom:4px; letter-spacing:.04em; }
    #jovian-solar-panel .jv-law { color:#8a857e; margin-bottom:8px; }
    #jovian-solar-panel .jv-law span { color:#ff6b4a; }
    #jovian-solar-panel .jv-row { display:flex; flex-wrap:wrap; gap:6px; }
    #jovian-solar-panel .jv-btn {
      border:1px solid #2a3040; background:#141719; color:#e0dcd6;
      border-radius:999px; padding:4px 10px; cursor:pointer; font:inherit;
    }
    #jovian-solar-panel .jv-btn:hover, #jovian-solar-panel .jv-btn.on {
      border-color:#f2c85a; color:#f2c85a;
    }
    #jovian-solar-panel .jv-btn.dark { border-color:#ff6b4a66; color:#ff6b4a; }
    #jovian-solar-panel .jv-hint { margin-top:8px; color:#5a5650; font-size:10px; }
    #jovian-solar-panel .jv-orbits {
      margin: 6px 0 8px; padding: 6px 8px; border: 1px solid #2a3040; border-radius: 8px;
      color: #c8c2b8; font-size: 10px; line-height: 1.45;
    }
    #jovian-solar-panel .jv-orbits b { color: #f2c85a; }
    #jovian-solar-panel .jv-orbits .home { color: #ff6b4a; }
    .jv-moon-label {
      background: transparent; border: 0; color: #f2c85a; font: 700 10px/1 ui-monospace, monospace;
      text-shadow: 0 0 4px #000, 0 1px 2px #000; white-space: nowrap; margin-left: 6px;
    }
    .jv-moon-label.home { color: #ff8a6a; }
    /* Orrery field stays clear — GLOBE + Flatland live in corners (kenshi-dual) */
  `;
  document.head.appendChild(style);
  const mapEl = document.getElementById('map');
  (mapEl?.parentElement ?? document.body).appendChild(panel);

  const orbits = panel.querySelector('#jv-orbits');
  if (orbits) {
    orbits.innerHTML = [
      `<div><b>V</b> Amalthea · 0.00121 AU · 0.498d · sync</div>`,
      `<div><b>I</b> Io · 0.00282 AU · 1.769d · sync · Laplace×4</div>`,
      `<div><b>II</b> Europa · 0.00449 AU · 3.551d · sync · Laplace×2</div>`,
      `<div class="home"><b>III</b> Ganymede = KENSHI · 0.00716 AU · 7.155d · sync · Laplace×1</div>`,
      `<div><b>IV</b> Callisto · 0.01259 AU · 16.689d · sync</div>`,
      `<div><b>VI</b> Himalia · 0.076 AU (log) · 248d</div>`,
    ].join('');
  }

  const planets = panel.querySelector('#jv-planets');
  if (planets) {
    const seats: Array<{ name: string; lat: number; lon: number; zoom: number }> = [
      { name: '☉ Sol', lat: 0, lon: 0, zoom: 3 },
      { name: '☿ Mercury', lat: 8, lon: 25, zoom: 4 },
      { name: '♀ Venus', lat: -5, lon: 45, zoom: 4 },
      { name: '♁ Earth', lat: 42.73, lon: -84.48, zoom: 6 },
      { name: '☾ Luna', lat: 0.67, lon: 23.47, zoom: 5 },
      { name: '♂ Mars', lat: 15, lon: 70, zoom: 4 },
      { name: '♃ Jupiter', lat: 30.0, lon: 166.0, zoom: 4 },
      { name: '♄ Saturn', lat: -20, lon: -40, zoom: 4 },
      { name: '♅ Uranus', lat: 25, lon: -120, zoom: 4 },
      { name: '♆ Neptune', lat: -30, lon: 140, zoom: 4 },
      { name: '♇ Pluto', lat: -40, lon: -160, zoom: 4 },
      { name: 'Solar out', lat: 10, lon: 0, zoom: SOLAR_ZOOM },
    ];
    for (const s of seats) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jv-btn';
      b.textContent = s.name;
      b.addEventListener('click', () => {
        if (s.name.includes('Solar out') || s.name.includes('☉ Sol')) {
          leaveOrreryMode();
          document.getElementById('btn-solar-orrery')?.click();
          return;
        }
        host?.setView([s.lat, s.lon], s.zoom);
        void enableSource('solar-system-local');
        void enableSource('solar-moons');
        void enableSource('solar-orrery');
        if (s.name.includes('Jupiter')) goJovianOverview();
      });
      planets.appendChild(b);
    }
  }

  const row = panel.querySelector('#jv-moons');
  if (row) {
    for (const m of JOVIAN) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jv-btn' + (m.dark ? ' dark' : '') + (m.dive ? ' on' : '');
      b.textContent = m.name;
      b.title = m.dive
        ? 'See Kenshi · Ganymede/Callisto seat'
        : m.dark
          ? 'Jupiter locked on dark limb'
          : `Fly to ${m.name}`;
      b.addEventListener('click', () => void goMoon(m));
      row.appendChild(b);
    }
    const jov = document.createElement('button');
    jov.type = 'button';
    jov.className = 'jv-btn';
    jov.textContent = 'Jupiter system';
    jov.title = 'Overview of Jupiter + moons on real-AU rings';
    jov.addEventListener('click', () => goJovianOverview());
    row.appendChild(jov);
  }
  return panel;
}

function enterOrreryMode(): void {
  document.body.classList.add('jovian-orrery');
  // Dual corners own PIP chrome — don't force globe-stage primary
  document.body.classList.remove('kenshi-pip-globe');
  document.body.classList.add('kenshi-pip-flatland');
  // Camera free. Spatial origin = Jupiter (orbit clock).
  if (host) {
    host.dragging?.enable();
    host.boxZoom?.enable();
    host.keyboard?.enable();
  }
}

function leaveOrreryMode(): void {
  document.body.classList.remove('jovian-orrery');
}

function goSolar(): void {
  if (!host) return;
  leaveOrreryMode();
  // Leaving Kenshi orrery seat → full reload into Earth/Solar vision
  const q = new URLSearchParams(location.search);
  if ((q.get('moon') || '').includes('ganymede') || (q.get('moon') || '').includes('kenshi')) {
    q.delete('moon');
    location.search = q.toString();
    return;
  }
  host.setView([10, 0], SOLAR_ZOOM);
  void enableSource('solar-system-local');
  void enableSource('solar-moons');
  void enableSource('jovian-system');
}

function goJovianOverview(): void {
  if (!host || !Lref) return;
  enterOrreryMode();
  const onKenshi = /ganymede|kenshi/i.test(
    new URLSearchParams(location.search).get('moon') || location.hash,
  );
  // Open looking at Jupiter; user may pan freely. Origin of orbits stays ♃.
  pinOriginToJupiter(host, 4);
  // Stay in Jupiter family — never pull Earth solar-system-local onto Kenshi seat
  if (!onKenshi) {
    void enableSource('solar-system-local');
    void enableSource('solar-moons');
  }
  void enableSource('jovian-system');
  location.hash = 'jupiter-system';
}

async function goMoon(m: MoonSeat): Promise<void> {
  if (!host) return;
  if (m.id === 'jupiter') {
    goJovianOverview();
    return;
  }
  leaveOrreryMode();
  // Ganymede/Kenshi dive → hard reload onto geosync seat (Flatland unlocks)
  if (m.id === 'ganymede') {
    location.href =
      '/?moon=ganymede&lat=30&lon=180&zoom=7&offline=1&trueLocal=1&agent=1#ganymede-kenshi';
    return;
  }
  host.setView([m.lat, m.lon], m.zoom);
  void enableSource('solar-system-local');
  void enableSource('solar-moons');
  void enableSource('jovian-system');
  // Kenshi plate only on Ganymede/Callisto — gate module also enforces.
  if (m.dive || m.id === 'callisto') {
    void enableSource('kenshi-world');
    void enableSource('kenshi-plate');
  }
  location.hash = m.id === 'ganymede' ? 'ganymede-kenshi' : m.id;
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

function moonLatLon(rDeg: number, phaseRad: number): [number, number] {
  const lon = jupiterLon + rDeg * Math.cos(phaseRad);
  const lat = jupiterLat + rDeg * Math.sin(phaseRad);
  return [lat, lon];
}

/** Days since J2000 from wall clock — REAL TIME orbital argument. */
function daysSinceJ2000(nowMs = Date.now()): number {
  return (nowMs - J2000_MS) / MS_PER_DAY;
}

/** True-anomaly proxy = mean longitude from real period + J2000 seed. */
function realPhaseRad(bodyId: string, periodD: number, nowMs = Date.now()): number {
  const seedDeg = MEAN_LON_J2000_DEG[bodyId] ?? 0;
  const meanDeg = seedDeg + (360 * daysSinceJ2000(nowMs)) / Math.max(periodD, 1e-6);
  // Map lon→phase: 0° = east of Jupiter (Kenshi geosync ray convention)
  return ((meanDeg % 360) * Math.PI) / 180;
}

function tickOrbits(): void {
  if (!host || !Lref || orbitBodies.length === 0) return;
  const now = Date.now();
  const utcEl = document.getElementById('jv-utc');
  if (utcEl) utcEl.textContent = new Date(now).toISOString().replace(/\.\d+Z$/, 'Z');

  const moons: Record<string, MoonPose> = {};
  for (const body of orbitBodies) {
    // REAL TIME: mean motion from Wikipedia period_d — no compression
    const ang = realPhaseRad(body.id, body.periodD, now);
    const [lat, lon] = moonLatLon(body.rDeg, ang);
    body.marker.setLatLng([lat, lon]);
    body.label?.setLatLng([lat, lon]);
    if (body.spoke) {
      body.spoke.setLatLngs([
        [jupiterLat, jupiterLon],
        [lat, lon],
      ]);
    }
    if (body.geosyncHalo) {
      body.geosyncHalo.setLatLng([lat, lon]);
    }
    moons[body.id] = {
      id: body.id,
      name: body.name,
      lat,
      lon,
      ring: body.ring,
      kenshi: body.kenshi,
    };
  }
  publishJovianSky({
    ts: now,
    jupiter: { lat: jupiterLat, lon: jupiterLon },
    moons,
  });
  // ~4 Hz — Amalthea (~12h) is fastest; outer moons crawl at true sky rate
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
  moonsLayer?.clearLayers();
  if (!moonsLayer) moonsLayer = Lref.layerGroup().addTo(host);
  const doc = await drinkJovian();
  const feats = doc?.features ?? [];
  const pendingMoons: Array<{
    id: string;
    name: string;
    lon: number;
    lat: number;
    rDeg: number;
    periodD: number;
    px: number;
    kenshi: boolean;
    props: Record<string, unknown>;
  }> = [];

  for (const f of feats) {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const kind = String(p['kind'] ?? '');
    if (f.geometry?.type === 'Point') {
      const [lon, lat] = f.geometry.coordinates as [number, number];
      const kenshi = String(p['alias'] ?? '').includes('Kenshi') || String(p['id']) === 'ganymede';
      const isJupiter = String(p['id']) === 'jupiter' || kind === 'planet';
      const dark = kind === 'tidal-lock' || String(p['id']).includes('dark');
      const px = Number(p['display_radius_px']);
      const radius =
        Number.isFinite(px) && px > 0 ? px : kenshi ? 14 : dark ? 8 : isJupiter ? 42 : 6;

      if (isJupiter) {
        jupiterLon = lon;
        jupiterLat = lat;
        Lref.circleMarker([lat, lon], {
          radius: radius + 10,
          color: '#c4a35a88',
          fillColor: '#c4a35a22',
          fillOpacity: 0.35,
          weight: 1,
          interactive: false,
        }).addTo(layer);
        const j = Lref.circleMarker([lat, lon], {
          radius,
          color: '#e8c878',
          fillColor: '#a87840',
          fillOpacity: 0.95,
          weight: 3,
        });
        j.bindPopup(
          `<b>Jupiter</b><br>${String(p['designation'] ?? '')}<br>⌀ ${String(p['diameter_km'] ?? '')} km<br><i>orbital center — moons in motion</i>`,
        );
        j.on('click', () => goJovianOverview());
        j.addTo(layer);
        continue;
      }

      if (kind === 'moon' || kenshi) {
        const rDeg = Number(p['map_radius_deg']);
        const periodD = Number(p['period_d']);
        pendingMoons.push({
          id: String(p['id'] ?? ''),
          name: String(p['name'] ?? ''),
          lon,
          lat,
          rDeg: Number.isFinite(rDeg) && rDeg > 0 ? rDeg : Math.hypot(lon - jupiterLon, lat - jupiterLat),
          periodD: Number.isFinite(periodD) && periodD > 0 ? periodD : 7.155,
          px: radius,
          kenshi,
          props: p,
        });
        continue;
      }
    } else if (f.geometry?.type === 'LineString' && kind === 'orbit') {
      const latlngs = (f.geometry.coordinates as [number, number][]).map(([lon, lat]) => [lat, lon] as [number, number]);
      const moonId = String(p['moon'] ?? '');
      const real = REAL_ORBITS[moonId as keyof typeof REAL_ORBITS];
      const compressed = String(p['scale'] ?? '') === 'log-compressed';
      const isHome = moonId === 'ganymede';
      Lref.polyline(latlngs, {
        color: isHome ? '#ff8a6a' : compressed ? '#887766' : '#f2c85a',
        dashArray: compressed ? '2 8' : isHome ? '6 4' : '4 6',
        weight: isHome ? 2.25 : 1.25,
        opacity: compressed ? 0.45 : isHome ? 0.85 : 0.55,
      })
        .bindPopup(
          real
            ? `<b>RING ${real.ring}${isHome ? ' · KENSHI' : ''}</b><br>${String(p['name'] ?? '')}<br>a ${real.a_km.toLocaleString()} km · ${real.a_au} AU<br>P ${real.period_d} d${real.sync ? ' · tidally locked (geosync spin)' : ''}${'laplace' in real ? `<br>Laplace ×${real.laplace} vs Ganymede` : ''}`
            : `<b>${String(p['name'] ?? 'orbit')}</b>`,
        )
        .addTo(layer);
    } else if (f.geometry?.type === 'Polygon' && kind === 'system-bounds') {
      const ring = (f.geometry.coordinates[0] as [number, number][]).map(
        ([lon, lat]) => [lat, lon] as [number, number],
      );
      Lref.polygon(ring, {
        color: '#f2c85a',
        weight: 1,
        dashArray: '8 6',
        fillOpacity: 0.03,
      })
        .bindPopup(
          'ORIGIN = Jupiter<br>KENSHI rides RING III (Ganymede)<br>Io:Europa:Ganymede Laplace 4:2:1 · real AU',
        )
        .addTo(layer);
    }
  }

  moonsLayer.clearLayers();
  orbitBodies = [];

  for (const m of pendingMoons) {
    const real = REAL_ORBITS[m.id as keyof typeof REAL_ORBITS];
    const periodD = real?.period_d ?? m.periodD;
    const laplaceN = real && 'laplace' in real ? real.laplace : null;
    const sync = real?.sync ?? false;
    const ring = real?.ring ?? '?';
    // Place at REAL TIME mean longitude (J2000 + wall clock)
    const phase0 = realPhaseRad(m.id, periodD);
    const [lat0, lon0] = moonLatLon(m.rDeg, phase0);
    const marker = Lref.circleMarker([lat0, lon0], {
      radius: m.kenshi ? Math.max(m.px, 12) : m.px,
      color: m.kenshi ? '#ff8a6a' : '#c4a35a',
      fillColor: m.kenshi ? '#f2c85a' : '#c4a35a',
      fillOpacity: 0.92,
      weight: m.kenshi ? 3 : 2,
    });
    const p = m.props;
    const diam = p['diameter_km'] != null ? `<br>⌀ ${String(p['diameter_km'])} km` : '';
    const aLine = real
      ? `<br>a ${real.a_km.toLocaleString()} km · ${real.a_au} AU`
      : p['semi_major_au'] != null
        ? `<br>a ${String(p['semi_major_au'])} AU`
        : '';
    marker.bindPopup(
      `<b>RING ${ring}${m.kenshi ? ' · KENSHI HOME' : ''}</b><br>${m.name}<br>${String(p['designation'] ?? '')}${diam}${aLine}<br>P ${periodD} d · <b>REAL TIME</b> · origin ♃${sync ? '<br>tidally locked (1:1 geosync spin)' : ''}${laplaceN != null ? `<br>Laplace ≈×${laplaceN} vs Ganymede` : ''}<br><i>${m.kenshi ? 'Kenshi lives on this moon — geosync face toward Jupiter' : String(p['kenshi_sky'] ? `Kenshi sky saw: ${p['kenshi_sky']}` : p['note'] ?? '')}</i>`,
    );
    marker.on('click', () => {
      const seat = JOVIAN.find((s) => s.id === m.id || (m.kenshi && s.dive));
      if (seat) void goMoon(seat);
    });
    marker.addTo(moonsLayer);

    const label = Lref.marker([lat0, lon0], {
      interactive: false,
      keyboard: false,
      icon: Lref.divIcon({
        className: '',
        html: `<div class="jv-moon-label${m.kenshi ? ' home' : ''}">${ring}${m.kenshi ? ' KENSHI' : ''} ${m.name.split('·')[0]?.trim() ?? m.name}</div>`,
        iconSize: [120, 14],
        iconAnchor: [-8, 7],
      }),
    }).addTo(moonsLayer);

    let spoke: L.Polyline | null = null;
    let geosyncHalo: L.Circle | null = null;
    if (m.kenshi || m.id === 'ganymede') {
      spoke = Lref.polyline(
        [
          [jupiterLat, jupiterLon],
          [lat0, lon0],
        ],
        { color: '#ff6b4a', dashArray: '6 4', weight: 2, opacity: 0.9 },
      )
        .bindPopup('RING III geosync · Ganymede/Kenshi always faces Jupiter')
        .addTo(moonsLayer);
      geosyncHalo = Lref.circle([lat0, lon0], {
        radius: 28_000,
        color: '#ff8a6a',
        weight: 1.5,
        dashArray: '4 4',
        fillOpacity: 0.06,
        fillColor: '#f2c85a',
        interactive: false,
      }).addTo(moonsLayer);
    }

    orbitBodies.push({
      id: m.id,
      name: m.name,
      ring,
      rDeg: m.rDeg,
      periodD,
      phase0,
      laplaceN,
      px: m.px,
      kenshi: m.kenshi,
      sync,
      marker,
      label,
      spoke,
      geosyncHalo,
    });
  }

  startOrbitClock();
}

function wireToolbar(map: L.Map): void {
  const bind = (id: string, fn: () => void) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('btn-view-world', () => goSolar());
  bind('btn-view-globe', () => goSolar());
  bind('btn-walk-moon', () => {
    // Luna is Earth-vision — leave Kenshi seat if active
    leaveOrreryMode();
    const q = new URLSearchParams(location.search);
    if ((q.get('moon') || '').match(/ganymede|kenshi/)) {
      q.set('moon', 'luna');
      location.href = `/?${q.toString()}#luna`;
      return;
    }
    map.setView([0.67, 23.47], 5);
    void enableSource('solar-moons');
  });
  bind('btn-walk-ganymede', () => {
    // Hard dive into SEPARATE Kenshi plate (reload seat)
    leaveOrreryMode();
    location.href =
      '/?moon=ganymede&lat=30&lon=180&zoom=7&offline=1&trueLocal=1&agent=1#ganymede-kenshi';
  });

  // Solar button (add if missing)
  let solarBtn = document.getElementById('btn-solar-jovian');
  if (!solarBtn) {
    const right = document.querySelector('.toolbar-right');
    if (right) {
      solarBtn = document.createElement('button');
      solarBtn.id = 'btn-solar-jovian';
      solarBtn.title = 'Solar → Jupiter center · moons on real-AU rings';
      solarBtn.setAttribute('aria-label', 'Solar and Jovian moons');
      solarBtn.textContent = 'Solar · Jupiter';
      right.insertBefore(solarBtn, right.querySelector('#btn-walk-moon'));
    }
  }
  solarBtn?.addEventListener('click', () => {
    goJovianOverview();
    ensurePanel();
  });
}

export function initJovianSolar(map: L.Map): void {
  host = map;
  Lref = (window as unknown as { L: typeof L }).L;
  if (!Lref) return;
  layer = Lref.layerGroup().addTo(map);
  ensurePanel();
  wireToolbar(map);
  void enableSource('jovian-system');
  void paintLayer();

  map.on('zoomend', () => {
    const z = map.getZoom();
    if (z <= SOLAR_ZOOM + 1) ensurePanel();
    // Camera free — do not re-pin view. Orbit origin is Jupiter in tickOrbits.
  });

  // Deep-link ?moon=ganymede|io|europa|callisto|jupiter|dark|system
  const q = new URLSearchParams(location.search);
  const moon = (q.get('moon') || location.hash.replace('#', '')).toLowerCase();
  if (moon.includes('jupiter') || moon === 'system' || moon.includes('orrery')) {
    goJovianOverview();
    return;
  }
  const seat = JOVIAN.find((m) => m.id === moon || (moon.includes('ganymede') && m.dive) || (moon.includes('kenshi') && m.dive));
  if (seat) void goMoon(seat);
}

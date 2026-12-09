// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Kenshi visibility gate — NOT from Earth.
 * Must be on/near Ganymede or Callisto to see the Kenshi world plate.
 */
import type * as L from 'leaflet';
import { enableSource, disableSource, getAllSources } from './datasources.js';

const SEATS = [
  { id: 'ganymede', lat: 30.0, lon: 180.0, r: 14.0 }, // full globe pad + sky moons
  { id: 'callisto', lat: 27.5, lon: 185.0, r: 8.0 },
] as const;

const EARTH_R = 25; // deg — Michigan/Earth local neighborhood
const EARTH = { lat: 42.73, lon: -84.48 };

function near(a: { lat: number; lon: number }, b: { lat: number; lon: number }, r: number): boolean {
  const dlat = a.lat - b.lat;
  let dlon = a.lon - b.lon;
  if (dlon > 180) dlon -= 360;
  if (dlon < -180) dlon += 360;
  return Math.hypot(dlat, dlon) <= r;
}

export function canSeeKenshi(map: L.Map): boolean {
  // Desk deep-link / TRUE LOCAL seat — always show Kenshi.Reborn
  try {
    const q = new URLSearchParams(location.search);
    const moon = (q.get('moon') || location.hash.replace('#', '')).toLowerCase();
    if (
      moon.includes('ganymede') ||
      moon.includes('kenshi') ||
      moon.includes('jupiter') ||
      moon.includes('orrery')
    ) {
      return true;
    }
  } catch {
    /* ignore */
  }
  if (typeof document !== 'undefined' && document.body.classList.contains('jovian-orrery')) {
    return true;
  }
  const c = map.getCenter();
  const z = map.getZoom();
  // Earth local / low solar overview — never show Kenshi plate
  if (near({ lat: c.lat, lon: c.lng }, EARTH, EARTH_R) && z >= 4) return false;
  if (z <= 2) return false;
  // Inside Jupiter orrery pad — moons orbiting ♃ (Kenshi = Ganymede geosync)
  if (c.lng > 130 && c.lng < 205 && c.lat > -5 && c.lat < 65 && z >= 3) return true;
  return SEATS.some((s) => near({ lat: c.lat, lon: c.lng }, s, s.r));
}

let pill: HTMLElement | null = null;

function ensurePill(): HTMLElement {
  if (pill) return pill;
  pill = document.createElement('div');
  pill.id = 'kenshi-gate-pill';
  Object.assign(pill.style, {
    position: 'absolute',
    top: '56px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '1100',
    padding: '6px 12px',
    borderRadius: '999px',
    border: '1px solid #f2c85a66',
    background: '#0c1016ee',
    color: '#f2c85a',
    font: '11px/1.3 ui-monospace,monospace',
    pointerEvents: 'none',
  } as CSSStyleDeclaration);
  const host = document.getElementById('map')?.parentElement ?? document.body;
  host.appendChild(pill);
  return pill;
}

export function applyKenshiGate(map: L.Map): void {
  const ok = canSeeKenshi(map);
  const srcs = getAllSources();
  const kenshiOn = !!srcs['kenshi-world']?.enabled;

  if (ok && !kenshiOn) {
    void enableSource('kenshi-world');
    void enableSource('kenshi-plate');
  } else if (!ok && kenshiOn) {
    disableSource('kenshi-world');
  }

  const el = ensurePill();
  const orrery =
    document.body.classList.contains('jovian-orrery') ||
    /jupiter|orrery|system/i.test(
      new URLSearchParams(location.search).get('moon') || location.hash,
    );
  if (ok && orrery) {
    el.textContent = '♃ moons orbiting · Kenshi = Ganymede geosync · dive to Flatland';
    el.style.borderColor = '#f2c85a';
    el.style.color = '#f2c85a';
  } else if (ok) {
    el.textContent = 'KENSHI · PIP Flatland/Globe · Wiki · tri';
    el.style.borderColor = '#f2c85a';
    el.style.color = '#f2c85a';
  } else {
    el.textContent = 'KENSHI hidden from Earth · go Ganymede or Callisto';
    el.style.borderColor = '#ff6b4a66';
    el.style.color = '#ff6b4a';
  }
}

export function initKenshiGate(map: L.Map): void {
  const tick = () => applyKenshiGate(map);
  map.on('moveend', tick);
  map.on('zoomend', tick);
  tick();
}

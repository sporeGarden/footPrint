// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Day-angle planes — same Earth ORIGIN, different sun/moon day angles.
 * Left / Center / Right = dawn / noon / dusk (or moon) at one lat/lng.
 * TRUE LOCAL · offline · uses astro.ts (no network).
 */

import type * as L from 'leaflet';
import { destinationPoint, moonAltAz, sunAltAz } from './astro.js';

export type EyeId = 'left' | 'center' | 'right';

/** Hours offset from "today local noon" for each planar eye. */
export const DAY_ANGLE_HOURS: Record<EyeId, number> = {
  left: -6, // dawn / morning sun
  center: 0, // local solar noon-ish
  right: 6, // dusk / evening sun
};

export const EYE_LABEL: Record<EyeId, string> = {
  left: 'dawn · sun AM',
  center: 'noon · sun zenith',
  right: 'dusk · sun PM',
};

const CH = 'footprint-origin-v1';
const RAY_KM = 0.45;

export function readEye(): EyeId {
  const q = new URLSearchParams(location.search);
  const e = (q.get('eye') || 'center').toLowerCase();
  if (e === 'left' || e === 'right' || e === 'center') return e;
  return 'center';
}

function localNoon(base: Date): Date {
  const d = new Date(base);
  d.setHours(12, 0, 0, 0);
  return d;
}

export function eyeDate(eye: EyeId, base: Date = new Date()): Date {
  const d = localNoon(base);
  d.setHours(d.getHours() + DAY_ANGLE_HOURS[eye]);
  return d;
}

export function initDayAngles(map: L.Map): void {
  // Kenshi.Reborn / Ganymede desk — no Earth-origin broadcast stealing the camera
  try {
    const q = new URLSearchParams(location.search);
    const moon = (q.get('moon') || '').toLowerCase();
    if (moon.includes('ganymede') || moon.includes('kenshi')) return;
  } catch {
    /* continue */
  }
  const eye = readEye();
  const Lref = (window as unknown as { L: typeof L }).L;
  if (!Lref) return;

  const layer = Lref.layerGroup().addTo(map);
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CH) : null;
  let applying = false;

  function paint(): void {
    const c = map.getCenter();
    const lat = c.lat;
    const lon = c.lng;
    const dt = eyeDate(eye);
    const sun = sunAltAz(lat, lon, dt);
    const moon = moonAltAz(lat, lon, dt);
    layer.clearLayers();

    const sunEnd = destinationPoint(lat, lon, sun.azDeg, RAY_KM);
    const moonEnd = destinationPoint(lat, lon, moon.azDeg, RAY_KM * 0.75);

    Lref.circleMarker([lat, lon], {
      radius: 5,
      color: '#facc15',
      fillColor: '#fde68a',
      fillOpacity: 0.95,
      weight: 2,
    })
      .bindTooltip(`ORIGIN · ${eye} · ${EYE_LABEL[eye]}`, { permanent: false })
      .addTo(layer);

    Lref.polyline(
      [
        [lat, lon],
        [sunEnd.lat, sunEnd.lon],
      ],
      { color: '#f97316', weight: 3, opacity: 0.9, dashArray: undefined },
    )
      .bindTooltip(
        `☀ sun az ${sun.azDeg.toFixed(0)}° alt ${sun.altDeg.toFixed(0)}° · ${dt.toLocaleTimeString()}`,
        { sticky: true },
      )
      .addTo(layer);

    Lref.polyline(
      [
        [lat, lon],
        [moonEnd.lat, moonEnd.lon],
      ],
      { color: '#93c5fd', weight: 2, opacity: 0.75, dashArray: '6 4' },
    )
      .bindTooltip(
        `☾ moon az ${moon.azDeg.toFixed(0)}° alt ${moon.altDeg.toFixed(0)}°`,
        { sticky: true },
      )
      .addTo(layer);

    const pill = document.getElementById('status-cas');
    if (pill) {
      pill.textContent = `DAY ${eye}: ☀${sun.azDeg.toFixed(0)}°/${sun.altDeg.toFixed(0)}° ☾${moon.azDeg.toFixed(0)}°`;
      pill.title = EYE_LABEL[eye] + ' · same ORIGIN · different day angle';
    }

    // tell sibling planes: same origin
    if (bc && !applying) {
      bc.postMessage({
        type: 'origin',
        eye,
        lat,
        lon,
        zoom: map.getZoom(),
        at: Date.now(),
      });
    }
  }

  map.on('moveend', paint);
  map.on('zoomend', paint);
  paint();

  if (bc) {
    bc.onmessage = (ev: MessageEvent) => {
      const m = ev.data;
      if (!m || m.type !== 'origin') return;
      if (m.eye === eye) return;
      if (typeof m.lat !== 'number' || typeof m.lon !== 'number') return;
      const cur = map.getCenter();
      if (Math.abs(cur.lat - m.lat) < 1e-7 && Math.abs(cur.lng - m.lon) < 1e-7) return;
      applying = true;
      map.setView([m.lat, m.lon], typeof m.zoom === 'number' ? m.zoom : map.getZoom(), {
        animate: false,
      });
      applying = false;
      paint();
    };
  }

  (window as unknown as { FootPrintDayAngles?: unknown }).FootPrintDayAngles = {
    eye,
    label: EYE_LABEL[eye],
    hours: DAY_ANGLE_HOURS[eye],
    paint,
  };
}

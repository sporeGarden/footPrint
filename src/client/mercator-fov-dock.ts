// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Right plate — MAP (city→state→world Mercator) · FLAT ORRERY / GALAXY rings.
 * Across from LEFT globe trackball (sphere Earth → orrery → intergalactic).
 * Flat rings = desk pedagogy; true stage lives on the LEFT sphere.
 */
import type * as L from 'leaflet';
import { LAND_FALLBACK } from './globe/land.js';
import { mapAuRadius, orreryAt, ORRERY_PLANET_ORDER } from './globe/orrery.js';
import { GALAXY_OUTER_LY, MW_EDGE_LY, OORT_OUTER_LY, mapLyRadius } from './globe/galaxy.js';
import { applyMemberMode } from './view-packs.js';
import {
  bandLabel,
  rightDockTitle,
  zoomBand,
  type ZoomBand,
} from './globe/zoom-bands.js';
import type { Member } from './globe/constants.js';
import './mercator-fov-dock.css';

const LAT_MAX = 85;
const OUTER_AU = 40;

function mercatorXY(
  lon: number,
  lat: number,
  w: number,
  h: number,
): { x: number; y: number } {
  const φ = Math.max(-LAT_MAX, Math.min(LAT_MAX, lat)) * (Math.PI / 180);
  const x = ((lon + 180) / 360) * w;
  const y = (0.5 - Math.log(Math.tan(Math.PI / 4 + φ / 2)) / (2 * Math.PI)) * h;
  return { x, y };
}

function currentMember(): Member {
  if (document.body.classList.contains('fp-member-galaxy')) return 'galaxy';
  if (document.body.classList.contains('fp-member-solar')) return 'solar';
  if (document.body.classList.contains('fp-member-globe')) return 'globe';
  return 'mercator';
}

function drawMercatorMap(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  map: L.Map,
  band: ZoomBand,
): void {
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  const wash = ctx.createRadialGradient(W * 0.5, H * 0.55, 4, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
  wash.addColorStop(0, 'rgba(242,200,90,0.12)');
  wash.addColorStop(1, 'rgba(242,200,90,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(242,200,90,0.18)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    const a = mercatorXY(lon, -LAT_MAX, W, H);
    const b = mercatorXY(lon, LAT_MAX, W, H);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const a = mercatorXY(-180, lat, W, H);
    const b = mercatorXY(180, lat, W, H);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  {
    const a = mercatorXY(-180, 0, W, H);
    const b = mercatorXY(180, 0, W, H);
    ctx.strokeStyle = 'rgba(242,200,90,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(90, 140, 110, 0.55)';
  ctx.strokeStyle = 'rgba(160, 200, 170, 0.45)';
  ctx.lineWidth = 0.8;
  for (const ring of LAND_FALLBACK) {
    ctx.beginPath();
    let started = false;
    for (const [lon, lat] of ring) {
      const p = mercatorXY(lon, lat, W, H);
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const b = map.getBounds();
  const corners = [
    mercatorXY(b.getWest(), b.getNorth(), W, H),
    mercatorXY(b.getEast(), b.getNorth(), W, H),
    mercatorXY(b.getEast(), b.getSouth(), W, H),
    mercatorXY(b.getWest(), b.getSouth(), W, H),
  ];
  ctx.beginPath();
  ctx.moveTo(corners[0]!.x, corners[0]!.y);
  for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i]!.x, corners[i]!.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(232, 180, 80, 0.32)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 200, 90, 0.98)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  const c = map.getCenter();
  const cp = mercatorXY(c.lng, c.lat, W, H);
  ctx.strokeStyle = '#f2c85a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cp.x - 5, cp.y);
  ctx.lineTo(cp.x + 5, cp.y);
  ctx.moveTo(cp.x, cp.y - 5);
  ctx.lineTo(cp.x, cp.y + 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cp.x, cp.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c85a';
  ctx.fill();

  ctx.fillStyle = 'rgba(242,200,90,0.85)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(bandLabel(band), 6, 12);
}

/** Flat concentric orrery — desk rings (NOT the true sphere; that is LEFT). */
function drawFlatOrrery(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.fillStyle = '#060810';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2 - 4;
  const R = Math.min(W, H) * 0.42;

  const bodies = orreryAt(new Date());
  const byId = new Map(bodies.map((b) => [b.id, b]));

  for (const id of ORRERY_PLANET_ORDER) {
    const mean = byId.get(id)?.meanAu ?? 1;
    const rr = mapAuRadius(mean, OUTER_AU) * R;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(224,168,106,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Sun
  ctx.fillStyle = '#f5c542';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  for (const id of ORRERY_PLANET_ORDER) {
    const b = byId.get(id);
    if (!b) continue;
    const ang = Math.atan2(b.yAu, b.xAu);
    const rr = mapAuRadius(b.au, OUTER_AU) * R;
    const x = cx + Math.cos(ang) * rr;
    const y = cy + Math.sin(ang) * rr;
    const rPin = id === 'jupiter' ? 3.5 : id === 'earth' ? 2.8 : 2.2;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(x, y, rPin, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(224,168,106,0.9)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FLAT · desk rings', cx, H - 18);
  ctx.fillStyle = 'rgba(180,190,210,0.7)';
  ctx.fillText('sphere = LEFT', cx, H - 8);
}

/** Flat log-ly galaxy plate — Andromeda + furthest rings (sphere = LEFT). */
function drawFlatGalaxy(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.fillStyle = '#060810';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2 - 4;
  const R = Math.min(W, H) * 0.42;

  const rings: { ly: number; color: string }[] = [
    { ly: OORT_OUTER_LY, color: 'rgba(190,220,255,0.55)' },
    { ly: MW_EDGE_LY, color: 'rgba(255,200,120,0.5)' },
    { ly: 2_540_000, color: 'rgba(232,240,255,0.45)' },
    { ly: 53_000_000, color: 'rgba(195,155,211,0.4)' },
    { ly: 13_400_000_000, color: 'rgba(255,107,138,0.4)' },
    { ly: GALAXY_OUTER_LY, color: 'rgba(245,246,250,0.35)' },
  ];
  for (const ring of rings) {
    const rr = mapLyRadius(ring.ly) * R;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.ly === OORT_OUTER_LY || ring.ly === MW_EDGE_LY ? 1.4 : 1;
    ctx.stroke();
  }

  // Sol nest
  ctx.fillStyle = '#f2c85a';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Oort ice pepper
  const oR = mapLyRadius(OORT_OUTER_LY) * R;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rr = oR * (0.55 + (i % 4) * 0.1);
    ctx.fillStyle = 'rgba(200,230,255,0.55)';
    ctx.fillRect(cx + Math.cos(a) * rr - 0.5, cy + Math.sin(a) * rr - 0.5, 1.2, 1.2);
  }

  // MW star pepper (flat desk)
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const rr = mapLyRadius(800 + i * 2200) * R * (0.5 + (i % 5) * 0.1);
    ctx.fillStyle = 'rgba(240,230,210,0.55)';
    ctx.fillRect(cx + Math.cos(a) * rr - 0.5, cy + Math.sin(a) * rr - 0.5, 1.2, 1.2);
  }

  // Andromeda pin
  const aR = mapLyRadius(2_540_000) * R;
  ctx.fillStyle = '#e8f0ff';
  ctx.beginPath();
  ctx.arc(cx + aR * 0.7, cy - aR * 0.2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // furthest pin
  const fR = mapLyRadius(13_400_000_000) * R;
  ctx.fillStyle = '#ff6b8a';
  ctx.beginPath();
  ctx.arc(cx - fR * 0.55, cy + fR * 0.15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(232,240,255,0.9)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FLAT · MW+log-ly', cx, H - 18);
  ctx.fillStyle = 'rgba(180,190,210,0.7)';
  ctx.fillText('galaxy = LEFT', cx, H - 8);
}

export function initMercatorFovDock(map: L.Map): void {
  let dock = document.getElementById('mercator-fov-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'mercator-fov-dock';
    dock.title =
      'RIGHT plate · MAP city→world · FLAT orrery/galaxy · LEFT = sphere trackball';
    const label = document.createElement('div');
    label.className = 'mercator-fov-label';
    label.textContent = 'MAP · WORLD';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Mercator map / flat orrery / galaxy plate');
    dock.appendChild(canvas);
    dock.appendChild(label);
    document.body.appendChild(dock);
  }

  const canvas = dock.querySelector('canvas');
  const labelEl = dock.querySelector('.mercator-fov-label');
  if (!(canvas instanceof HTMLCanvasElement)) return;

  const draw = (): void => {
    const member = currentMember();
    const band = zoomBand(map.getZoom(), member);
    // Live on mercator + solar (flat orrery) + galaxy (flat log-ly). Globe uses Leaflet #map.
    const live = member === 'mercator' || member === 'solar' || member === 'galaxy';
    dock!.classList.toggle('is-live', live);
    if (labelEl) labelEl.textContent = rightDockTitle(band);
    if (!live) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = dock!.clientWidth || 168;
    const cssH = dock!.clientHeight || 132;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (band === 'galaxy') drawFlatGalaxy(ctx, cssW, cssH);
    else if (band === 'orrery') drawFlatOrrery(ctx, cssW, cssH);
    else drawMercatorMap(ctx, cssW, cssH, map, band);
  };

  map.on('move', draw);
  map.on('zoom', draw);
  map.on('resize', draw);
  window.addEventListener('resize', draw);
  const mo = new MutationObserver(draw);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  dock.addEventListener('click', () => {
    const member = currentMember();
    if (member === 'galaxy') {
      applyMemberMode('solar');
      return;
    }
    if (member === 'solar') {
      applyMemberMode('globe');
      return;
    }
    // Stay on / return to map member
    applyMemberMode('mercator');
  });

  draw();
}

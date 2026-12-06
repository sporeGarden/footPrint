// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * TRIAD GUIDES — the two non-central faces of MAP · GLOBE · ORRERY.
 *
 *   #fp-triad-guide-a  (left / secondary)  · #mercator-fov-dock (right)
 *   Click a guide → promote that face to CENTER.
 *
 * When MAP is center, left guide is the existing #globe-trackball (globe);
 * right dock paints ORRERY. When GLOBE/ORRERY is center, both docks paint.
 */
import type * as L from 'leaflet';
import { LAND_FALLBACK } from './globe/land.js';
import { mapAuRadius, orreryAt, ORRERY_PLANET_ORDER } from './globe/orrery.js';
import { applyMemberMode } from './view-packs.js';
import { zoomBand } from './globe/zoom-bands.js';
import type { Member } from './globe/constants.js';
import {
  memberFromTriadFace,
  triadFaceLabel,
  triadRoles,
  type TriadFace,
} from './member-triad.js';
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

  ctx.fillStyle = 'rgba(242,200,90,0.85)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GUIDE · MAP', 6, 12);
}

function drawFlatGlobe(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.fillStyle = '#060810';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) * 0.38;
  const g = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, 2, cx, cy, R);
  g.addColorStop(0, '#1a4a6e');
  g.addColorStop(0.55, '#0d2840');
  g.addColorStop(1, '#061018');
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,220,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // simple land silhouettes
  ctx.fillStyle = 'rgba(90, 140, 110, 0.65)';
  for (const ring of LAND_FALLBACK.slice(0, 8)) {
    ctx.beginPath();
    let started = false;
    for (const [lon, lat] of ring) {
      const φ = (lat * Math.PI) / 180;
      const λ = (lon * Math.PI) / 180;
      const x = cx + Math.cos(φ) * Math.sin(λ) * R * 0.92;
      const y = cy - Math.sin(φ) * R * 0.92;
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,180,220,0.9)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GUIDE · GLOBE', cx, H - 8);
}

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
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(x, y, id === 'earth' ? 2.8 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(224,168,106,0.9)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GUIDE · ORRERY', cx, H - 8);
}

function paintFace(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  face: TriadFace,
  map: L.Map,
): void {
  if (face === 'map') drawMercatorMap(ctx, W, H, map);
  else if (face === 'globe') drawFlatGlobe(ctx, W, H);
  else drawFlatOrrery(ctx, W, H);
}

function ensureDock(
  id: string,
  className: string,
  title: string,
): { dock: HTMLElement; canvas: HTMLCanvasElement; label: HTMLElement } {
  let dock = document.getElementById(id);
  if (!dock) {
    dock = document.createElement('div');
    dock.id = id;
    dock.className = className;
    const label = document.createElement('div');
    label.className = 'mercator-fov-label';
    label.textContent = title;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', title);
    dock.appendChild(canvas);
    dock.appendChild(label);
    document.body.appendChild(dock);
  }
  const canvas = dock.querySelector('canvas');
  const label = dock.querySelector('.mercator-fov-label');
  if (!(canvas instanceof HTMLCanvasElement) || !(label instanceof HTMLElement)) {
    throw new Error(`triad guide ${id} missing canvas/label`);
  }
  return { dock, canvas, label };
}

function resizePaint(
  canvas: HTMLCanvasElement,
  face: TriadFace,
  map: L.Map,
): void {
  const rect = canvas.parentElement?.getBoundingClientRect();
  const cssW = Math.max(80, Math.round(rect?.width ?? 168));
  const cssH = Math.max(80, Math.round(rect?.height ?? 132));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintFace(ctx, cssW, cssH, face, map);
}

export function initMercatorFovDock(map: L.Map): void {
  const right = ensureDock(
    'mercator-fov-dock',
    'fp-triad-guide fp-triad-guide-right',
    'GUIDE',
  );
  const left = ensureDock(
    'fp-triad-guide-a',
    'fp-triad-guide fp-triad-guide-left',
    'GUIDE',
  );

  function promote(face: TriadFace): void {
    applyMemberMode(memberFromTriadFace(face));
  }

  right.dock.addEventListener('click', () => {
    const face = right.dock.dataset['face'] as TriadFace | undefined;
    if (face) promote(face);
  });
  left.dock.addEventListener('click', () => {
    const face = left.dock.dataset['face'] as TriadFace | undefined;
    if (face) promote(face);
  });

  function sync(): void {
    const member = currentMember();
    const roles = triadRoles(member);
    const [g0, g1] = roles.guides;

    // Right dock always paints first guide that isn't the live globe-trackball
    // Map center → trackball is globe guide → right = orrery (g1 if g0=globe)
    // Globe/orrery center → left dock active for one guide, right for the other
    const mapIsCenter = roles.center === 'map';

    document.body.classList.toggle('fp-triad-map-center', mapIsCenter);
    document.body.classList.toggle('fp-triad-sphere-center', !mapIsCenter);
    document.body.dataset['triadCenter'] = roles.center;
    document.body.dataset['triadGuides'] = roles.guides.join('+');

    if (mapIsCenter) {
      // Left guide = live #globe-trackball; hide secondary left dock
      left.dock.classList.remove('is-live');
      const rightFace: TriadFace = g0 === 'globe' ? g1 : g0;
      right.dock.dataset['face'] = rightFace;
      right.label.textContent = `GUIDE · ${triadFaceLabel(rightFace)}`;
      right.dock.title = `Click → ${rightFace} becomes CENTER · ${roles.center} stays with ${roles.guides.join('+')} guides`;
      right.dock.classList.add('is-live');
      resizePaint(right.canvas, rightFace, map);
    } else {
      // Both docks live: g0 left, g1 right
      left.dock.dataset['face'] = g0;
      right.dock.dataset['face'] = g1;
      left.label.textContent = `GUIDE · ${triadFaceLabel(g0)}`;
      right.label.textContent = `GUIDE · ${triadFaceLabel(g1)}`;
      left.dock.title = `Click → promote ${g0} to CENTER`;
      right.dock.title = `Click → promote ${g1} to CENTER`;
      left.dock.classList.add('is-live');
      right.dock.classList.add('is-live');
      resizePaint(left.canvas, g0, map);
      resizePaint(right.canvas, g1, map);
    }

    void zoomBand(map.getZoom(), member);
  }

  map.on('move zoom moveend zoomend', sync);
  window.addEventListener('resize', sync);
  // Member class changes — observe body classList
  const mo = new MutationObserver(sync);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  sync();
  window.setInterval(sync, 4000); // orrery planets drift
}

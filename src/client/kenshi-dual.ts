// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Kenshi PIP plates.
 *
 * Orrery (jovian-orrery):
 *   FIELD = Jupiter orrery + tidally-locked Kenshi seat on RING III
 *   LEFT corner  = GLOBE PIP
 *   RIGHT corner = Flatland minimap
 *
 * Dive (non-orrery): Flatland primary / Globe stage swap as before.
 *
 * Face law (RING III · Ganymede):
 *   dark tip → Jupiter (anchor) · Io + Europa
 *   Kenshi living face → Callisto + Himalia
 */
import * as L from 'leaflet';
import { ganymedeFaceLaw, mapBearing, onJovianSky, readJovianSky } from './jovian-sky.js';

/** Sol seat on FootPrint solar pad — parallel sun rays for Jovian day. */
const SOLARIS = { lat: 0, lon: 0 };
const BIOME_URLS = [
  '/data/game/biomemap.png?v=ocean-blue',
  '/footprint/data/game/biomemap.png?v=ocean-blue',
];

/**
 * Real Ganymede (Jupiter III) — JPL / IAU mean radius + triaxial diameters (km).
 */
export const GANYMEDE_PHYS = {
  meanRadiusKm: 2631.2,
  diamX_km: 5271.48,
  diamY_km: 5264.76,
  diamZ_km: 5258.56,
  /** Egg tip stretches toward Jupiter — dark ocean / Atlantis (anchor). */
  eggTipStretch: 1.12,
  /** Kenshi living face ≈ 20% — looks outward to Callisto + Himalia. */
  kenshiFracOfGlobe: 0.2,
  landmassKm2: 12_768_271,
  seatKm2: 17_399_933,
  get rx(): number {
    return (this.diamX_km / 2) * this.eggTipStretch;
  },
  get ry(): number {
    return this.diamY_km / 2;
  },
  get rz(): number {
    return this.diamZ_km / 2;
  },
  get diameterMeanKm(): number {
    return this.meanRadiusKm * 2;
  },
} as const;

/** Flatland Mercator pad = day face (resident POV) — the only shared-field plate. */
export const KENSHI_FLATLAND: L.LatLngBoundsLiteral = [
  [25.5, 171.0],
  [34.5, 179.5],
];

/** @deprecated kept for seat imports — PIP uses Flatland only in the field. */
export const KENSHI_GLOBE_DISK = KENSHI_FLATLAND;
/** @deprecated — no side-by-side mega. */
export const KENSHI_DUAL_MEGA = KENSHI_FLATLAND;

type DualMode = 'flatland' | 'globe';

let host: L.Map | null = null;
let pip: HTMLElement | null = null;
let globePip: HTMLElement | null = null;
let stage: HTMLElement | null = null;
let stageCanvas: HTMLCanvasElement | null = null;
let pipCanvas: HTMLCanvasElement | null = null;
let globePipCanvas: HTMLCanvasElement | null = null;
let primaryChip: HTMLElement | null = null;
let biomeUrl: string | null = null;
let biomeImg: HTMLImageElement | null = null;
let biomePixels: ImageData | null = null;
let mode: DualMode = 'flatland';
let raf = 0;
/** Orbital phase around ♃ — drives sun; texture stays tidally locked. */
let yaw = 0.4;
/** Kenshi living-face bearing (map plane) → Callisto/Himalia. */
let faceKenshiAng = 0;
/** Dark triad bearing → Jupiter / Io / Europa. */
let faceDarkAng = Math.PI;
let last = 0;
let lastPaint = 0;
let seatMarker: L.Marker | null = null;
let seatCanvas: HTMLCanvasElement | null = null;
let sunTraceLine: L.Polyline | null = null;
let shadowWedge: L.Polygon | null = null;
let unsubSky: (() => void) | null = null;
/** Map-plane angle from Ganymede → Solaris (lit face looks this way). */
let solarisAng = 0;
/** Seat disk pixel size (zoom-scaled). */
let seatPx = 120;

async function resolveBiome(): Promise<string | null> {
  for (const url of BIOME_URLS) {
    try {
      const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (r.ok) return url;
    } catch {
      /* next */
    }
  }
  return BIOME_URLS[0] ?? null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`biome load failed: ${src}`));
    img.src = src;
  });
}

async function drinkBiome(src: string): Promise<void> {
  biomeImg = await loadImage(src);
  const cv = document.createElement('canvas');
  cv.width = biomeImg.naturalWidth || biomeImg.width;
  cv.height = biomeImg.naturalHeight || biomeImg.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.drawImage(biomeImg, 0, 0);
  biomePixels = ctx.getImageData(0, 0, cv.width, cv.height);
}

function sampleBiome(u: number, v: number): [number, number, number] {
  if (!biomePixels) return [40, 32, 24];
  const w = biomePixels.width;
  const h = biomePixels.height;
  const uu = ((u % 1) + 1) % 1;
  const vv = Math.min(1, Math.max(0, v));
  const x = Math.min(w - 1, Math.max(0, Math.floor(uu * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor((1 - vv) * (h - 1))));
  const i = (y * w + x) * 4;
  const d = biomePixels.data;
  return [d[i] ?? 40, d[i + 1] ?? 32, d[i + 2] ?? 24];
}

function paintGanymedeGlobe(
  canvas: HTMLCanvasElement,
  yawRad: number,
  opts?: {
    size?: number;
    showCaption?: boolean;
    showFaceGuides?: boolean;
    /** Top-down orrery seat: tidal-lock ♃ in map plane + Solaris terminator. */
    orbitTop?: boolean;
    /** Map-plane angle toward Solaris (lit face / sun trace). */
    solarisAng?: number;
    /** Map-plane angle of Jupiter from Ganymede (dark tip lock). */
    jupiterAng?: number;
  },
): void {
  const size = opts?.size ?? 640;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const ax = GANYMEDE_PHYS.rx / GANYMEDE_PHYS.meanRadiusKm;
  const ay = GANYMEDE_PHYS.ry / GANYMEDE_PHYS.meanRadiusKm;
  const az = GANYMEDE_PHYS.rz / GANYMEDE_PHYS.meanRadiusKm;
  const orbitTop = !!opts?.orbitTop;
  const solAng = opts?.solarisAng ?? solarisAng;
  const jupAng = opts?.jupiterAng ?? faceDarkAng;
  const fov = 1.05;
  // Day/night from SOLARIS — texture tidally locked (−X = ♃).
  // yawRad = orbital phase around Jupiter (body frame sun crawl).
  const sunBody = normalize3(Math.cos(yawRad), 0.18, Math.sin(yawRad));
  // Map-plane sun (for orbit-top shading) — lit face toward Solaris
  const sunMap = normalize3(Math.cos(solAng), 0, Math.sin(solAng));
  const ambient = orbitTop ? 0.08 : 0.12;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const ndcX = ((px + 0.5) / size) * 2 - 1;
      const ndcY = 1 - ((py + 0.5) / size) * 2;
      let hit: { p: [number, number, number]; t: number } | null;
      if (orbitTop) {
        // Camera above (+Y): map X→lon, map Z→−lat. Rotate so −X body (♃ tip) points to Jupiter on map.
        const dirCam = normalize3(ndcX * fov, -1, ndcY * fov);
        const c = Math.cos(jupAng + Math.PI); // −X aligns to Jupiter bearing
        const s = Math.sin(jupAng + Math.PI);
        // rotate around Y: lock tip to Jupiter azimuth
        const dx = dirCam[0] * c + dirCam[2] * s;
        const dy = dirCam[1];
        const dz = -dirCam[0] * s + dirCam[2] * c;
        hit = intersectEllipsoid(0, 2.9, 0, dx, dy, dz, ax, ay, az);
      } else {
        // Camera on +X looking at Kenshi living face
        const dirCam = normalize3(ndcX * fov, ndcY * fov, -1);
        const dir = normalize3(dirCam[2], dirCam[1], -dirCam[0]);
        hit = intersectEllipsoid(2.85, 0, 0, dir[0], dir[1], dir[2], ax, ay, az);
      }
      const o = (py * size + px) * 4;
      if (!hit) {
        data[o] = 0;
        data[o + 1] = 0;
        data[o + 2] = 0;
        data[o + 3] = 0;
        continue;
      }
      const [vx, vy, vz] = hit.p;
      let nx = vx / (ax * ax);
      let ny = vy / (ay * ay);
      let nz = vz / (az * az);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;

      // Solaris lighting — sharp terminator (shadow of unlit face)
      const sun = orbitTop
        ? normalize3(
            sunMap[0] * Math.cos(jupAng + Math.PI) + sunMap[2] * Math.sin(jupAng + Math.PI),
            0.12,
            -sunMap[0] * Math.sin(jupAng + Math.PI) + sunMap[2] * Math.cos(jupAng + Math.PI),
          )
        : sunBody;
      const ndotRaw = nx * sun[0] + ny * sun[1] + nz * sun[2];
      const ndot = Math.max(0, ndotRaw);
      const night = ndotRaw < 0;
      const shade = night
        ? ambient * 0.45
        : ambient + (1 - ambient) * Math.pow(ndot, 0.85);

      // Body frame: −X = dark tip → Jupiter · +X = Kenshi → Callisto/Himalia
      const rBody = Math.hypot(vx, vy, vz) || 1;
      const lat = Math.asin(Math.max(-1, Math.min(1, vy / rBody)));
      const faceLon = Math.atan2(vz, vx);
      const tip = vx < -0.5;
      const revealed = !tip && vx > 0.12 && Math.abs(lat) < 0.88;
      let r: number;
      let g: number;
      let b: number;
      if (tip) {
        const depth = 0.35 + 0.45 * Math.min(1, (-vx - 0.5) / 0.5);
        r = 6 * depth;
        g = 18 * depth;
        b = 48 * depth + 20;
        const glow = Math.max(0, (-vx - 0.7) / 0.3);
        r += glow * 18;
        g += glow * 12;
        b += glow * 8;
      } else if (revealed) {
        const u = (faceLon / Math.PI + 1) / 2;
        const v = lat / Math.PI + 0.5;
        [r, g, b] = sampleBiome(u, v);
        const eclipse = 0.72 + 0.28 * ndot;
        r *= eclipse;
        g *= eclipse;
        b *= eclipse;
      } else {
        const deep = 0.28 + 0.22 * Math.abs(vx);
        r = 10 * deep;
        g = 28 * deep;
        b = 62 * deep;
      }
      // Terminator band (shadow trace edge)
      const term = 1 - Math.min(1, Math.abs(ndotRaw) * 4);
      if (term > 0.2) {
        r = r * (1 - term * 0.35) + 20 * term;
        g = g * (1 - term * 0.35) + 16 * term;
        b = b * (1 - term * 0.2);
      }
      if (night) {
        r *= 0.35;
        g *= 0.38;
        b *= 0.55;
      }
      const viewDot = orbitTop ? Math.max(0, -ny) : Math.max(0, nx);
      const limb = 0.35 + 0.65 * Math.pow(viewDot, 0.45);
      const rim = Math.pow(1 - viewDot, 2.2);
      data[o] = Math.min(255, r * shade * limb + rim * 40);
      data[o + 1] = Math.min(255, g * shade * limb + rim * 28);
      data[o + 2] = Math.min(255, b * shade * limb + rim * 18);
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const cx = size / 2;
  const cy = size / 2;
  const rr = size * 0.48;

  if (opts?.showFaceGuides !== false || orbitTop) {
    ctx.save();
    // Dark tip → Jupiter (tidal lock)
    const jx = Math.cos(jupAng);
    const jy = -Math.sin(jupAng); // canvas Y down; map lat up
    ctx.strokeStyle = '#ff6b4acc';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = Math.max(1.5, size * 0.012);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + jx * rr * 0.95, cy + jy * rr * 0.95);
    ctx.stroke();
    ctx.fillStyle = '#ff6b4add';
    ctx.font = `700 ${Math.max(8, size * 0.055)}px ui-monospace,monospace`;
    ctx.fillText('dark→♃', cx + jx * rr * 0.55 - 18, cy + jy * rr * 0.55);

    // Shadow / lit-face trace TOWARD Solaris
    const sx = Math.cos(solAng);
    const sy = -Math.sin(solAng);
    ctx.strokeStyle = '#ffe08acc';
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(2, size * 0.014);
    ctx.beginPath();
    ctx.moveTo(cx - sx * rr * 0.2, cy - sy * rr * 0.2);
    ctx.lineTo(cx + sx * rr * 1.05, cy + sy * rr * 1.05);
    ctx.stroke();
    // sun arrow head
    ctx.beginPath();
    ctx.moveTo(cx + sx * rr * 1.05, cy + sy * rr * 1.05);
    ctx.lineTo(cx + sx * rr * 0.88 - sy * rr * 0.08, cy + sy * rr * 0.88 + sx * rr * 0.08);
    ctx.lineTo(cx + sx * rr * 0.88 + sy * rr * 0.08, cy + sy * rr * 0.88 - sx * rr * 0.08);
    ctx.closePath();
    ctx.fillStyle = '#ffe08a';
    ctx.fill();
    ctx.fillStyle = '#ffe08add';
    ctx.fillText('☉ lit→Solaris', cx + sx * rr * 0.35, cy + sy * rr * 0.35 - 4);

    if (!orbitTop) {
      ctx.strokeStyle = '#f2c85acc';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + rr * 0.92, cy - rr * 0.15);
      ctx.stroke();
      ctx.fillStyle = '#f2c85acc';
      ctx.fillText('KENSHI→Callisto Himalia', cx + 8, cy - rr * 0.2);
    }
    ctx.restore();
  }

  const atm = ctx.createRadialGradient(cx, cy, size * 0.46, cx, cy, size * 0.5);
  atm.addColorStop(0, '#0000');
  atm.addColorStop(0.7, '#c8d4e818');
  atm.addColorStop(1, '#f2c85a22');
  ctx.fillStyle = atm;
  ctx.fillRect(0, 0, size, size);

  if (opts?.showCaption) {
    ctx.fillStyle = '#f2c85add';
    ctx.font = `bold ${Math.max(9, size / 32)}px ui-monospace,monospace`;
    ctx.fillText(
      `RING III · tidal-lock · lit→☉ · dark→♃ · ~${Math.round(GANYMEDE_PHYS.kenshiFracOfGlobe * 100)}% Kenshi`,
      8,
      size - 14,
    );
  }
}

function seatSizeForZoom(z: number): number {
  // Sized for orrery readability; grows as you dive toward RING III
  return Math.round(Math.min(168, Math.max(88, 52 + z * 16)));
}

function updateSeatIconSize(map: L.Map, px: number): void {
  if (!seatMarker) return;
  seatPx = px;
  const icon = L.divIcon({
    className: 'kenshi-ganymede-seat-icon',
    html: `<div class="kenshi-ganymede-seat"><canvas class="kenshi-ganymede-seat-globe" width="${px}" height="${px}"></canvas><div class="kenshi-ganymede-seat-cap">III · KENSHI · tidal-lock · lit→☉</div></div>`,
    iconSize: [px, px + 18],
    iconAnchor: [px / 2, px / 2 + 4],
  });
  seatMarker.setIcon(icon);
  seatCanvas = seatMarker.getElement()?.querySelector('canvas') ?? null;
}

function syncSunShadowTrace(g: { lat: number; lon: number }): void {
  if (!host) return;
  const bear = mapBearing(g, SOLARIS);
  solarisAng = bear.ang;
  // Lit-face ray toward Solaris (~8° map span)
  const reach = 8.5;
  const tip = {
    lat: g.lat + bear.dy * reach,
    lon: g.lon + bear.dx * reach,
  };
  // Soft night wedge opposite the sun (shadow cast away from Solaris)
  const half = 0.55;
  const back = {
    lat: g.lat - bear.dy * reach * 0.65,
    lon: g.lon - bear.dx * reach * 0.65,
  };
  const left = {
    lat: g.lat - bear.dx * reach * half - bear.dy * reach * 0.2,
    lon: g.lon + bear.dy * reach * half - bear.dx * reach * 0.2,
  };
  const right = {
    lat: g.lat + bear.dx * reach * half - bear.dy * reach * 0.2,
    lon: g.lon - bear.dy * reach * half - bear.dx * reach * 0.2,
  };

  if (!sunTraceLine) {
    sunTraceLine = L.polyline(
      [
        [g.lat, g.lon],
        [tip.lat, tip.lon],
      ],
      {
        color: '#ffe08a',
        weight: 2.5,
        opacity: 0.9,
        dashArray: '8 5',
        interactive: false,
      },
    )
      .bindTooltip('☉ lit face → Solaris', { sticky: true })
      .addTo(host);
  } else {
    sunTraceLine.setLatLngs([
      [g.lat, g.lon],
      [tip.lat, tip.lon],
    ]);
  }

  if (!shadowWedge) {
    shadowWedge = L.polygon(
      [
        [g.lat, g.lon],
        [left.lat, left.lon],
        [back.lat, back.lon],
        [right.lat, right.lon],
      ],
      {
        color: '#1a2233',
        weight: 1,
        opacity: 0.35,
        fillColor: '#0a1018',
        fillOpacity: 0.28,
        interactive: false,
      },
    )
      .bindTooltip('shadow · night face (away from ☉)', { sticky: true })
      .addTo(host);
  } else {
    shadowWedge.setLatLngs([
      [g.lat, g.lon],
      [left.lat, left.lon],
      [back.lat, back.lon],
      [right.lat, right.lon],
    ]);
  }
}

function syncFaceFromSky(): void {
  const sky = readJovianSky();
  if (!sky) return;
  const law = ganymedeFaceLaw(sky);
  if (!law || !law.ganymede) return;
  faceDarkAng = law.darkAng;
  faceKenshiAng = law.kenshiAng;
  // Orbital phase of Ganymede around Jupiter (body-frame sun crawl / tidal lock)
  yaw = Math.atan2(law.ganymede.lat - sky.jupiter.lat, law.ganymede.lon - sky.jupiter.lon);
  const toSol = mapBearing(law.ganymede, SOLARIS);
  solarisAng = toSol.ang;

  if (seatMarker && host) {
    seatMarker.setLatLng([law.ganymede.lat, law.ganymede.lon]);
    const want = seatSizeForZoom(host.getZoom());
    if (!seatCanvas || Math.abs(want - seatPx) >= 8) {
      updateSeatIconSize(host, want);
    } else if (!seatCanvas) {
      seatCanvas = seatMarker.getElement()?.querySelector('canvas') ?? null;
    }
  }
  syncSunShadowTrace(law.ganymede);
  if (seatCanvas && biomePixels) {
    paintGanymedeGlobe(seatCanvas, yaw, {
      size: seatPx,
      showCaption: false,
      showFaceGuides: true,
      orbitTop: true,
      solarisAng,
      jupiterAng: faceDarkAng,
    });
  }
}

function ensureSeatOnGanymede(map: L.Map): void {
  if (seatMarker) return;
  seatPx = seatSizeForZoom(map.getZoom());
  seatMarker = L.marker([30, 180], {
    icon: L.divIcon({
      className: 'kenshi-ganymede-seat-icon',
      html: `<div class="kenshi-ganymede-seat"><canvas class="kenshi-ganymede-seat-globe" width="${seatPx}" height="${seatPx}"></canvas><div class="kenshi-ganymede-seat-cap">III · KENSHI · tidal-lock · lit→☉</div></div>`,
      iconSize: [seatPx, seatPx + 18],
      iconAnchor: [seatPx / 2, seatPx / 2 + 4],
    }),
    zIndexOffset: 2500,
    title: 'Ganymede · tidal-lock · dark→♃ · lit face → Solaris',
  }).addTo(map);
  seatCanvas = seatMarker.getElement()?.querySelector('canvas') ?? null;
  seatMarker.on('click', () => {
    if (inOrrery()) {
      map.setView(seatMarker!.getLatLng(), Math.max(map.getZoom(), 6));
      return;
    }
    applyMode('globe');
  });
  map.on('zoomend', () => {
    if (!inOrrery()) return;
    updateSeatIconSize(map, seatSizeForZoom(map.getZoom()));
    syncFaceFromSky();
  });
}

function paintFlatland(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !biomeImg) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(biomeImg, 0, 0, w, h);
  ctx.strokeStyle = '#c4a35a99';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

function intersectEllipsoid(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  ax: number,
  ay: number,
  az: number,
): { p: [number, number, number]; t: number } | null {
  const ix = 1 / (ax * ax);
  const iy = 1 / (ay * ay);
  const iz = 1 / (az * az);
  const a = dx * dx * ix + dy * dy * iy + dz * dz * iz;
  const b = 2 * (ox * dx * ix + oy * dy * iy + oz * dz * iz);
  const c = ox * ox * ix + oy * oy * iy + oz * oz * iz - 1;
  const disc = b * b - 4 * a * c;
  if (disc < 0 || a === 0) return null;
  const s = Math.sqrt(disc);
  const t0 = (-b - s) / (2 * a);
  const t1 = (-b + s) / (2 * a);
  const t = t0 > 0.001 ? t0 : t1 > 0.001 ? t1 : -1;
  if (t < 0) return null;
  return { p: [ox + dx * t, oy + dy * t, oz + dz * t], t };
}

function inOrrery(): boolean {
  return typeof document !== 'undefined' && document.body.classList.contains('jovian-orrery');
}

function ensureChrome(map: L.Map): void {
  const root = map.getContainer();

  if (!primaryChip) {
    primaryChip = document.createElement('div');
    primaryChip.id = 'kenshi-pip-primary';
    primaryChip.className = 'kenshi-pip-chip';
    root.appendChild(primaryChip);
  }

  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'kenshi-globe-stage';
    stage.setAttribute('aria-label', 'Ganymede globe stage');
    stageCanvas = document.createElement('canvas');
    stageCanvas.className = 'kenshi-globe-stage-canvas';
    stage.appendChild(stageCanvas);
    const cap = document.createElement('div');
    cap.className = 'kenshi-globe-stage-cap';
    cap.textContent = `GLOBE · RING III Kenshi · ⌀ ${Math.round(GANYMEDE_PHYS.diameterMeanKm)} km · face→Callisto/Himalia`;
    stage.appendChild(cap);
    root.appendChild(stage);
  }

  // LEFT corner — GLOBE PIP (orrery)
  if (!globePip) {
    globePip = document.createElement('button');
    globePip.type = 'button';
    globePip.id = 'kenshi-pip-globe-corner';
    globePip.className = 'kenshi-corner-pip';
    globePip.title = 'Ganymede globe · tidal lock · face→Callisto/Himalia';
    globePipCanvas = document.createElement('canvas');
    globePipCanvas.width = 160;
    globePipCanvas.height = 160;
    const gLabel = document.createElement('span');
    gLabel.className = 'kenshi-pip-mini-label';
    gLabel.textContent = 'GLOBE · RING III';
    globePip.appendChild(globePipCanvas);
    globePip.appendChild(gLabel);
    globePip.addEventListener('click', () => {
      if (inOrrery()) {
        // Stay in orrery — enlarge seat focus only
        const sky = readJovianSky();
        const g = sky?.moons['ganymede'];
        if (g && host) host.setView([g.lat, g.lon], Math.max(host.getZoom(), 5));
        return;
      }
      applyMode('globe');
    });
    root.appendChild(globePip);
  }

  // RIGHT corner — Flatland minimap
  if (!pip) {
    pip = document.createElement('button');
    pip.type = 'button';
    pip.id = 'kenshi-pip-mini';
    pip.className = 'kenshi-corner-pip';
    pip.title = 'Flatland minimap';
    pipCanvas = document.createElement('canvas');
    pipCanvas.width = 160;
    pipCanvas.height = 160;
    const label = document.createElement('span');
    label.className = 'kenshi-pip-mini-label';
    pip.appendChild(pipCanvas);
    pip.appendChild(label);
    pip.addEventListener('click', () => {
      if (inOrrery()) {
        location.href =
          '/?moon=ganymede&lat=30&lon=180&zoom=7&offline=1&trueLocal=1&agent=1#ganymede-kenshi';
        return;
      }
      applyMode(mode === 'flatland' ? 'globe' : 'flatland');
    });
    root.appendChild(pip);
  }
}

function refreshPipPaint(): void {
  const orrery = inOrrery();
  if (orrery) {
    // Both corners live: globe left · flatland right
    if (globePipCanvas) {
      paintGanymedeGlobe(globePipCanvas, yaw, { size: 160, showCaption: false, showFaceGuides: true });
    }
    if (pipCanvas) {
      paintFlatland(pipCanvas);
      const label = pip?.querySelector('.kenshi-pip-mini-label');
      if (label) label.textContent = 'FLATLAND · mini';
      if (pip) pip.title = 'Dive Flatland (Ganymede seat)';
    }
    return;
  }
  if (!pipCanvas || !pip) return;
  const label = pip.querySelector('.kenshi-pip-mini-label');
  if (mode === 'flatland') {
    paintGanymedeGlobe(pipCanvas, yaw, { size: 160, showCaption: false, showFaceGuides: false });
    if (label) label.textContent = 'GLOBE · mini';
    pip.title = 'Open Globe (Flatland stays as minimap)';
  } else {
    paintFlatland(pipCanvas);
    if (label) label.textContent = 'FLATLAND · mini';
    pip.title = 'Open Flatland (Globe stays as minimap)';
  }
}

function tick(now: number): void {
  last = now;
  // Face + orbital phase from live REAL TIME sky (tidally locked seat)
  syncFaceFromSky();
  if (biomePixels && now - lastPaint >= 120) {
    lastPaint = now;
    const orrery = inOrrery();
    if (orrery) {
      refreshPipPaint();
    } else if (mode === 'globe' && stageCanvas) {
      const side = Math.max(
        220,
        Math.min(720, Math.round(Math.min(stage?.clientWidth || 480, stage?.clientHeight || 480) * 0.92)),
      );
      paintGanymedeGlobe(stageCanvas, yaw, { size: side, showCaption: true, showFaceGuides: true });
      if (pipCanvas) paintFlatland(pipCanvas);
    } else if (mode === 'flatland' && pipCanvas) {
      paintGanymedeGlobe(pipCanvas, yaw, { size: 160, showCaption: false, showFaceGuides: false });
    }
  }
  raf = requestAnimationFrame(tick);
}

function applyMode(next: DualMode): void {
  if (!host) return;
  mode = next;
  document.body.dataset['kenshiDual'] = next;
  const orrery = inOrrery();
  document.body.classList.toggle('kenshi-pip-flatland', !orrery && next === 'flatland');
  document.body.classList.toggle('kenshi-pip-globe', !orrery && next === 'globe');

  if (primaryChip) {
    if (orrery) {
      primaryChip.textContent =
        'ORRERY · tidal-lock Kenshi on RING III · GLOBE←corners→FLATLAND';
    } else {
      primaryChip.textContent =
        next === 'flatland'
          ? 'FLATLAND · Kenshi face (~20%) · looks to Callisto/Himalia'
          : `GLOBE · dark→♃·Io·Europa · face→Callisto/Himalia · ⌀ ${Math.round(GANYMEDE_PHYS.diameterMeanKm)} km`;
    }
    primaryChip.dataset['mode'] = orrery ? 'orrery' : next;
  }

  // In orrery, camera stays free (♃ origin). On dive, frame Flatland.
  if (!orrery) {
    host.fitBounds(KENSHI_FLATLAND as L.LatLngBoundsExpression, {
      padding: [36, 36],
      maxZoom: 8,
      animate: true,
    });
  }

  refreshPipPaint();
}

/** Mount PIP dual — orrery gets dual corners; dive gets primary/mini. */
export async function mountKenshiDual(map: L.Map): Promise<void> {
  host = map;
  document.body.classList.add('kenshi-dual', 'kenshi-pip');
  document.body.classList.remove('kenshi-pip-globe');
  document.body.classList.add('kenshi-pip-flatland');

  biomeUrl = await resolveBiome();
  if (!biomeUrl) return;
  await drinkBiome(biomeUrl);

  ensureChrome(map);
  ensureSeatOnGanymede(map);
  unsubSky?.();
  unsubSky = onJovianSky(() => syncFaceFromSky());
  syncFaceFromSky();
  // Orrery: field stays orrery; corners = globe + flatland. Never full-stage cover.
  applyMode('flatland');

  cancelAnimationFrame(raf);
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

/** Default seat focus = Flatland primary (resident). */
export function focusKenshiMega(map: L.Map): void {
  host = map;
  applyMode('flatland');
}

export function focusKenshiFlatland(map: L.Map): void {
  host = map;
  applyMode('flatland');
}

export function focusKenshiGlobe(map: L.Map): void {
  host = map;
  applyMode('globe');
}

export function kenshiDualMode(): DualMode {
  return mode;
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Earth member paint — full-screen back-sky · equator split · land · compass.
 */
import { isAnySourceEnabled, isSourceEnabled } from '../datasources.js';
import { GLOBE_PLATE_IDS, TRI_WEB_SOURCE_IDS } from '../layer-catalog.js';
import { formatSkyYear } from './celestial.js';
import { createCompassPainters } from './compass.js';
import { HOME } from './constants.js';
import {
  LAND_FALLBACK,
  isAntarcticaMeta,
  isIceContinentMeta,
  morphLandRing,
  ringMeanLat,
} from './land.js';
import {
  clampLat,
  fovHalfDeg,
  lonLatToVec,
  project,
  rad,
  slerpArc,
  toView,
} from './math.js';
import { drawFullSkyField } from './paint-celestial.js';
import type { GlobePaintBag } from './paint-types.js';

export function drawEarth(g: GlobePaintBag, lon0: number, lat0: number, zoom: number): void {
  const compass = createCompassPainters(g);
  const { drawAxisPoles, drawMovingCompass, drawEquatorSplit, hatchRing } = compass;
  const ctx = g.ctx;
  if (!ctx) return;
  const { canvas, skyYear, whenMa, landPlate, hydro, biomes, arcs, pins, plateSeams } = g;
  const showLand = isSourceEnabled(GLOBE_PLATE_IDS.land, true);
  const showHydro = isSourceEnabled(GLOBE_PLATE_IDS.hydro, true);
  const showBiomes = isSourceEnabled(GLOBE_PLATE_IDS.biomes, true);
  const showPlates = isSourceEnabled(GLOBE_PLATE_IDS.plates, true);
  const showTri = isAnySourceEnabled(TRI_WEB_SOURCE_IDS, true);
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) * 0.36;
  const rOuter = Math.min(W, H) * 0.48;

  ctx.clearRect(0, 0, W, H);

  // Full-screen celestial field · back-sky invert · Orion · Dippers · zodiac
  drawFullSkyField(g, lon0, lat0, cx, cy, rOuter, r, { backInvert: true });

  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  grad.addColorStop(0, '#3a6ea5');
  grad.addColorStop(0.55, '#1a3a5c');
  grad.addColorStop(1, '#0a1520');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(180,210,255,0.18)';
  ctx.lineWidth = 1.2;
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 6) {
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.sx, p.sy);
        started = true;
      } else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
  }
  for (let lon = -180; lon < 180; lon += 30) {
    ctx.beginPath();
    let started = false;
    for (let lat = -90; lat <= 90; lat += 4) {
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.sx, p.sy);
        started = true;
      } else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
  }

  drawEquatorSplit(lon0, lat0, cx, cy, r);

  // ONE outer shell — land morphs NOW → Pangaea; under/mirror ghosts crushed
  const pangeaMa = landPlate?.when_ma_pangea ?? 250;
  const whenA = Math.max(0, Math.min(1, whenMa / pangeaMa));
  /**
   * Stable land fill — clip edges at the globe limb so big sheets (Greenland)
   * don't vanish when half the ring goes behind the sphere.
   */
  const drawRing = (
    ring: readonly (readonly [number, number])[],
    fill: string,
    stroke: string,
    alpha: number,
  ): void => {
    if (alpha <= 0.02 || ring.length < 3) return;
    // Slightly behind-limb keep — big polar sheets (Greenland) stay filled while rotating
    const FRONT = -0.06;
    const closed =
      ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
    const raw = closed ? ring.slice(0, -1) : ring;
    const vs = raw.map(([lon, lat]) => toView(lonLatToVec(lon, lat), lon0, lat0));
    const n = vs.length;
    if (n < 3) return;

    type P = { sx: number; sy: number };
    const chains: P[][] = [];
    let chain: P[] = [];
    const projV = (v: (typeof vs)[0]): P => ({ sx: cx + v.y * r, sy: cy - v.z * r });
    const limbCut = (a: (typeof vs)[0], b: (typeof vs)[0]): P | null => {
      const denom = a.x - b.x;
      if (Math.abs(denom) < 1e-9) return null;
      const t = (a.x - FRONT) / denom;
      if (t < 0 || t > 1) return null;
      return {
        sx: cx + (a.y + (b.y - a.y) * t) * r,
        sy: cy - (a.z + (b.z - a.z) * t) * r,
      };
    };

    for (let i = 0; i < n; i++) {
      const a = vs[i]!;
      const b = vs[(i + 1) % n]!;
      const af = a.x > FRONT;
      const bf = b.x > FRONT;
      if (af) chain.push(projV(a));
      if (af !== bf) {
        const cut = limbCut(a, b);
        if (cut) chain.push(cut);
        if (af && !bf) {
          if (chain.length >= 2) chains.push(chain);
          chain = [];
        }
      }
    }
    if (chain.length >= 2) chains.push(chain);
    // Wrap merge when first vertex is on the back (chain split across index 0)
    if (chains.length >= 2 && vs[0]!.x <= FRONT) {
      const first = chains[0]!;
      const last = chains[chains.length - 1]!;
      chains[0] = last.concat(first);
      chains.pop();
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    for (const ch of chains) {
      if (ch.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(ch[0]!.sx, ch[0]!.sy);
      for (let i = 1; i < ch.length; i++) ctx.lineTo(ch[i]!.sx, ch[i]!.sy);
      // Limb chord close — keeps ice sheet filled while rotating (no vanish)
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  /** Antarctica ice: fan from Geographic South Pole through coastline (not a white speck). */
  const drawAntarcticaIce = (
    ring: readonly (readonly [number, number])[],
    fill: string,
    stroke: string,
    alpha: number,
  ): void => {
    if (alpha <= 0.02 || ring.length < 3) return;
    const pole = project(toView(lonLatToVec(0, -90), lon0, lat0), cx, cy, r);
    const coast: { sx: number; sy: number; ang: number }[] = [];
    for (const [lon, lat] of ring) {
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) continue;
      const ang = pole.front ? Math.atan2(p.sy - pole.sy, p.sx - pole.sx) : Math.atan2(p.sy - cy, p.sx - cx);
      coast.push({ sx: p.sx, sy: p.sy, ang });
    }
    if (coast.length < 3) {
      drawRing(ring, fill, stroke, alpha);
      return;
    }
    ctx.globalAlpha = alpha;
    if (pole.front) {
      coast.sort((a, b) => a.ang - b.ang);
      ctx.beginPath();
      ctx.moveTo(pole.sx, pole.sy);
      for (const p of coast) ctx.lineTo(p.sx, p.sy);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(coast[0]!.sx, coast[0]!.sy);
      for (let i = 1; i < coast.length; i++) ctx.lineTo(coast[i]!.sx, coast[i]!.sy);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // South Pole marker
      ctx.beginPath();
      ctx.arc(pole.sx, pole.sy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c85a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      drawRing(ring, fill, stroke, alpha);
    }
    ctx.globalAlpha = 1;
    hatchRing(ring, lon0, lat0, cx, cy, r, 'rgba(140,175,210,0.35)');
  };

  const nowAlpha = 1 - whenA * 0.85;
  if (showLand && landPlate?.now_rings?.length) {
    for (let i = 0; i < landPlate.now_rings.length; i++) {
      const raw = landPlate.now_rings[i]!;
      const meta = landPlate.now_meta[i];
      const ring = morphLandRing(raw, meta, whenMa, pangeaMa, landPlate.blocks ?? {});
      if (isAntarcticaMeta(meta) || ringMeanLat(ring) < -55) {
        drawAntarcticaIce(ring, 'rgba(220,235,245,0.82)', 'rgba(200,220,240,0.7)', nowAlpha);
      } else if (isIceContinentMeta(meta)) {
        // Greenland ice sheet
        drawRing(ring, 'rgba(230,240,250,0.88)', 'rgba(180,210,235,0.75)', nowAlpha);
        hatchRing(ring, lon0, lat0, cx, cy, r, 'rgba(160,195,225,0.4)');
      } else {
        const c = (meta?.continent ?? '').toLowerCase();
        const fill =
          c === 'australia'
            ? 'rgba(180,150,70,0.72)'
            : c === 'philippines' || c === 'hawaii'
              ? 'rgba(50,150,90,0.75)'
              : c === 'iceland'
                ? 'rgba(120,170,140,0.75)'
                : 'rgba(72,130,72,0.72)';
        drawRing(ring, fill, 'rgba(170,210,150,0.45)', nowAlpha);
      }
    }
    if (whenA > 0.08 && landPlate.pangea_rings?.length) {
      for (const ring of landPlate.pangea_rings) {
        drawRing(ring, 'rgba(180,140,70,0.62)', 'rgba(242,200,90,0.55)', whenA);
      }
    }
  } else if (showLand) {
    for (const ring of LAND_FALLBACK) {
      const mean = ringMeanLat(ring);
      if (mean < -55) {
        drawAntarcticaIce(ring, 'rgba(220,235,245,0.82)', 'rgba(200,220,240,0.7)', 1);
      } else {
        drawRing(ring, 'rgba(90,140,90,0.62)', 'rgba(160,200,140,0.4)', 1);
      }
    }
  }

  /** Biomes — deserts (sand) · tundras (cryic) under hydrosphere */
  if (showBiomes && biomes) {
    const bA = nowAlpha;
    for (const d of biomes.deserts) {
      drawRing(d.ring, 'rgba(210,170,95,0.62)', 'rgba(190,140,70,0.55)', bA * 0.9);
      hatchRing(d.ring, lon0, lat0, cx, cy, r, 'rgba(180,130,60,0.28)');
    }
    for (const t of biomes.tundras) {
      drawRing(t.ring, 'rgba(160,175,155,0.58)', 'rgba(130,150,140,0.5)', bA * 0.88);
      hatchRing(t.ring, lon0, lat0, cx, cy, r, 'rgba(120,145,135,0.3)');
    }
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = [
      ...biomes.deserts
        .filter((d) => (d.name ?? '').length > 3)
        .sort((a, b) => (b.ring?.length ?? 0) - (a.ring?.length ?? 0))
        .slice(0, 12),
      ...biomes.tundras
        .filter((t) => (t.name ?? '').length > 3)
        .slice(0, 8),
    ];
    for (const b of labels) {
      const lon = b.cx ?? b.ring[0]?.[0];
      const lat = b.cy ?? b.ring[0]?.[1];
      if (typeof lon !== 'number' || typeof lat !== 'number') continue;
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) continue;
      const isDesert = biomes.deserts.includes(b) || (b.kind ?? '') === 'desert';
      ctx.globalAlpha = 0.5 * bA;
      ctx.fillStyle = isDesert ? 'rgba(255,220,160,0.95)' : 'rgba(200,220,210,0.95)';
      ctx.fillText((b.name ?? '').toUpperCase(), p.sx, p.sy);
      ctx.globalAlpha = 1;
    }
  }

  /** Hydrosphere — lakes on land · ice sheets · ice shelves · coral reefs · sea names */
  const drawLine = (
    line: readonly (readonly [number, number])[],
    stroke: string,
    alpha: number,
    width: number,
  ): void => {
    if (alpha <= 0.02 || line.length < 2) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    let started = false;
    ctx.beginPath();
    for (const [lon, lat] of line) {
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.sx, p.sy);
        started = true;
      } else ctx.lineTo(p.sx, p.sy);
    }
    if (started) ctx.stroke();
    ctx.globalAlpha = 1;
  };

  if (showHydro && hydro) {
    const hyA = nowAlpha;
    for (const lake of hydro.lakes) {
      drawRing(lake.ring, 'rgba(40,110,180,0.72)', 'rgba(120,190,230,0.55)', hyA * 0.95);
    }
    // Skip ice owned by land plate (Greenland under GEO N · Antarctica under GEO S)
    // — double paint was making Greenland pop in/out at the limb.
    const landOwnsIce = (cxLon?: number, cyLat?: number): boolean => {
      if (typeof cxLon !== 'number' || typeof cyLat !== 'number') return false;
      if (cyLat < -55) return true; // Antarctica
      if (cyLat >= 58 && cxLon >= -75 && cxLon <= -10) return true; // Greenland
      return false;
    };
    for (const ice of hydro.ice_sheets) {
      if (landOwnsIce(ice.cx, ice.cy)) continue;
      drawRing(ice.ring, 'rgba(235,245,255,0.78)', 'rgba(190,215,240,0.65)', hyA);
      hatchRing(ice.ring, lon0, lat0, cx, cy, r, 'rgba(170,200,230,0.35)');
    }
    for (const shelf of hydro.ice_shelves) {
      drawRing(shelf.ring, 'rgba(200,225,245,0.7)', 'rgba(150,190,220,0.7)', hyA * 0.92);
      hatchRing(shelf.ring, lon0, lat0, cx, cy, r, 'rgba(140,185,220,0.32)');
    }
    for (const reef of hydro.reefs) {
      drawLine(reef.line, 'rgba(60,220,190,0.5)', hyA * 0.75, 3.4);
      drawLine(reef.line, 'rgba(255,130,150,0.88)', hyA * 0.92, 1.5);
    }
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const sea of hydro.seas) {
      if ((sea.scalerank ?? 99) > 2) continue;
      const p = project(toView(lonLatToVec(sea.lon, sea.lat), lon0, lat0), cx, cy, r);
      if (!p.front) continue;
      ctx.globalAlpha = 0.55 * hyA;
      ctx.fillStyle = 'rgba(180,220,255,0.9)';
      ctx.fillText(sea.name.toUpperCase(), p.sx, p.sy);
      ctx.globalAlpha = 1;
    }
  }

  if (showPlates && plateSeams.length) {
    const seamA = 0.35 + whenA * 0.5;
    for (const seam of plateSeams) {
      ctx.beginPath();
      let started = false;
      for (const [lon, lat] of seam.pts) {
        const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
        if (!p.front) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p.sx, p.sy);
          started = true;
        } else ctx.lineTo(p.sx, p.sy);
      }
      if (!started) continue;
      ctx.strokeStyle = seam.color;
      ctx.globalAlpha = seamA;
      ctx.lineWidth = seam.weight;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  if (showTri) for (const arc of arcs) {
    const pts = slerpArc(arc.a, arc.b, 14);
    ctx.beginPath();
    let started = false;
    for (const [lon, lat] of pts) {
      const p = project(toView(lonLatToVec(lon, lat), lon0, lat0), cx, cy, r);
      if (!p.front) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.sx, p.sy);
        started = true;
      } else ctx.lineTo(p.sx, p.sy);
    }
    if (started) {
      ctx.strokeStyle = arc.color;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = arc.weight;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(220,230,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const half = fovHalfDeg(zoom);
  const fovRing: { sx: number; sy: number }[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const dlat = half * Math.sin(a) * 0.55;
    const dlon = (half * Math.cos(a)) / Math.max(0.2, Math.cos(rad(lat0)));
    const p = project(toView(lonLatToVec(lon0 + dlon, clampLat(lat0 + dlat)), lon0, lat0), cx, cy, r);
    if (p.front) fovRing.push({ sx: p.sx, sy: p.sy });
  }
  if (fovRing.length > 2) {
    ctx.beginPath();
    ctx.moveTo(fovRing[0]!.sx, fovRing[0]!.sy);
    for (let i = 1; i < fovRing.length; i++) ctx.lineTo(fovRing[i]!.sx, fovRing[i]!.sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(232, 180, 80, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 200, 90, 0.95)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.strokeStyle = '#f2c85a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx + 8, cy);
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx, cy + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c85a';
  ctx.fill();

  const home = project(toView(lonLatToVec(HOME.lon, HOME.lat), lon0, lat0), cx, cy, r);
  if (home.front) {
    ctx.beginPath();
    ctx.arc(home.sx, home.sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();
    ctx.strokeStyle = '#2ecc71';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawAxisPoles(lon0, lat0, cx, cy, r);
  drawMovingCompass(lon0, lat0, cx, cy, r);

  if (showTri) for (const pin of pins) {
    const q = project(toView(lonLatToVec(pin.lon, pin.lat), lon0, lat0), cx, cy, r);
    if (!q.front) continue;
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, pin.r * 2, 0, Math.PI * 2);
    ctx.fillStyle = pin.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(230,225,215,0.85)';
  ctx.font = '14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `z${zoom.toFixed(0)} · Δ${half.toFixed(1)}° · TIME ${formatSkyYear(skyYear)}` +
      ` · WHEN ${whenMa.toFixed(0)} Ma` +
      ` · BACK-SKY` +
      (plateSeams.length ? ` · plates ${plateSeams.length}` : '') +
      (landPlate ? ` · land ${landPlate.now_rings.length}` : '') +
      (hydro
        ? ` · H₂O ${hydro.lakes.length} · ice ${hydro.ice_sheets.length}+${hydro.ice_shelves.length} · reef ${hydro.reefs.length}`
        : '') +
      (biomes ? ` · desert ${biomes.deserts.length} · tundra ${biomes.tundras.length}` : ''),
    cx,
    Math.min(H - 16, cy + rOuter + 28),
  );
}

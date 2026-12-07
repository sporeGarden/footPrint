// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Desk-corner Earth globe — trackball orchestration (≤1000 lines).
 * Paint/math/land/celestial/compass → ./globe/* · NUCLEUS dogfood via petalTongue.
 */
import type * as L from 'leaflet';
import { moonAltAz, moonPhase, sunAltAz } from './astro.js';
import { formatSkyYear, makeStarfield } from './globe/celestial.js';
import { HOME, MERCATOR_FLOOR, baseCornerSize, type Member, type Mode } from './globe/constants.js';
import { mountFlatTimeCircle, type FlatTimeCircleApi } from './globe/flat-time-circle.js';
import { nudgeFlatTime } from './globe/flat-time.js';
import { bandHint, leftDockTitle, zoomBand } from './globe/zoom-bands.js';
import { triadLawLine, triadRoles, triadZoomHint } from './member-triad.js';
import { lunaMirrorState } from './globe/luna-mirror.js';
import { almanacHudLine } from './globe/celestial-calendars.js';
import { isOk } from '@protokarya/rustscript';
import { highlightViewPackButtons, loadSavedViewPack } from './view-packs.js';
import { fetchJsonFirst } from './sources/json-fetch.js';
import {
  loadGlobeBiomes,
  loadGlobeHydrosphere,
  loadGlobeLand,
  loadGlobePlateSeams,
  loadTriWeb,
  mirrorRingAcrossEquator,
  ringMeanLat,
  type Arc,
  type GlobeBiomes,
  type GlobeHydrosphere,
  type GlobeLandPlate,
  type GlobePin,
  type PlateSeam,
} from './globe/land.js';
import {
  clampLat,
  deg,
  fovHalfDeg,
  lonLatToVec,
  project,
  rad,
  skyProject,
  slerpArc,
  toView,
  wrapLon,
} from './globe/math.js';
import { createGlobePainters, type GlobePaintBag } from './globe/paint.js';
import {
  getFocusedBody,
  loadFocusedBody,
  nearestWalkBody,
  onFocusedBodyChange,
  planetBody,
  setFocusedBody,
} from './globe/planet-bodies.js';
import { lastOrreryBodies, lastOrreryPins } from './globe/paint-solar.js';
import { computeStageFrame } from './aspect-stage.js';
import { LAYERS_CHANGED_EVENT } from './datasources.js';
import { onAndersonPermChange } from './anderson-perm.js';
import { syncHudDocks } from './hud-dock.js';
import { divePlanetSurface, hookPlanetSurfaceMap } from './sources/planet-surfaces.js';
import { diveMoon, hookSolarMoonsMap } from './sources/solar-moons-gis.js';
import { isSolarMoonId } from './globe/solar-moons.js';
import { registerMemberApplier } from './view-packs.js';
import './globe-trackball.css';
import './member-boundary.css';

export function initGlobeTrackball(map: L.Map): void {
  const host = document.getElementById('globe-trackball');
  if (!(host instanceof HTMLElement)) return;

  let member: Member = 'mercator';
  let displaySize = baseCornerSize();
  let solarOutTicks = 0; // wheel-out accumulator while on globe → solar
  let galaxyOutTicks = 0; // wheel-out accumulator while on solar → galaxy
  let dragMoved = false;
  let drawSolarFn: () => void = () => undefined;
  let drawGalaxyFn: () => void = () => undefined;
  loadFocusedBody();
  hookPlanetSurfaceMap(map);
  hookSolarMoonsMap(map);
  onFocusedBodyChange(() => {
    if (member === 'solar') drawSolarFn();
    updateRealityLock();
  });

  const canvas = document.createElement('canvas');
  function resizeCanvas(px: number): void {
    displaySize = px;
    canvas.width = px * 2;
    canvas.height = px * 2;
    canvas.style.width = `${px}px`;
    canvas.style.height = `${px}px`;
  }
  /** Globe/solar/galaxy: ratio stage — desktop 16:9 · mobile 9:16 (90° cant). */
  function resizeStage(): void {
    if (member === 'globe' || member === 'solar' || member === 'galaxy') {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const frame = computeStageFrame();
      const w = Math.max(280, frame.width);
      const h = Math.max(280, frame.height);
      displaySize = Math.round(Math.min(w, h) * 0.62);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      return;
    }
    resizeCanvas(baseCornerSize());
  }
  resizeCanvas(displaySize);
  canvas.setAttribute(
    'aria-label',
    'TRIAD trackball — MAP·GLOBE·ORRERY (1 center + 2 guides); zoom swaps; Alt-drag / SKY for stars',
  );
  canvas.tabIndex = 0;
  host.appendChild(canvas);

  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'globe-trackball-badge';
  badge.textContent = 'GLOBE · web';
  badge.title =
    'Click: EARTH ↔ SKY · flat circle of time = TIME+WHEN · Ctrl/Shift+wheel nudges circle';
  host.appendChild(badge);

  const hint = document.createElement('div');
  hint.className = 'globe-trackball-hint';
  hint.textContent = 'flat circle · TIME + WHEN · NOW at N';
  host.appendChild(hint);

  let reality = document.getElementById('fp-reality-lock');
  if (!reality) {
    reality = document.createElement('div');
    reality.id = 'fp-reality-lock';
    document.body.appendChild(reality);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let syncingFromGlobe = false;
  let mode: Mode = 'earth';
  let lookAlt = 0; // 0 = horizon/earth, 90 = zenith
  let lookAz = 0;
  let arcs: Arc[] = [];
  let pins: GlobePin[] = [];
  const dust = makeStarfield(2600);
  let landPlate: GlobeLandPlate | null = null;
  let hydro: GlobeHydrosphere | null = null;
  let biomes: GlobeBiomes | null = null;
  let plateSeams: PlateSeam[] = [];
  /** WHEN in Ma — 0 = now (t null for maps), 250 = Pangaea · amalgamated into flat circle */
  let whenMa = 0;
  /** Sky / zodiac epoch — amalgamated into flat circle with WHEN */
  let skyYear = new Date().getFullYear();
  let flatTime: FlatTimeCircleApi | null = null;

  const paintBag: GlobePaintBag = {
    ctx,
    canvas,
    dust,
    skyYear,
    lookAlt,
    lookAz,
    whenMa,
    landPlate,
    hydro,
    biomes,
    arcs,
    pins,
    plateSeams,
  };
  const syncPaintBag = (): void => {
    paintBag.ctx = ctx;
    paintBag.skyYear = skyYear;
    paintBag.lookAlt = lookAlt;
    paintBag.lookAz = lookAz;
    paintBag.whenMa = whenMa;
    paintBag.landPlate = landPlate;
    paintBag.hydro = hydro;
    paintBag.biomes = biomes;
    paintBag.arcs = arcs;
    paintBag.pins = pins;
    paintBag.plateSeams = plateSeams;
  };
  const { drawSolar, drawGalaxy, drawEarth, drawSky } = createGlobePainters(paintBag);
  drawSolarFn = drawSolar;
  drawGalaxyFn = drawGalaxy;

  function syncFlatTimeUi(): void {
    flatTime?.setState({ skyYear, whenMa });
  }

  function applyFlatTime(next: { skyYear: number; whenMa: number }, announce = true): void {
    const pangeaMa = landPlate?.when_ma_pangea ?? 250;
    skyYear = next.skyYear;
    whenMa = Math.max(0, Math.min(pangeaMa, next.whenMa));
    syncFlatTimeUi();
    // Flat circle = 2D TIME+WHEN dial. Deep WHEN morphs the 3D Earth globe —
    // that handoff IS the 2D↔3D bisect. From orrery/galaxy, step onto the globe.
    if ((member === 'solar' || member === 'galaxy') && whenMa > 0.5) {
      applyMember('globe');
      if (announce) {
        badge.textContent =
          whenMa >= pangeaMa - 1
            ? 'BISECT · PANGAEA · 2D→3D'
            : `BISECT · ${whenMa.toFixed(0)} Ma · 2D→3D`;
        hint.textContent = 'flat circle drove WHEN · now on the sphere · drag = roll Earth';
      }
      return;
    }
    if (announce) {
      if (whenMa >= pangeaMa - 1) {
        badge.textContent = 'GLOBE · PANGAEA · flat time';
        hint.textContent = '2D circle → 3D plates assembled · circle → NOW';
      } else if (whenMa > 0.5) {
        badge.textContent = `GLOBE · ${whenMa.toFixed(0)} Ma · flat time`;
        hint.textContent = '2D↔3D bisect · deep WHEN morphs the sphere · gold = sky';
      } else if (Math.abs(skyYear - new Date().getFullYear()) < 1) {
        badge.textContent =
          member === 'solar'
            ? 'ORRERY · NOW · flat time'
            : member === 'galaxy'
              ? 'GALAXY · NOW · flat time'
              : 'GLOBE · NOW · flat time';
        hint.textContent =
          member === 'solar' || member === 'galaxy'
            ? 'drag stage to spin · deep WHEN on circle → bisect to globe'
            : 'flat circle · TIME + WHEN · NOW at N · bisect of 2D dial + 3D Earth';
      } else {
        badge.textContent = `GLOBE · ${formatSkyYear(skyYear)} · flat time`;
        hint.textContent = 'sky / zodiac on the circle · cyan = Ma · bisect into deep Earth';
      }
    }
    draw();
  }

  flatTime = mountFlatTimeCircle(host, {
    initial: { skyYear, whenMa },
    pangeaMa: 250,
    onChange: (s) => applyFlatTime(s),
  });

  registerMemberApplier((m) => {
    applyMember(m);
  });
  window.addEventListener(LAYERS_CHANGED_EVENT, () => {
    draw();
  });

  const reloadTriWeb = (): void => {
    void loadTriWeb().then((web) => {
      arcs = web.arcs;
      pins = web.pins;
      draw();
    });
  };
  reloadTriWeb();
  // Anderson-QS perm change → re-permeate wiki pins/traces on the globe
  onAndersonPermChange(() => reloadTriWeb());
  void loadGlobeLand().then((plate) => {
    landPlate = plate;
    flatTime?.setPangeaMa(plate.when_ma_pangea ?? 250);
    syncFlatTimeUi();
    draw();
  });
  void loadGlobeHydrosphere().then((plate) => {
    hydro = plate;
    draw();
  });
  void loadGlobeBiomes().then((plate) => {
    biomes = plate;
    draw();
  });
  void loadGlobePlateSeams().then((seams) => {
    plateSeams = seams;
    draw();
  });

  let weatherLine = '';
  async function refreshWeather(): Promise<void> {
    const urls = [
      '/data/reality/lansing-br-weather.json',
      '/footprint/data/reality/lansing-br-weather.json',
      '/data/lansing-br-weather.json',
      '/footprint/data/lansing-br-weather.json',
    ];
    const res = await fetchJsonFirst<{
      hud?: { line?: string };
      open_meteo?: {
        weather?: string;
        temp_c?: number;
        cloud_pct?: number;
        wind_kmh?: number;
        precip_mm?: number;
      };
    }>(urls);
    if (!isOk(res)) return;
    const j = res.value;
    if (j.hud?.line) {
      weatherLine = j.hud.line;
      updateRealityLock();
      return;
    }
    const m = j.open_meteo;
    if (m) {
      weatherLine =
        `wx ${m.weather ?? '?'} · ${m.temp_c ?? '?'}°C · cloud ${m.cloud_pct ?? '?'}%` +
        ` · wind ${m.wind_kmh ?? '?'} km/h · rain ${m.precip_mm ?? 0} mm`;
      updateRealityLock();
    }
  }

  function updateRealityLock(): void {
    if (!(reality instanceof HTMLElement)) return;
    const now = new Date();
    const sun = sunAltAz(HOME.lat, HOME.lon, now);
    const moon = moonAltAz(HOME.lat, HOME.lon, now);
    const phase = moonPhase(now);
    const band = zoomBand(map.getZoom(), member);
    reality.innerHTML =
      `<span class="member">${member}</span> · <span class="band">${leftDockTitle(band)}</span><br>` +
      `<span class="sun">☉ sun</span> alt ${sun.altDeg.toFixed(1)}° az ${sun.azDeg.toFixed(0)}° · ` +
      `<span class="moon">☾ moon</span> alt ${moon.altDeg.toFixed(1)}° az ${moon.azDeg.toFixed(0)}°<br>` +
      `<span class="phase">${phase.emoji} ${phase.name}</span> · illum ${(phase.fraction * 100).toFixed(0)}% · age ${phase.ageDays.toFixed(1)}d` +
      (weatherLine ? `<br><span class="wx">${weatherLine}</span>` : '') +
      `<br><span class="sky">${triadLawLine(triadRoles(member))}</span>` +
      `<br><span class="au">${triadZoomHint(triadRoles(member))}</span>` +
      `<br><span class="moon">☾ ${lunaMirrorState().law}</span>` +
      `<br><span class="au">${almanacHudLine()}</span>` +
      `<br><span class="sun">ONE NORTH · ★ Polaris far</span>` +
      `<br><span class="phase">FLAT TIME · ${
        whenMa > 0.5 ? `${whenMa.toFixed(0)} Ma` : formatSkyYear(skyYear)
      }</span>` +
      (band === 'local' ? `<br><span class="phase">LOCAL · home desk</span>` : '') +
      (getFocusedBody()
        ? `<br><span class="sun">focus ${planetBody(getFocusedBody()!)?.glyph ?? ''} ${getFocusedBody()} · scroll-in WALK</span>`
        : '');
  }

  function applyMember(next: Member): void {
    if (member === next) {
      updateRealityLock();
      return;
    }
    member = next;
    document.body.classList.remove(
      'fp-member-mercator',
      'fp-member-globe',
      'fp-member-solar',
      'fp-member-galaxy',
    );
    document.body.classList.add(`fp-member-${member}`);
    solarOutTicks = 0;
    galaxyOutTicks = 0;
    resizeStage();
    if (member === 'mercator') {
      mode = 'earth';
      lookAlt = 0;
      host.classList.remove('globe-sky');
      if (map.getZoom() < MERCATOR_FLOOR) {
        syncingFromGlobe = true;
        map.setZoom(MERCATOR_FLOOR, { animate: false });
        syncingFromGlobe = false;
      }
      const band = zoomBand(map.getZoom(), member);
      badge.textContent = 'GUIDE · GLOBE';
      hint.textContent = `${bandHint(band)} · triad MAP center`;
      if (band === 'hyperlocal') highlightViewPackButtons('hyperlocal');
      else if (band === 'local') highlightViewPackButtons('local');
      // Map was 2×2 off-stage on globe/orrery — must resize or Local feels dead
      window.setTimeout(() => map.invalidateSize({ animate: false }), 40);
      window.setTimeout(() => map.invalidateSize({ animate: false }), 200);
    } else if (member === 'globe') {
      mode = 'earth';
      lookAlt = 0;
      host.classList.remove('globe-sky');
      badge.textContent =
        whenMa < 1
          ? `GLOBE · NOW · flat time`
          : `GLOBE · ${whenMa.toFixed(0)} Ma · flat time`;
      hint.textContent = 'flat circle · TIME+WHEN · scroll-out → orrery';
      window.setTimeout(() => map.invalidateSize({ animate: false }), 80);
    } else if (member === 'galaxy') {
      mode = 'earth';
      lookAlt = 0;
      host.classList.remove('globe-sky');
      badge.textContent = 'GALAXY · Oort → Milky Way';
      hint.textContent = 'drag to spin · Oort → MW · deep WHEN on circle → globe bisect';
      void drawGalaxyFn();
      window.setTimeout(() => map.invalidateSize({ animate: false }), 80);
    } else {
      mode = 'earth';
      const f = getFocusedBody();
      const meta = f ? planetBody(f) : undefined;
      badge.textContent = meta
        ? `ORRERY · ${meta.glyph} ${meta.name} · tap WALK`
        : 'ORRERY · sphere · ☉ · Skellig';
      hint.textContent = meta
        ? `drag to spin · scroll-in → walk ${meta.glyph} ${meta.crs} · out → Oort · MW`
        : 'drag to spin orrery · tap ☾♂☿♆☉ · deep WHEN on circle → globe bisect';
      window.setTimeout(() => map.invalidateSize({ animate: false }), 80);
    }
    syncHudDocks(member);
    if (member === 'globe') highlightViewPackButtons(loadSavedViewPack() === 'world' ? 'world' : 'globe');
    else if (member === 'solar' || member === 'galaxy') highlightViewPackButtons(null);
    updateRealityLock();
    draw();
  }

  function setMode(next: Mode): void {
    if (member === 'solar' || member === 'galaxy') return; // orrery/galaxy own the stage
    mode = next;
    host.classList.toggle('globe-sky', mode === 'sky');
    badge.textContent =
      mode === 'sky'
        ? `SKY · ${formatSkyYear(skyYear)} · N→Polaris`
        : member === 'globe'
          ? whenMa < 1
            ? `GLOBE · NOW · flat time`
            : `GLOBE · ${whenMa.toFixed(0)} Ma · flat time`
          : `GLOBE · corner${arcs.length || pins.length ? ` · ${arcs.length}a/${pins.length}p` : ''}`;
    hint.textContent =
      mode === 'sky'
        ? 'flat circle = sky epoch · drag = spin · N = Polaris'
        : member === 'globe'
          ? 'flat circle · TIME + WHEN · NOW at N'
          : 'scroll-out → globe becomes FootPrint';
    if (mode === 'sky') {
      lookAlt = Math.max(lookAlt, 55);
    } else {
      lookAlt = 0;
    }
    updateRealityLock();
    draw();
  }

  function draw(): void {
    syncPaintBag();
    if (member === 'galaxy') {
      drawGalaxyFn();
      updateRealityLock();
      return;
    }
    if (member === 'solar') {
      drawSolar();
      updateRealityLock();
      return;
    }
    const c = map.getCenter();
    if (mode === 'sky') drawSky(c.lat, c.lng);
    else drawEarth(c.lng, c.lat, map.getZoom());
    updateRealityLock();
  }

  function onMapChange(): void {
    if (syncingFromGlobe) return;
    // Mercator floor → LEFT sphere owns stage (globe member)
    if (member === 'mercator' && map.getZoom() < MERCATOR_FLOOR) {
      applyMember('globe');
      return;
    }
    if (member === 'mercator') {
      const band = zoomBand(map.getZoom(), member);
      badge.textContent = leftDockTitle(band);
      hint.textContent = bandHint(band);
      if (band === 'local') highlightViewPackButtons('local');
      else if (band === 'world') highlightViewPackButtons('world');
    }
    draw();
  }

  map.on('move', onMapChange);
  map.on('zoom', onMapChange);
  map.on('zoomend', onMapChange);
  map.on('moveend', onMapChange);

  // Map wheel at floor also crosses out even if zoom clamps
  map.getContainer().addEventListener(
    'wheel',
    (e) => {
      if (member !== 'mercator') return;
      if (e.deltaY > 0 && map.getZoom() <= MERCATOR_FLOOR) {
        e.preventDefault();
        applyMember('globe');
      }
    },
    { passive: false, capture: true },
  );

  badge.addEventListener('click', (e) => {
    e.preventDefault();
    if (member === 'solar') {
      applyMember('globe');
      return;
    }
    if (member === 'globe') {
      // click cycles sky ↔ earth while globe owns stage
      setMode(mode === 'sky' ? 'earth' : 'sky');
      return;
    }
    setMode(mode === 'sky' ? 'earth' : 'sky');
  });

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    host.classList.add('globe-dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    lastX = e.clientX;
    lastY = e.clientY;

    // Orrery + galaxy own the stage — spin lookAz (must sync paint bag or spin is dead)
    if (member === 'solar' || member === 'galaxy') {
      lookAz = wrapLon(lookAz + dx * (member === 'solar' ? 0.65 : 0.45));
      // mild altitude feel on galaxy (zoom of MW limb); solar stays ecliptic-flat
      if (member === 'galaxy') {
        lookAlt = Math.max(0, Math.min(75, lookAlt - dy * 0.25));
      }
      draw();
      return;
    }

    const altLook = e.altKey || mode === 'sky';

    if (altLook) {
      lookAz = wrapLon(lookAz + dx * 0.4);
      lookAlt = Math.max(0, Math.min(90, lookAlt - dy * 0.35));
      if (lookAlt > 35 && mode !== 'sky') setMode('sky');
      if (lookAlt < 12 && mode === 'sky' && !e.altKey) setMode('earth');
      draw();
      return;
    }

    const sens = member === 'globe' ? 0.55 : 0.35;
    const c = map.getCenter();
    const lon = wrapLon(c.lng - dx * sens);
    const lat = clampLat(c.lat + dy * sens);
    syncingFromGlobe = true;
    map.setView([lat, lon], map.getZoom(), { animate: false });
    syncingFromGlobe = false;
    draw();
  });

  const endDrag = (e: PointerEvent): void => {
    if (!dragging) return;
    dragging = false;
    host.classList.remove('globe-dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
    // solar tap → focus walkable body (☾ ♂ ☿ ♆ ☉)
    if (member === 'solar' && !dragMoved) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = nearestWalkBody(lastOrreryBodies(), lastOrreryPins(), x, y, 18);
      if (hit) {
        setFocusedBody(hit);
        const meta = planetBody(hit)!;
        badge.textContent = `ORRERY · ${meta.glyph} ${meta.name} · scroll-in WALK`;
        hint.textContent = `${meta.note} · ${meta.crs}`;
        drawSolar();
        updateRealityLock();
      }
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();

      // ── galaxy member ──
      if (member === 'galaxy') {
        if (e.deltaY < 0) {
          applyMember('solar'); // in → orrery
          return;
        }
        badge.textContent = 'GALAXY · Andromeda + furthest';
        hint.textContent = 'edge of OSINT · CMB horizon · scroll-in → orrery';
        drawGalaxyFn();
        return;
      }

      // ── solar member ──
      if (member === 'solar') {
        if (e.deltaY < 0) {
          const focus = getFocusedBody();
          if (focus) {
            if (isSolarMoonId(focus)) diveMoon(focus);
            else divePlanetSurface(focus);
            return;
          }
          applyMember('globe'); // no focus → Earth globe
          return;
        }
        // scroll out: clear focus first, then → GALAXY
        if (getFocusedBody()) {
          setFocusedBody(null);
          badge.textContent = 'ORRERY · sphere · ☉ · Skellig';
          hint.textContent = 'one more scroll-out → GALAXY';
          drawSolar();
          return;
        }
        galaxyOutTicks += 1;
        if (galaxyOutTicks >= 2) {
          applyMember('galaxy');
          return;
        }
        hint.textContent = 'one more scroll-out → GALAXY · Andromeda';
        drawSolar();
        return;
      }

      // ── globe member: Ctrl/Shift+wheel nudges flat circle of time · out → solar ──
      if (member === 'globe') {
        if (e.ctrlKey || e.metaKey || e.shiftKey) {
          const pangeaMa = landPlate?.when_ma_pangea ?? 250;
          const steps = e.deltaY > 0 ? 2 : -2;
          applyFlatTime(nudgeFlatTime({ skyYear, whenMa }, steps, pangeaMa));
          return;
        }
        if (mode === 'sky' || e.altKey) {
          lookAlt = Math.max(0, Math.min(90, lookAlt + (e.deltaY > 0 ? -6 : 6)));
          if (lookAlt > 40) setMode('sky');
          else if (lookAlt < 10) setMode('earth');
          else draw();
          return;
        }
        if (e.deltaY > 0) {
          solarOutTicks += 1;
          if (solarOutTicks >= 2) applyMember('solar');
          else {
            hint.textContent = 'one more scroll-out → solar';
          }
          return;
        }
        // stay on unified central globe — Local pack (1) is the mercator desk escape
        solarOutTicks = 0;
        hint.textContent = 'central GLOBE · key 1 = Local desk map · out → orrery';
        badge.textContent =
          whenMa < 1 ? 'GLOBE · NOW · flat time' : `GLOBE · ${whenMa.toFixed(0)} Ma · flat time`;
        highlightViewPackButtons('globe');
        draw();
        return;
      }

      // ── mercator member (LEFT corner globe trackball) ──
      if (e.ctrlKey || e.metaKey || e.shiftKey) {
        const pangeaMa = landPlate?.when_ma_pangea ?? 250;
        applyFlatTime(nudgeFlatTime({ skyYear, whenMa }, e.deltaY > 0 ? 2 : -2, pangeaMa));
        return;
      }
      if (mode === 'sky' || e.altKey) {
        lookAlt = Math.max(0, Math.min(90, lookAlt + (e.deltaY > 0 ? -6 : 6)));
        if (lookAlt > 40) setMode('sky');
        else if (lookAlt < 10) setMode('earth');
        else draw();
        return;
      }
      // zoom continuum: city←state←world → globe (LEFT sphere owns stage)
      if (e.deltaY > 0 && map.getZoom() <= MERCATOR_FLOOR) {
        applyMember('globe');
        return;
      }
      const z = map.getZoom() + (e.deltaY > 0 ? -1 : 1);
      map.setZoom(Math.max(MERCATOR_FLOOR, Math.min(20, z)), { animate: false });
      const band = zoomBand(map.getZoom(), member);
      badge.textContent = leftDockTitle(band);
      hint.textContent = bandHint(band);
      // Local band ↔ Local pack chrome
      if (band === 'local') highlightViewPackButtons('local');
      else if (band === 'world') highlightViewPackButtons('world');
      draw();
    },
    { passive: false },
  );

  canvas.addEventListener('dblclick', (e) => {
    e.preventDefault();
    if (member === 'solar') {
      applyMember('globe');
      return;
    }
    if (mode === 'sky') {
      setMode('earth');
      return;
    }
    // home on unified globe — Local pack still available for desk CAD
    applyMember('globe');
    syncingFromGlobe = true;
    map.setView([HOME.lat, HOME.lon], Math.max(map.getZoom(), MERCATOR_FLOOR), { animate: false });
    syncingFromGlobe = false;
    highlightViewPackButtons('globe');
    hint.textContent = 'home · central GLOBE · key 1 = Local desk';
  });

  window.addEventListener('resize', () => {
    if (member === 'mercator') return;
    resizeStage();
    draw();
  });
  window.addEventListener('footprint:aspect-changed', () => {
    if (member === 'mercator') return;
    resizeStage();
    draw();
  });

  // ONE NORTH — reset globe/orrery spin with map (Polaris far along same N)
  window.addEventListener('footprint:orient-changed', ((e: CustomEvent<{ sharedNorth?: boolean }>) => {
    if (e.detail?.sharedNorth !== false) {
      lookAz = 0; // geographic N / Polaris ray = screen UP
      lookAlt = mode === 'sky' ? lookAlt : 0;
      draw();
    }
  }) as EventListener);

  // tick reality lock (~30s) so sun/moon/phase/weather stay live
  void refreshWeather();
  window.setInterval(() => {
    updateRealityLock();
    if (member === 'solar' || member === 'galaxy') draw();
  }, 30_000);
  window.setInterval(() => {
    void refreshWeather();
  }, 15 * 60_000);

  // Default UNIFIED central globe — mercator only via Local pack / ?map=1
  const qs = new URLSearchParams(location.search);
  const wantMap =
    qs.get('map') === '1' ||
    qs.get('view') === 'local' ||
    qs.get('view') === 'mercator';
  document.body.classList.add(wantMap ? 'fp-member-mercator' : 'fp-member-globe');
  applyMember(wantMap ? 'mercator' : 'globe');
  setMode('earth');
}

/** Pure helpers exported for tests */
export const _globeMath = {
  lonLatToVec,
  toView,
  project,
  fovHalfDeg,
  clampLat,
  wrapLon,
  deg,
  rad,
  slerpArc,
  skyProject,
  mirrorRingAcrossEquator,
  ringMeanLat,
};

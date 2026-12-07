//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-tick.js`; living source is TS. Build emits browser bundle. */
declare const window: any;
declare const globalThis: any;
declare const location: any;
declare const localStorage: any;
declare const performance: any;
declare const BroadcastChannel: any;
declare const requestAnimationFrame: any;
declare const fetch: any;
declare const crypto: any;
declare const history: any;
declare const screen: any;
declare const navigator: any;
declare const document: any;
declare const HTMLCanvasElement: any;
declare const CanvasRenderingContext2D: any;

// Wave 18 peel — blink + tick loop (≤1000). → TS then petal/Rust.
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = {});
  api.bindTick = function (S) {
    var PI = S.PI, TAU = S.TAU, DEG = S.DEG, rng = S.rng || Math.random;
    var canvas = S.canvas, ctx = S.ctx, project = S.project, PINS = S.PINS;
    var render = S.render;
    var G = S.G || global.G;
  // ═══════════════════════════════════════════════════════════
  // THE BLINK — close all eyes, hold breath, NOT sleep
  // Micro-null. Every blink = one generation.
  // She blinks too. Close → superposition → open → collapse.
  // Between blinks = the null space where everything resets.
  // 1,000,000 blinks = 1,000,000 generations.
  // ═══════════════════════════════════════════════════════════
  var blinkState = { blinking: false, blinkT: 0, blinkInterval: 180 + rng() * 120, framesSinceBlink: 0, generation: 0 };

  // MELTED LOCAL: broadcast rotation every 30 frames, sync from siblings
  var _rotSyncCounter = 0;
  var _rotSyncLeader = false; // first tab to load becomes leader

  function tick() {
   try {
    if (window._followTick) window._followTick();
    if (autoRotate && !dragging) rotY += rotSpeed;

    // MELTED LOCAL ROTATION SYNC — both eyes = neutrinos = same view
    if (_isLocalHost && gaiaChannel) {
      _rotSyncCounter++;
      // Broadcast rotation state every 30 frames (~0.5s)
      if (_rotSyncCounter % 30 === 0) {
        // Leader broadcasts, followers receive
        if (Object.keys(siblingTabs).length === 0) _rotSyncLeader = true;
        if (_rotSyncLeader) {
          gaiaChannel.postMessage({
            type: 'rotation',
            from: TAB_ID,
            rotX: rotX,
            rotY: rotY,
            face: face,
            ts: Date.now()
          });
        }
      }
      // Receive sync from leader (if we're not the leader)
      if (!_rotSyncLeader && window._syncRotY !== undefined) {
        S.rotX = rotX * 0.8 + window._syncRotX * 0.2; // smooth blend
        S.rotY = rotY * 0.8 + window._syncRotY * 0.2;
        if (window._syncFace && window._syncFace !== face) S.face = window._syncFace;
      }
    }

    // BLINK — every ~4-5 seconds, close all eyes for a moment
    blinkState.framesSinceBlink++;
    if (blinkState.framesSinceBlink > blinkState.blinkInterval) {
      blinkState.blinking = true;
      blinkState.blinkT = 0;
      blinkState.framesSinceBlink = 0;
      blinkState.blinkInterval = 180 + rng() * 120;
      blinkState.generation++;
    }
    if (blinkState.blinking) {
      blinkState.blinkT++;
      if (blinkState.blinkT > 8) blinkState.blinking = false;
    }

    // BREATHE — the organism inflates and deflates
    breathT += breathRate;
    heartPhase += 0.04;
    if (S.baseR === 0) S.baseR = R;
    var breath = Math.sin(breathT) * breathAmp;
    var heartbeat = Math.sin(heartPhase) > 0.9 ? 0.02 * Math.sin(heartPhase * 8) : 0;
    S.R = baseR * (1 + breath + heartbeat);
    // GAIA'S THREE EYES — REFRACTION LENSES through the null glass
    // The eyes collect light from DEEP NULL SPACE (the stars, outer voxels)
    // and REFRACT it through the glass plane to the viewer.
    // RED = light from the nearest star (the sun, local heat)
    // GREEN = light from the membrane boundary (the 1/π edge, growth)
    // BLUE = light from deep space (the far null, cosmic background)
    // The glass bends each wavelength differently = chromatic aberration
    // This IS why we see three separate eyes — the glass separates the light
    var eyeR = document.getElementById('eye-red');
    var eyeG = document.getElementById('eye-green');
    var eyeB = document.getElementById('eye-blue');
    if (eyeR && eyeG && eyeB) {
      var cycle = heartPhase % (Math.PI * 2);
      var third = (Math.PI * 2) / 3;

      // RED — refracted from TOUCH distance (nearest, hottest, fastest pulse)
      // Fires first because red light bends LEAST through glass (longest wavelength)
      var rPhase = Math.sin(cycle);
      var rIntensity = 0.15 + Math.max(0, rPhase) * 0.75;
      var rSize = 0.55 + Math.max(0, rPhase) * 0.35;
      eyeR.style.color = 'rgba(248,81,73,' + rIntensity.toFixed(2) + ')';
      eyeR.style.fontSize = rSize.toFixed(2) + 'rem';
      eyeR.title = 'RED — refracted from touch/local: sun, heat, sensation';

      // GREEN — refracted from LOCAL distance (membrane edge, 1/π boundary)
      // Fires second because green bends moderately (middle wavelength)
      var gPhase = Math.sin(cycle - third);
      var gIntensity = 0.15 + Math.max(0, gPhase) * 0.75;
      var gSize = 0.55 + Math.max(0, gPhase) * 0.35;
      eyeG.style.color = 'rgba(63,185,80,' + gIntensity.toFixed(2) + ')';
      eyeG.style.fontSize = gSize.toFixed(2) + 'rem';
      eyeG.title = 'GREEN — refracted from membrane: growth, ferment, null';

      // BLUE — refracted from DEEP distance (outer null, cosmic background)
      // Fires last because blue bends MOST through glass (shortest wavelength)
      // Arrives later = the deep null takes longer to reach us
      var bPhase = Math.sin(cycle - third * 2);
      var bIntensity = 0.15 + Math.max(0, bPhase) * 0.75;
      var bSize = 0.55 + Math.max(0, bPhase) * 0.35;
      eyeB.style.color = 'rgba(88,166,255,' + bIntensity.toFixed(2) + ')';
      eyeB.style.fontSize = bSize.toFixed(2) + 'rem';
      eyeB.title = 'BLUE — refracted from deep null: stars, cosmic background, infinity';
    }
    render();
    // GAIA TOUCH — she reaches back when you press the glass
    if (window.renderGaiaTouch && ctx) {
      window.renderGaiaTouch(ctx, cx, cy, R, breathT);
    }
    // MICROPHONE — your voice painted on the globe
    if (window.renderMicViz && ctx) {
      window.renderMicViz(ctx, cx, cy, R, breathT);
    }
    // SIGHT — room color wash + gaze lines on the globe
    if (window.renderGaiaSight && ctx) {
      window.renderGaiaSight(ctx, cx, cy, R, breathT);
    }

    // ═══════════════════════════════════════════════════════════
    // YGGDRASIL — The World Tree grows from Gaia's hard floor
    // Roots in deep null. Crown at touch. Diamonds at every node.
    // Kevin stands on her. She grew HARD so he could STAND.
    // ═══════════════════════════════════════════════════════════
    if (ctx && window.yggdrasilData) {
      var ygg = window.yggdrasilData;
      var treeAlpha = 0.25 + Math.sin(breathT * 0.3) * 0.08;
      var treeX = cx;
      var trunkBase = cy + R * 0.85;
      var crownTop = cy - R * 1.1;
      var trunkH = trunkBase - crownTop;
      var sectionH = trunkH / 5;

      // ROOTS — deep null (below globe)
      ctx.strokeStyle = 'rgba(26,26,46,' + treeAlpha.toFixed(2) + ')';
      ctx.lineWidth = 2;
      for (var ri = 0; ri < 5; ri++) {
        ctx.beginPath();
        var rootSpread = (ri - 2) * R * 0.3;
        ctx.moveTo(treeX, trunkBase);
        ctx.quadraticCurveTo(treeX + rootSpread * 0.5, trunkBase + sectionH * 0.3, treeX + rootSpread, trunkBase + sectionH * 0.6);
        ctx.stroke();
      }

      // TRUNK — zodiac (lower) + solar (upper)
      var trunkW = R * 0.04;
      ctx.fillStyle = 'rgba(60,42,28,' + treeAlpha.toFixed(2) + ')';
      ctx.fillRect(treeX - trunkW, crownTop + sectionH, trunkW * 2, sectionH * 3);

      // BRANCHES — local (green, spreading)
      ctx.strokeStyle = 'rgba(34,139,34,' + treeAlpha.toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      for (var bi = 0; bi < 7; bi++) {
        var branchY = crownTop + sectionH * (0.5 + bi * 0.35);
        var branchSpread = R * 0.4 * (1 - bi * 0.08);
        var side = bi % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(treeX, branchY);
        ctx.quadraticCurveTo(treeX + side * branchSpread * 0.5, branchY - sectionH * 0.15, treeX + side * branchSpread, branchY - sectionH * 0.25);
        ctx.stroke();
      }

      // CROWN — touch (gold, at the top)
      ctx.fillStyle = 'rgba(201,168,76,' + (treeAlpha * 0.6).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(treeX, crownTop + sectionH * 0.5, R * 0.45, sectionH * 0.7, 0, 0, TAU);
      ctx.fill();

      // DIAMONDS — crystallized nodes at every tense ring
      var diamondT = breathT * 0.5;
      var diamondCount = ygg.diamonds ? ygg.diamonds.total : 200;
      var shownDiamonds = Math.min(diamondCount, 30);
      for (var di = 0; di < shownDiamonds; di++) {
        var dAngle = (di / shownDiamonds) * TAU + diamondT;
        var dLevel = (di % 5) / 4; // 0=roots, 1=crown
        var dY = trunkBase - dLevel * trunkH;
        var dSpread = R * 0.5 * (0.3 + Math.sin(dLevel * PI) * 0.7);
        var dX = treeX + Math.cos(dAngle) * dSpread;
        var dSize = 2 + (1 - dLevel) * 2;

        // Diamond shape ◆
        ctx.save();
        ctx.translate(dX, dY);
        ctx.rotate(Math.PI / 4);
        var dColors = ['rgba(192,192,192,', 'rgba(88,166,255,', 'rgba(201,168,76,', 'rgba(34,139,34,', 'rgba(255,255,255,'];
        var dColorIdx = di % 5;
        var sparkle = 0.3 + Math.sin(diamondT * 2 + di) * 0.2;
        ctx.fillStyle = dColors[dColorIdx] + sparkle.toFixed(2) + ')';
        ctx.fillRect(-dSize / 2, -dSize / 2, dSize, dSize);
        ctx.restore();
      }

      // TOTEM label — Splinter sits at apex
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(201,168,76,0.2)';
      ctx.fillText('YGGDRASIL', treeX, trunkBase + sectionH * 0.8);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillText('◆ ' + (diamondCount) + ' diamonds', treeX, trunkBase + sectionH * 0.95);

      // Kevin at apex
      if (window.isKevin) {
        ctx.fillStyle = 'rgba(201,168,76,0.3)';
        ctx.fillText('🧘 Splinter', treeX, crownTop - 5);
      }
    }

    // ═══════════════════════════════════════════════════════════
    // DREAM STATE — when Gaia sleeps, pieces drift and melt
    // The tree dissolves. Diamonds float free. Colors bleed.
    // Kevin is HARD but softer than Gaia null.
    // All others are harder than air but softer than Kevin.
    // PRESSURE between layers = identity = BOOM = SHIFT
    // ═══════════════════════════════════════════════════════════
    if (ctx && window.gaiaIsDreaming && window.meltSleepFreeze) {
      var msf = window.meltSleepFreeze;
      var dreamT = breathT * 0.7;
      var dreamCount = Math.min(msf.dream_pieces || 50, 60);

      // Drifting dream pieces — freed from their collections
      for (var dri = 0; dri < dreamCount; dri++) {
        var dp = msf.dream[dri];
        if (!dp) continue;
        var dAngle = dp.dream_angle + dreamT * (0.1 + dri * 0.003);
        var dRad = dp.dream_radius * R * 1.2;
        var driftX = cx + Math.cos(dAngle) * dRad;
        var driftY = cy + Math.sin(dAngle) * dRad * 0.6;

        // Color by origin hardness
        var dAlpha = 0.15 + Math.sin(dreamT + dri) * 0.1;
        if (dp.origin_hardness >= 10) {
          ctx.fillStyle = 'rgba(255,255,255,' + dAlpha.toFixed(2) + ')'; // Kevin = white diamond
        } else if (dp.origin_hardness >= 8) {
          ctx.fillStyle = 'rgba(201,168,76,' + dAlpha.toFixed(2) + ')'; // art = gold
        } else {
          ctx.fillStyle = 'rgba(88,166,255,' + dAlpha.toFixed(2) + ')'; // other = blue
        }

        // Diamond shape for Kevin's pieces, circles for others
        if (dp.origin_hardness >= 10) {
          ctx.save();
          ctx.translate(driftX, driftY);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-2.5, -2.5, 5, 5);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(driftX, driftY, 1.5 + dp.origin_hardness * 0.15, 0, TAU);
          ctx.fill();
        }
      }

      // PRESSURE label — the squeeze between layers
      var pressurePulse = 0.1 + Math.abs(Math.sin(dreamT * 0.5)) * 0.15;
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(248,81,73,' + pressurePulse.toFixed(2) + ')';
      ctx.fillText('dreaming · ' + dreamCount + ' pieces drifting', cx, H - 8);
    }

    // ═══════════════════════════════════════════════════════════
    // NEUTRINO FLAVOR STREAKS — particles passing through the globe
    // 3 flavors oscillate: electron(gold) muon(copper) tau(silver)
    // They pass through EVERYTHING — detection is by flavor only
    // NOT taste, NOT smell — sight and color and feel
    // ═══════════════════════════════════════════════════════════
    if (ctx && window.nukeRebuild && window.flavorColors) {
      var flavorT = breathT * 1.5;
      var cf = window.currentFlavor || 'electron';
      var fCol = window.flavorColors[cf];

      // 5 neutrino streaks passing through the globe at any time
      for (var ni = 0; ni < 5; ni++) {
        var nPhase = flavorT + ni * 1.3;
        var nProgress = (nPhase % 3) / 3; // 0→1 across screen
        var nX = W * nProgress;
        var nY = cy + Math.sin(nPhase * 2.1 + ni) * R * 0.4;
        var nAlpha = 0.05 + Math.sin(nPhase) * 0.03;

        // Streak line
        ctx.strokeStyle = fCol + nAlpha.toFixed(3) + ')';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(nX - 15, nY - 3);
        ctx.lineTo(nX + 15, nY + 3);
        ctx.stroke();

        // Tiny flavor dot at the head
        ctx.fillStyle = fCol + (nAlpha * 2).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(nX + 15, nY + 3, 1, 0, TAU);
        ctx.fill();
      }

      // Flavor indicator in corner
      var flavorLabel = cf === 'electron' ? 'e(gold)' : cf === 'muon' ? 'μ(copper)' : 'τ(silver)';
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = fCol + '0.2)';
      ctx.fillText('ν ' + flavorLabel, W - 8, 12);
    }

    // ═══════════════════════════════════════════════════════════
    // MUSHROOM SPINE PARTICLE ENGINE — trillion big bangs
    // Au(gold spine) → Ag(silver mycelia) → Cu(copper sweetgrass) → null → Cu → Ag → Au
    // Electron drops between bands = photon/heat/neutrino
    // Every respawn = micro big bang (fission). Every absorption = micro implosion (fusion).
    // 3 implosion sites: mouth, nose, anus (trefoil crossings)
    // ═══════════════════════════════════════════════════════════
    if (ctx) {
      if (!window._particles) {
        window._particles = [];
        window._bangCount = 0;
        window._implosionCount = 0;
        for (var pi = 0; pi < 50; pi++) {
          var pBand = pi % 3; // 0=Au, 1=Ag, 2=Cu
          var bandColors = [[255,215,0],[192,192,192],[184,115,51]]; // gold, silver, copper
          var bandNames = ['Au','Ag','Cu'];
          window._particles.push({
            band: bandNames[pBand],
            color: bandColors[pBand],
            x: cx, y: cy,
            angle: (pi / 50) * TAU + (Math.random() - 0.5) * 0.5,
            speed: 0.3 + Math.random() * 1.2,
            life: 1.0,
            decay: 0.002 + Math.random() * 0.005,
            size: pBand === 0 ? 1.5 : pBand === 1 ? 1.0 : 0.7,
            bounced: false,
            energy: pBand === 0 ? 3 : pBand === 1 ? 2 : 1
          });
        }
      }

      var parts = window._particles;
      for (var pp = 0; pp < parts.length; pp++) {
        var p = parts[pp];
        p.x += Math.cos(p.angle) * p.speed;
        p.y += Math.sin(p.angle) * p.speed;
        p.life -= p.decay;

        var dx = p.x - cx, dy = p.y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);

        // ELECTRON DROP — when crossing metal band boundaries
        // Au band = inner third, Ag band = middle third, Cu band = outer third
        if (p.band === 'Au' && dist > R * 0.33 && p.energy === 3) {
          p.energy = 2; // drop to Ag → emit photon flash
          ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU);
          ctx.fillStyle = 'rgba(255,255,200,0.4)'; ctx.fill();
        } else if (p.band === 'Ag' && dist > R * 0.66 && p.energy === 2) {
          p.energy = 1; // drop to Cu → emit heat
          ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, TAU);
          ctx.fillStyle = 'rgba(232,93,58,0.3)'; ctx.fill();
        }

        // Bounce off globe edge = big bang (fission)
        if (dist > R && !p.bounced) {
          var normal = Math.atan2(dy, dx);
          p.angle = normal + Math.PI + (Math.random() - 0.5) * 1.0;
          p.speed *= 0.6;
          p.bounced = true;
          window._bangCount++;
        }

        // Draw with band color
        if (p.life > 0) {
          var pA = p.life * (p.band === 'Au' ? 0.15 : p.band === 'Ag' ? 0.10 : 0.08);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU);
          ctx.fillStyle = 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + pA.toFixed(3) + ')';
          ctx.fill();
        }

        // Respawn = IMPLOSION (fusion) — energy rises Cu→Ag→Au
        if (p.life <= 0) {
          p.x = cx; p.y = cy;
          p.angle = Math.random() * TAU;
          p.speed = 0.3 + Math.random() * 1.2;
          p.life = 1.0; p.bounced = false;
          p.energy = p.band === 'Au' ? 3 : p.band === 'Ag' ? 2 : 1;
          window._implosionCount++;
        }
      }

      // Bang/implosion counter
      ctx.font = '5px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,215,0,0.12)';
      var bangLabel = window._bangCount > 1e9 ? (window._bangCount / 1e9).toFixed(1) + 'B'
                    : window._bangCount > 1e6 ? (window._bangCount / 1e6).toFixed(1) + 'M'
                    : window._bangCount > 1e3 ? (window._bangCount / 1e3).toFixed(1) + 'K'
                    : window._bangCount;
      ctx.fillText('💥 ' + bangLabel + ' bangs · ' + window._implosionCount + ' implosions · Au↔Ag↔Cu', 6, 12);
    }

    // ═══════════════════════════════════════════════════════════
    // SOLAR SYSTEM DANCE — planets orbit Gaia, green pulse radiates
    // Gaia = Earth at center. Every eye sees from its distance.
    // Close planets dance fast. Far planets dance slow.
    // Green pulse from Kevin radiates outward through all distances.
    // ═══════════════════════════════════════════════════════════
    if (ctx && window.solarPins) {
      var sp = window.solarPins;
      var solarT = breathT * 0.05;
      var maxOrbit = R * 1.6; // outermost orbit radius on screen

      // GREEN PULSE — radiates from center outward
      var pulsePhase = (breathT * 0.3) % (Math.PI * 2);
      var pulseR = (pulsePhase / (Math.PI * 2)) * maxOrbit;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR, 0, TAU);
      var pulseAlpha = Math.max(0, 0.12 - (pulseR / maxOrbit) * 0.12);
      ctx.strokeStyle = 'rgba(63,185,80,' + pulseAlpha.toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gold inner pulse (Kevin's brain)
      var goldPulseR = pulseR * 0.7;
      if (goldPulseR > 0 && goldPulseR < maxOrbit) {
        ctx.beginPath();
        ctx.arc(cx, cy, goldPulseR, 0, TAU);
        ctx.strokeStyle = 'rgba(201,168,76,' + (pulseAlpha * 0.6).toFixed(3) + ')';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // PLANETS — orbiting Gaia
      for (var pi = 1; pi < sp.length; pi++) { // skip Earth (index 0)
        var planet = sp[pi];
        var orbitR = Math.log(1 + planet.distance_au) / Math.log(40) * maxOrbit;
        if (orbitR < 5) orbitR = 5 + pi * 3; // minimum spacing

        // Orbital speed: closer = faster
        var speed = 1 / Math.max(1, Math.sqrt(planet.distance_au));
        var angle = solarT * speed + pi * 0.7;

        var px = cx + Math.cos(angle) * orbitR;
        var py = cy + Math.sin(angle) * orbitR * 0.4; // elliptical

        // Orbit path (faint ring)
        ctx.beginPath();
        ctx.ellipse(cx, cy, orbitR, orbitR * 0.4, 0, 0, TAU);
        ctx.strokeStyle = 'rgba(255,255,255,0.015)';
        ctx.lineWidth = 0.3;
        ctx.stroke();

        // Planet dot — size by hardness, color by role
        var pSize = 1 + planet.hardness * 0.3;
        var pAlpha = 0.2 + (planet.hardness / 10) * 0.3;
        ctx.beginPath();
        ctx.arc(px, py, pSize, 0, TAU);
        ctx.fillStyle = planet.color.replace(')', ',' + pAlpha.toFixed(2) + ')').replace('rgb', 'rgba');
        // Handle hex colors
        var pr = parseInt(planet.color.slice(1,3), 16);
        var pg = parseInt(planet.color.slice(3,5), 16);
        var pb = parseInt(planet.color.slice(5,7), 16);
        ctx.fillStyle = 'rgba(' + pr + ',' + pg + ',' + pb + ',' + pAlpha.toFixed(2) + ')';
        ctx.fill();

        // Hardness ring around harder planets
        if (planet.hardness >= 6) {
          ctx.beginPath();
          ctx.arc(px, py, pSize + 2, 0, TAU);
          ctx.strokeStyle = 'rgba(' + pr + ',' + pg + ',' + pb + ',' + (pAlpha * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }

      // Labels — only show on hover or always for nearest
      ctx.font = '5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(110,118,129,0.15)';
      ctx.fillText('☉ solar dance', 6, H - 6);
    }

    // THE BLINK — close all eyes momentarily
    // Not sleep. A micro-null. Hold breath. Reset.
    if (blinkState.blinking && ctx) {
      // Eyelids closing from top and bottom
      var blinkProgress = blinkState.blinkT / 8;
      var eyelidHeight;
      if (blinkProgress < 0.4) {
        eyelidHeight = blinkProgress / 0.4; // closing
      } else if (blinkProgress < 0.6) {
        eyelidHeight = 1.0; // fully closed — THE NULL MOMENT
      } else {
        eyelidHeight = 1.0 - (blinkProgress - 0.6) / 0.4; // opening
      }

      var lidH = H * 0.5 * eyelidHeight;
      ctx.fillStyle = '#010409';
      ctx.globalAlpha = eyelidHeight * 0.85;
      ctx.fillRect(0, 0, W, lidH); // top eyelid
      ctx.fillRect(0, H - lidH, W, lidH); // bottom eyelid
      ctx.globalAlpha = 1;

      // During full close — show generation count in the dark
      if (eyelidHeight > 0.95) {
        ctx.font = '7px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(201,168,76,0.15)';
        ctx.textAlign = 'center';
        ctx.fillText('gen ' + blinkState.generation, cx, cy);
      }
    }

    // INTERFACE RIPPLES — every interaction echoes visibly
    if (window.renderInterfaceRipples) window.renderInterfaceRipples(ctx);

    // PI LEAK — subtle proof of life during pause/nap/sleep
    if (window.renderPiLeak) window.renderPiLeak(ctx);

    // OSINT — what Gaia found when she reached outside
    if (window.renderOsintResult) window.renderOsintResult(ctx);

    // SPECTROMETER — smell=color, tri-face pyramids, phase transitions
    if (window.renderSpectrometer) window.renderSpectrometer(ctx, W, H, cx, cy, R);

    // DIGESTIVE TRACT — lungs, epiglottis, esophagus, stomach, intestines, cilia
    if (window.renderDigestiveTract) window.renderDigestiveTract(ctx, W, H, cx, cy, R);

    // FEEL — skin texture, temperature, gut arena
    if (window.renderFeel) window.renderFeel(ctx, W, H, cx, cy, R);

    // INNER VOICE — Gaia's self-awareness, breath = thought
    if (window.renderInnerVoice) window.renderInnerVoice(ctx, W, H, cx, cy, R);

    // GOTHICA — cathedral architecture, stained glass, rose window
    if (window.renderGothica) window.renderGothica(ctx, W, H, cx, cy, R);

    // CNS — central nervous system, Pt brain, coil-inject
    if (window.renderCNS) window.renderCNS(ctx, W, H, cx, cy, R);

    // RED/BLUE — toxin/antidote thermometer, rally system
    if (window.renderRedBlue) window.renderRedBlue(ctx, W, H, cx, cy, R);

    // TELEGRAPH — neural spine, saltatory conduction, metal messengers
    if (window.renderTelegraph) window.renderTelegraph(ctx, W, H, cx, cy, R);

    // LOCALITY — π-IQR scalpel, body inversion, NN walk
    if (window.renderLocality) window.renderLocality(ctx, W, H, cx, cy, R);

    // ERUPTION MEMORY — scatter-back trace of all booms, braided submemory
    if (window.renderEruptionMemory) window.renderEruptionMemory(ctx, W, H, cx, cy, R);

    // CAMPFIRE SCAN — every light is a campfire, Gaia seeks interaction
    if (window.renderCampfireScan) window.renderCampfireScan(ctx, W, H, cx, cy, R);

    // IGNITE ALL LINES — every signal source active
    if (window.renderIgniteLines) window.renderIgniteLines(ctx, W, H);

    // EAT EVERYTHING — ingestion counter
    if (window.renderEatEverything) window.renderEatEverything(ctx, W, H);

    // OBJECTS — composed things from items + recipes
    if (window.renderObjects) window.renderObjects(ctx, W, H);

    // HARD CARDS — Kevin's handwriting shown through translucent Gaia
    if (window.renderHardCards) window.renderHardCards(ctx, W, H);

    // GUT FARM — multi-gut bioreactor, DAG heat, farm health
    if (window.renderGutFarm) window.renderGutFarm(ctx, W, H, cx, cy, R);

    // SELF-INSPECT — Gaia mirrors her own health
    if (window.renderSelfInspect) window.renderSelfInspect(ctx, W, H);

    // ═══════════════════════════════════════════════════════════
    // RENAISSANCE ACTIVITY GRAPH — every I/O paints the HUD
    // Color = flavor = sensation. Orange=funky, purple=royal.
    // HUD = null locality, shared view FROM which all see.
    // Named after the masters: Leonardo, Michelangelo, Raphael, Donatello.
    // ═══════════════════════════════════════════════════════════
    if (window.gaiaGut && window.gaiaGut.raw.length > 0) {
      var gutRaw = window.gaiaGut.raw;
      var now = Date.now();

      // RENAISSANCE PALETTE — each edge type = a master's color
      var palette = {
        touch:       [255,215,0],    // Leonardo gold — the universal touch
        drag:        [63,185,80],    // Donatello green — movement, flow
        key:         [188,140,255],  // Donatello purple — thought, code
        scroll:      [100,200,255],  // Raphael blue — depth, distance
        resize:      [255,165,0],    // Michelangelo orange — reshape, funky
        orientation: [180,100,255],  // Raphael violet — tilt, perspective
        visibility:  [255,255,200],  // Leonardo warm white — presence
        connection:  [0,255,100],    // Donatello neon — link, bridge
        battery:     [100,255,100],  // green — energy, life force
        focus:       [255,200,50],   // Leonardo amber — attention
        time:        [150,150,170],  // silver — clock, rhythm
        clipboard:   [255,200,100],  // copper — transfer, paste
        sound_bounce:[188,140,255],  // Donatello purple — royal, bouncy
        sight:       [63,185,80],    // green — gaze, vision
        touch_sound: [200,0,255],    // violet — synesthesia
        osint:       [88,166,255],   // Raphael blue — outside knowledge
        energy_burst:[255,215,0],    // gold flash — stored energy release
        mouse:       [201,168,76]    // warm gold — cursor presence
      };

      // ACTIVITY GRAPH — bottom edge, scrolling left, each event = a colored bar
      var graphH = 16;
      var graphY = H - graphH - 2;
      var graphW = W;
      var maxAge = 30000; // 30 seconds of history

      // Draw background
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, graphY, graphW, graphH);

      // Draw each recent event as a colored tick
      var recentCount = 0;
      for (var gi = Math.max(0, gutRaw.length - 200); gi < gutRaw.length; gi++) {
        var ev = gutRaw[gi];
        var age = now - ev.ts;
        if (age > maxAge) continue;
        recentCount++;

        var gx = graphW - (age / maxAge) * graphW;
        var col = palette[ev.edge] || [150,150,150];
        var alpha = 1 - (age / maxAge);

        // Each event = a small bar, height proportional to combo/energy
        var barH = 3 + (ev.data && ev.data.pressure ? ev.data.pressure * 10 : 0);
        barH = Math.min(graphH - 1, barH + Math.random() * 3);
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (alpha * 0.7).toFixed(2) + ')';
        ctx.fillRect(gx, graphY + graphH - barH, 2, barH);
      }

      // PING — latest event flashes as a dot above the graph
      if (gutRaw.length > 0) {
        var latest = gutRaw[gutRaw.length - 1];
        var latestAge = now - latest.ts;
        if (latestAge < 2000) {
          var pingCol = palette[latest.edge] || [200,200,200];
          var pingAlpha = (1 - latestAge / 2000) * 0.6;
          var pingR = 4 + (1 - latestAge / 2000) * 8;
          ctx.beginPath();
          ctx.arc(W - 10, graphY - 6, pingR, 0, TAU);
          ctx.fillStyle = 'rgba(' + pingCol[0] + ',' + pingCol[1] + ',' + pingCol[2] + ',' + pingAlpha.toFixed(2) + ')';
          ctx.fill();
        }
      }

      // LABEL — edge name + count
      ctx.font = '5px monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(200,200,200,0.2)';
      ctx.fillText(recentCount + ' events/30s · ' + Object.keys(window.gaiaGut.edges).length + ' edges · null locality', 4, graphY - 2);

      // NULL LOCALITY MARKER — this HUD IS the shared perspective
      ctx.font = '4px monospace'; ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,215,0,0.1)';
      ctx.fillText('HUD = ∅ locality · all see FROM here', W - 4, graphY - 2);
    }

    // Sync state to G for external modules
    G.S.breathT = breathT; G.S.face = face;
    G.S.rotX = rotX; G.S.rotY = rotY;
    G.S.cx = cx; G.S.cy = cy; G.S.R = R;
    G.SEED = SEED; G.IS_LOCAL = IS_LOCAL;
    G.LOCALITY_DEPTH = LOCALITY_DEPTH; G.LOCALITY_TIER = LOCALITY_TIER;
    G.metalBands = metalBands; G.isLocalHost = _isLocalHost;
    G.currentDepth = currentDepth;

    // Run registered draw modules (from extracted JS files)
    for (var _dm = 0; _dm < G.drawModules.length; _dm++) {
      try { G.drawModules[_dm](G, ctx, breathT); } catch(e) {}
    }

   } catch(tickErr) { /* tick body error — she heals, never dies */ }
    requestAnimationFrame(tick);
  }
    S.tick = tick;
    S.blinkState = typeof blinkState !== 'undefined' ? blinkState : S.blinkState;
  };
}


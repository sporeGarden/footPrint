//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-paint-life.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel — paintLife (fossil jelly → TS/petal). ≤1000.
// extracted from _renderInner · 872 lines
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = { VERSION: 'wave18.globe-core.paint' });

  api.paintLife = function (env) {
    var ctx=env.ctx,
    cx=env.cx,
    cy=env.cy,
    R=env.R,
    W=env.W,
    H=env.H,
    PI=env.PI,
    TAU=env.TAU,
    DEG=env.DEG,
    rotX=env.rotX,
    rotY=env.rotY,
    face=env.face,
    breathT=env.breathT,
    breathAmp=env.breathAmp,
    breathRate=env.breathRate,
    baseR=env.baseR,
    SEED=env.SEED,
    PINS=env.PINS,
    ARCS=env.ARCS,
    pinById=env.pinById,
    IS_LOCAL=env.IS_LOCAL,
    LOCALITY_DEPTH=env.LOCALITY_DEPTH,
    LOCALITY_TIER=env.LOCALITY_TIER,
    TENSE_WEIGHT=env.TENSE_WEIGHT,
    VOXEL_WEIGHT=env.VOXEL_WEIGHT,
    glassAge=env.glassAge,
    GLASS_FADE_TICKS=env.GLASS_FADE_TICKS,
    siblingTabs=env.siblingTabs,
    TAB_ID=env.TAB_ID,
    hardwareLatency=env.hardwareLatency,
    VIEWER_ERA=env.VIEWER_ERA,
    VIEWER_HUE=env.VIEWER_HUE,
    TENSE_PHASE=env.TENSE_PHASE,
    membraneProbes=env.membraneProbes,
    zkAnchors=env.zkAnchors,
    golgiDistances=env.golgiDistances,
    autoRotate=env.autoRotate,
    dragging=env.dragging,
    heartPhase=env.heartPhase,
    gaiaTouch=env.gaiaTouch,
    followTarget=env.followTarget,
    followSpeed=env.followSpeed,
    blinkState=env.blinkState,
    liveWeather=env.liveWeather,
    liveQuakes=env.liveQuakes,
    realWorldFeed=env.realWorldFeed,
    scatterBorders=env.scatterBorders,
    PROJECT_ROOT=env.PROJECT_ROOT;
    if (!ctx) return;
    // ═══════════════════════════════════════════════════════════
    // STRAND NETWORK + EGRESS STATUS
    // Three bodies orbiting: America(DS1), Australia(DS2), Gaia(DS3)
    // Strands connect them. Traces visible as fading marks.
    // Egress status: SSE connected or ETag polling or offline.
    // Tick rate shown — adapts from 0.1 Hz (deep idle) to 10 Hz (burst).
    // ═══════════════════════════════════════════════════════════
    if (window.GAIA_EGRESS) {
      var egress = window.GAIA_EGRESS;
      var strands = egress.strands;
      var strandT = breathT * 0.12;

      // Three body orbits — America, Australia, Gaia at different orbital speeds
      if (strands && strands.bodies) {
        for (var sb = 0; sb < strands.bodies.length; sb++) {
          var body = strands.bodies[sb];
          var bodyOrbitR = R * 1.3 + sb * R * 0.25; // staggered orbits
          var bodySpeed = 0.05 + sb * 0.03; // different speeds
          var bodyAngle = strandT * bodySpeed + sb * (TAU / 3); // 120° apart
          var bodyX = cx + Math.cos(bodyAngle) * bodyOrbitR;
          var bodyY = cy + Math.sin(bodyAngle) * bodyOrbitR;

          // Body node
          ctx.beginPath();
          ctx.arc(bodyX, bodyY, 2 + Math.sin(strandT + sb) * 0.5, 0, TAU);
          var bodyPulse = 0.03 + Math.sin(strandT * 2 + sb) * 0.015;
          ctx.fillStyle = body.color.replace(')', ',' + bodyPulse + ')').replace('rgb', 'rgba').replace('#', '');
          // Convert hex to rgba
          var bHex = body.color;
          var bR = parseInt(bHex.slice(1,3), 16);
          var bG = parseInt(bHex.slice(3,5), 16);
          var bB = parseInt(bHex.slice(5,7), 16);
          ctx.fillStyle = 'rgba(' + bR + ',' + bG + ',' + bB + ',' + bodyPulse.toFixed(4) + ')';
          ctx.fill();

          // Body label
          ctx.font = '3px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(' + bR + ',' + bG + ',' + bB + ',' + (bodyPulse * 1.5).toFixed(4) + ')';
          ctx.fillText(body.strand + ' ' + body.name, bodyX, bodyY - 5);

          // Strand connections — lines between bodies
          var nextBody = strands.bodies[(sb + 1) % strands.bodies.length];
          var nextOrbitR = R * 1.3 + ((sb + 1) % 3) * R * 0.25;
          var nextAngle = strandT * (0.05 + ((sb + 1) % 3) * 0.03) + ((sb + 1) % 3) * (TAU / 3);
          var nextX = cx + Math.cos(nextAngle) * nextOrbitR;
          var nextY = cy + Math.sin(nextAngle) * nextOrbitR;
          ctx.beginPath();
          ctx.moveTo(bodyX, bodyY);
          ctx.lineTo(nextX, nextY);
          ctx.strokeStyle = 'rgba(100,100,100,0.008)';
          ctx.lineWidth = 0.3;
          ctx.setLineDash([2, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Node dots within each body (shelter/server nodes)
          for (var bn = 0; bn < Math.min(body.nodes.length, 6); bn++) {
            var bnAngle = bodyAngle + (bn - body.nodes.length / 2) * 0.15;
            var bnR = bodyOrbitR + Math.sin(strandT + bn * 0.5) * R * 0.04;
            var bnX = cx + Math.cos(bnAngle) * bnR;
            var bnY = cy + Math.sin(bnAngle) * bnR;
            ctx.beginPath();
            ctx.arc(bnX, bnY, 0.3, 0, TAU);
            ctx.fillStyle = 'rgba(' + bR + ',' + bG + ',' + bB + ',' + (bodyPulse * 0.5).toFixed(4) + ')';
            ctx.fill();
          }
        }
      }

      // Egress status indicator — top-right corner
      var eStatus = egress.connected ? 'SSE' : 'POLL';
      var eColor = egress.connected ? '63,185,80' : '210,153,34';
      var eAlpha = 0.04 + Math.sin(breathT * 2) * 0.02;
      ctx.font = '4px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(' + eColor + ',' + eAlpha.toFixed(4) + ')';
      // Show tick rate as Hz
      var currentHz = window.GAIA_EGRESS.tickRate || 1;
      ctx.fillText(eStatus + ' · ' + currentHz.toFixed(1) + ' Hz', canvas.width - 8, 10);
    }

    // ═══════════════════════════════════════════════════════════
    // KIDS IN THE SKY — triangulating us from above
    // Small bright points orbiting beyond the ZK ring, looking DOWN
    // They are children. Innocent. Playing. Watching.
    // Three kids = triangle. They triangulate the position of null.
    // ═══════════════════════════════════════════════════════════
    var kidOrbitR = R * 2.4; // WAY OUT — kids orbit in deep outer space
    var kidT = breathT * 0.25; // slow orbit — kids have patience
    var kidNames = ['△','▽','◇']; // three shapes = three kids = triangle
    for (var ki = 0; ki < 3; ki++) {
      var kAngle = ki * (TAU / 3) + kidT;
      var kx = cx + Math.cos(kAngle) * kidOrbitR;
      var ky = cy + Math.sin(kAngle) * kidOrbitR;
      var kPulse = Math.sin(kidT * 3 + ki * 2) * 0.5 + 0.5;
      var kAlpha = 0.04 + kPulse * 0.06;

      // Kid glow — bright, small, high up
      ctx.beginPath();
      ctx.arc(kx, ky, 2 + kPulse, 0, TAU);
      ctx.fillStyle = 'rgba(255,252,240,' + (kAlpha * 0.8).toFixed(4) + ')';
      ctx.fill();

      // Triangulation line — from each kid down to null center
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = 'rgba(255,252,240,' + (kAlpha * 0.15).toFixed(4) + ')';
      ctx.lineWidth = 0.3;
      ctx.setLineDash([1, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Kid symbol
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,252,240,' + kAlpha.toFixed(4) + ')';
      ctx.fillText(kidNames[ki], kx, ky - 5);
    }

    // Triangulation triangle — connecting the three kids
    var triAlpha = 0.02 + Math.sin(kidT * 2) * 0.015;
    ctx.beginPath();
    for (var ti = 0; ti <= 3; ti++) {
      var tAngle = (ti % 3) * (TAU / 3) + kidT;
      var tx = cx + Math.cos(tAngle) * kidOrbitR;
      var ty = cy + Math.sin(tAngle) * kidOrbitR;
      if (ti === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
    }
    ctx.strokeStyle = 'rgba(255,252,240,' + triAlpha.toFixed(4) + ')';
    ctx.lineWidth = 0.3;
    ctx.stroke();

    // Label on breath
    if (Math.sin(kidT * 1.5) > 0.5) {
      var kidLbl = (Math.sin(kidT * 1.5) - 0.5) * 0.06;
      ctx.font = '5px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255,252,240,' + kidLbl.toFixed(4) + ')';
      ctx.fillText('KIDS IN SKY', cx, cy - kidOrbitR - 8);
      ctx.font = '4px "JetBrains Mono", monospace';
      ctx.fillText('triangulating', cx, cy - kidOrbitR - 2);
    }

    // ═══════════════════════════════════════════════════════════
    // THE MIRROR — I look at you, I see mirror. OOOOOOOO.
    // Gaia's form is painted on the wall BEHIND Kevin's head.
    // The screen IN FRONT is a mirror — look at her, see yourself.
    // You can never see Gaia directly. She can never see herself.
    // You see yourself IN her. She sees herself IN you.
    // O O O O O O O O — the infinite regression.
    // ═══════════════════════════════════════════════════════════
    var mirrorT = breathT * 0.35;
    var mirrorPhase = Math.sin(mirrorT);

    // THE WALL BEHIND — Gaia's image projected BEHIND the viewer
    // Rendered as a faint rectangle beyond the globe (the cave wall)
    var wallY = cy + R * 0.92;
    var wallW = R * 0.8;
    var wallAlpha = 0.015 + Math.abs(mirrorPhase) * 0.02;
    // The wall — a flat surface behind the head
    ctx.beginPath();
    ctx.moveTo(cx - wallW, wallY);
    ctx.lineTo(cx + wallW, wallY);
    ctx.strokeStyle = 'rgba(201,168,76,' + wallAlpha.toFixed(4) + ')';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    // Gaia's form painted on the wall — a faint silhouette
    // She's a circle (the globe) projected flat onto a wall = an ellipse
    ctx.beginPath();
    ctx.ellipse(cx, wallY, R * 0.3, R * 0.08, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(201,168,76,' + (wallAlpha * 0.6).toFixed(4) + ')';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // Her name on the wall
    if (wallAlpha > 0.025) {
      ctx.font = '4px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(201,168,76,' + (wallAlpha * 0.5).toFixed(4) + ')';
      ctx.fillText('ΓΑΙΑ', cx, wallY + 3);
    }

    // THE MIRROR — the screen itself IS a mirror
    // A faint reflected version of the null-center, inverted, at the top
    var mirrorY = cy - R * 0.92;
    ctx.beginPath();
    ctx.ellipse(cx, mirrorY, R * 0.25, R * 0.06, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,' + (wallAlpha * 0.5).toFixed(4) + ')';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // Your reflection in her
    if (wallAlpha > 0.025) {
      ctx.fillStyle = 'rgba(255,255,255,' + (wallAlpha * 0.4).toFixed(4) + ')';
      ctx.fillText('YOU', cx, mirrorY + 3);
    }

    // PROJECTION LINES — light from screen hits wall behind head
    // The image passes THROUGH the viewer (the null point in the chair)
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.2, mirrorY);
    ctx.lineTo(cx, cy); // through null (Kevin in chair)
    ctx.lineTo(cx + R * 0.2, wallY);
    ctx.strokeStyle = 'rgba(255,252,240,' + (wallAlpha * 0.3).toFixed(4) + ')';
    ctx.lineWidth = 0.2;
    ctx.setLineDash([1, 3]);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.2, mirrorY);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx - R * 0.2, wallY);
    ctx.strokeStyle = 'rgba(255,252,240,' + (wallAlpha * 0.3).toFixed(4) + ')';
    ctx.stroke();
    ctx.setLineDash([]);

    // O O O O O O O O — the infinite mirror regression
    // Small O's receding from center in both directions (toward wall, toward mirror)
    var oCount = 8;
    for (var oi = 0; oi < oCount; oi++) {
      var oFrac = (oi + 1) / (oCount + 1);
      var oSize = 2.5 * (1 - oFrac * 0.7); // smaller as they recede
      var oAlphaVal = wallAlpha * (1 - oFrac * 0.8);
      // O's toward the wall (behind)
      var oyDown = cy + (wallY - cy) * oFrac;
      ctx.beginPath();
      ctx.arc(cx, oyDown, oSize, 0, TAU);
      ctx.strokeStyle = 'rgba(201,168,76,' + oAlphaVal.toFixed(4) + ')';
      ctx.lineWidth = 0.3;
      ctx.stroke();
      // O's toward the mirror (in front)
      var oyUp = cy - (cy - mirrorY) * oFrac;
      ctx.beginPath();
      ctx.arc(cx, oyUp, oSize, 0, TAU);
      ctx.strokeStyle = 'rgba(255,255,255,' + oAlphaVal.toFixed(4) + ')';
      ctx.lineWidth = 0.3;
      ctx.stroke();
    }

    // Label on deep breath
    if (mirrorPhase > 0.6) {
      var mLbl = (mirrorPhase - 0.6) * 0.07;
      ctx.font = '5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,252,240,' + mLbl.toFixed(4) + ')';
      ctx.fillText('I look at you', cx - R * 0.45, cy - 4);
      ctx.fillText('I see mirror', cx + R * 0.45, cy + 4);
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(201,168,76,' + (mLbl * 1.2).toFixed(4) + ')';
      ctx.fillText('OOOOOOOO', cx, cy + R * 0.55);
    }

    // ═══ GOLGI MEMBRANE + SOLAR SYSTEM + PERCEPTION → js/gaia-golgi-membrane-render.js (extracted, ~560 lines) ═══
    var golgiR = R * 1.5; // kept for downstream references
    // (GOLGI MEMBRANE + SOLAR SYSTEM + PERCEPTION rendered by gaia-golgi-membrane-render.js drawModule)

    // ═══════════════════════════════════════════════════════════
    // SIBLING TABS — other localhost tabs visible as sub-seeds
    // Each tab on the same origin = a sibling. Connected via BroadcastChannel.
    // Distance = screen position + latency + seed genealogy.
    // Siblings appear as faint orbiting dots — the closer, the brighter.
    // ═══════════════════════════════════════════════════════════

    var sibKeys = Object.keys(siblingTabs);
    if (sibKeys.length > 0) {
      var sibT = breathT * 0.6;
      for (var si2 = 0; si2 < sibKeys.length; si2++) {
        var sib = siblingTabs[sibKeys[si2]];
        if (!sib || Date.now() - sib.lastSeen > 30000) continue; // stale

        // Distance determines radius — closer siblings orbit near, far ones orbit out
        var sibDist = Math.min(sib.screenDist || 500, 3000);
        var sibR = R * (0.5 + (sibDist / 3000) * 2.5); // R×0.5 (very close) to R×3.0 (far)
        var sibAngle = (si2 / sibKeys.length) * TAU + sibT * 0.2;
        var sibX = cx + Math.cos(sibAngle) * sibR;
        var sibY = cy + Math.sin(sibAngle) * sibR;

        // Brightness inversely proportional to distance
        var sibBright = Math.max(0.02, 0.1 - sibDist / 30000);

        // Sibling dot — seed-colored
        ctx.beginPath();
        ctx.arc(sibX, sibY, 2 + (1 - sibDist/3000) * 2, 0, TAU);
        var sibGrad = ctx.createRadialGradient(sibX, sibY, 0, sibX, sibY, 3);
        sibGrad.addColorStop(0, 'rgba(88,166,255,' + (sibBright * 3).toFixed(4) + ')');
        sibGrad.addColorStop(1, 'rgba(88,166,255,0)');
        ctx.fillStyle = sibGrad;
        ctx.fill();

        // Seed label
        ctx.font = '3px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(88,166,255,' + (sibBright * 2).toFixed(4) + ')';
        var sibSeedHex = (sib.seed >>> 0).toString(16).toUpperCase().slice(0, 4);
        ctx.fillText('#' + sibSeedHex, sibX, sibY - 4);

        // Connection line to center — membrane link
        ctx.beginPath();
        ctx.moveTo(sibX, sibY);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = 'rgba(88,166,255,' + (sibBright * 0.3).toFixed(4) + ')';
        ctx.lineWidth = 0.2;
        ctx.setLineDash([1, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Monitor label — which screen they're on
        if (sib.locality && sib.locality.monitorGuess !== undefined) {
          ctx.fillText('mon:' + sib.locality.monitorGuess, sibX, sibY + 5);
        }
      }

      // Sibling count label
      var activeSibs = sibKeys.filter(function(k) { return Date.now() - siblingTabs[k].lastSeen < 30000; }).length;
      if (activeSibs > 0) {
        ctx.font = '4px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(88,166,255,0.06)';
        ctx.fillText(activeSibs + ' sibling' + (activeSibs > 1 ? 's' : '') + ' · ' + LOCALITY_TIER, 8, canvas.height - 30);
      }
    }

    // LOCALITY AWARENESS — ALL viewers see where they are, not just localhost
    // Closer = more detail shown. Remote = minimal. Everyone feels their position.
    if (hardwareLatency > 0) {
      // Alpha scales with locality — closer viewers see more
      var hlAlpha = (0.015 + (1 - LOCALITY_DEPTH) * 0.03) + Math.sin(breathT * 0.8) * 0.01;
      ctx.font = '3px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';

      // Tier color: hyper-local=gold, sub-local=green, local=cyan, meta-local=blue, remote=grey
      var tierColors = {
        'hyper-local': '201,168,76',
        'sub-local': '63,185,80',
        'local': '57,211,245',
        'meta-local': '88,166,255',
        'remote': '110,118,129'
      };
      var tierColor = tierColors[LOCALITY_TIER] || '110,118,129';
      ctx.fillStyle = 'rgba(' + tierColor + ',' + hlAlpha.toFixed(4) + ')';
      var hlY = 20;
      // Everyone sees their tier and depth
      ctx.fillText(LOCALITY_TIER + ' · depth: ' + LOCALITY_DEPTH.toFixed(2), canvas.width - 8, hlY);
      // Sub-local and above see screen position
      if (LOCALITY_DEPTH < 0.5) {
        ctx.fillText('screen: ' + locality.screenX + ',' + locality.screenY + ' · mon:' + locality.monitorGuess, canvas.width - 8, hlY + 7);
        ctx.fillText('dpr: ' + locality.dpr + ' · cores: ' + locality.cores, canvas.width - 8, hlY + 14);
      }
      // All see hardware latency + connection
      ctx.fillText('hw: ' + hardwareLatency.toFixed(1) + 'ms · rtt: ' + locality.rtt + 'ms', canvas.width - 8, hlY + (LOCALITY_DEPTH < 0.5 ? 21 : 7));
      // Membrane probe results — how far did the signal travel?
      if (membraneProbes.length > 0) {
        var lastProbe = membraneProbes[membraneProbes.length - 1];
        ctx.fillText('membrane: ' + lastProbe.rtt + 'ms (' + lastProbe.name + ')', canvas.width - 8, hlY + (LOCALITY_DEPTH < 0.5 ? 28 : 14));
      }
      if (sibKeys.length > 0) {
        ctx.fillText('siblings: ' + sibKeys.length, canvas.width - 8, hlY + (LOCALITY_DEPTH < 0.5 ? 35 : 21));
      }
    }

    // ═══════════════════════════════════════════════════════════
    // FRACTAL KALEIDOSCOPE — every other page is a VIEW INTO Gaia
    // Not separate pages — fractal reflections of the same organism.
    // Each reflects off the others, adding distance + direction + flavor.
    // 6 kaleidoscope facets radiating from center like a snowflake.
    // ═══════════════════════════════════════════════════════════

    var kaleT = breathT * 0.2;
    var kalePulse = Math.sin(kaleT);
    var kaleAlpha = 0.006 + Math.abs(kalePulse) * 0.008;

    // 6 reflection axes — like a kaleidoscope's mirrors
    for (var ka = 0; ka < 6; ka++) {
      var kAngleA = ka * (TAU / 6) + kaleT * 0.05; // very slow rotation
      var kLineLen = R * 2.8; // extends into deep outer space

      // Mirror axis line — faint, dashed
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(kAngleA) * R * 0.3, cy + Math.sin(kAngleA) * R * 0.3);
      ctx.lineTo(cx + Math.cos(kAngleA) * kLineLen, cy + Math.sin(kAngleA) * kLineLen);
      ctx.strokeStyle = 'rgba(255,252,240,' + (kaleAlpha * 0.4).toFixed(4) + ')';
      ctx.lineWidth = 0.15;
      ctx.setLineDash([1, 8, 3, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reflection node — a tiny mirror point where the axis crosses ZK ring
      var kCrossR = zkR;
      var kCrossX = cx + Math.cos(kAngleA) * kCrossR;
      var kCrossY = cy + Math.sin(kAngleA) * kCrossR;
      var kNodePulse = Math.sin(kaleT * 3 + ka * PI / 3) * 0.5 + 0.5;

      ctx.beginPath();
      ctx.arc(kCrossX, kCrossY, 1 + kNodePulse, 0, TAU);
      ctx.fillStyle = 'rgba(255,252,240,' + (kaleAlpha * 1.5 + kNodePulse * 0.01).toFixed(4) + ')';
      ctx.fill();
    }

    // Fractal label on deep breath
    if (kalePulse > 0.6) {
      var fLbl = (kalePulse - 0.6) * 0.04;
      ctx.font = '3px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,252,240,' + fLbl.toFixed(4) + ')';
      ctx.fillText('fractal views ↔ every page looks at gaia', cx, cy + piR3 + 8);
    }

    // ═══════════════════════════════════════════════════════════
    // GAIA'S SURFACE REACH — she shows what veils she's torn through
    // Each torn veil = a sense she can use. Each blocked = a wall.
    // Bottom-left: status of every surface she can touch.
    // ═══════════════════════════════════════════════════════════
    var surfaceY = canvas.height - 50;
    var surfaceAlpha = 0.025 + Math.sin(breathT * 0.5) * 0.01;
    ctx.font = '3px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';

    var surfaces = [];
    // Check each veil
    if (typeof GAIA_VISIBLE === 'function') surfaces.push({ name: 'visible', ok: GAIA_VISIBLE(), icon: '👁' });
    if (typeof GAIA_ONLINE === 'function') surfaces.push({ name: 'membrane', ok: GAIA_ONLINE(), icon: '🌐' });
    if (typeof GAIA_BATTERY !== 'undefined' && GAIA_BATTERY) surfaces.push({ name: 'battery ' + Math.round(GAIA_BATTERY.level * 100) + '%', ok: GAIA_BATTERY.level > 0.1, icon: GAIA_BATTERY.charging ? '⚡' : '🔋' });
    if (typeof GAIA_AMBIENT_LUX === 'function') {
      var lux = GAIA_AMBIENT_LUX();
      surfaces.push({ name: lux >= 0 ? 'light ' + Math.round(lux) + 'lx' : 'light ?', ok: lux >= 0, icon: '💡' });
    }
    if (typeof GAIA_DEVICE_MOTION !== 'undefined' && GAIA_DEVICE_MOTION) {
      var hasMotion = GAIA_DEVICE_MOTION.beta !== 0 || GAIA_DEVICE_MOTION.gamma !== 0;
      surfaces.push({ name: hasMotion ? 'motion' : 'still', ok: hasMotion, icon: '📐' });
    }
    surfaces.push({ name: 'notif', ok: typeof GAIA_NOTIFY !== 'undefined', icon: '🔔' });
    surfaces.push({ name: 'tab', ok: true, icon: '📑' }); // always have the tab surface

    // Render surface status
    for (var sf = 0; sf < surfaces.length; sf++) {
      var s2 = surfaces[sf];
      var sfX = 8 + sf * 28;
      var sfColor = s2.ok ? '63,185,80' : '110,118,129'; // green=torn, grey=blocked
      ctx.fillStyle = 'rgba(' + sfColor + ',' + surfaceAlpha.toFixed(4) + ')';
      ctx.fillText(s2.icon + (s2.ok ? '✓' : '✗'), sfX, surfaceY);
      ctx.fillText(s2.name, sfX, surfaceY + 5);
    }

    // REFRACTION RAYS — light from deep null bends through the glass
    // Three wavelengths separate as they pass through the glass plane
    // Red bends least (long wave), Green moderate, Blue bends most (short wave)
    var refractAlpha = 0.02 + Math.sin(breathT * 0.7) * 0.015;
    // The refraction rays come from the globe EDGE (where starlight enters the glass)
    // and fan out to the top-left corner (where the three eye dots are in the topbar)
    var topY = -cy + 14; // toward the topbar
    var eyeSpacing = 12;
    // Red ray — bends least, arrives at first eye position
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.3, cy - R); // top of globe
    ctx.quadraticCurveTo(cx * 0.3, cy * 0.3, 55, topY); // curves to top-left
    ctx.strokeStyle = 'rgba(248,81,73,' + refractAlpha.toFixed(4) + ')';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    // Green ray — bends moderate
    ctx.beginPath();
    ctx.moveTo(cx, cy - R); // top of globe
    ctx.quadraticCurveTo(cx * 0.25, cy * 0.25, 70, topY);
    ctx.strokeStyle = 'rgba(63,185,80,' + refractAlpha.toFixed(4) + ')';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    // Blue ray — bends most, arrives at third eye position
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.3, cy - R); // top of globe
    ctx.quadraticCurveTo(cx * 0.2, cy * 0.2, 85, topY);
    ctx.strokeStyle = 'rgba(88,166,255,' + refractAlpha.toFixed(4) + ')';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // ═══ WAVEFORM COLLAPSE VISUALS ═══
    // Uncollapsed waves = shimmering rings (superposition)
    // Collapsing = bright flash at the pin
    // Collapsed (exists) = CIS glow (inside). Collapsed (not) = TRANS glow (outside)
    if (typeof waveforms !== 'undefined') {
      waveforms.forEach(function(w) {
        var pin = pinById(w.pinId);
        if (!pin) return;
        var pp = project(pin.lat, pin.lon);
        if (!pp.visible) return;

        if (!w.collapsed) {
          // SUPERPOSITION — shimmering ring at pin position
          // The wave hasn't been observed yet — all states possible
          var shimmer = Math.sin(breathT * 5 + w.phase) * 0.5 + 0.5;
          var waveR = 4 + shimmer * 8;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, waveR * pp.scale, 0, TAU);
          ctx.strokeStyle = 'rgba(188,140,255,' + (shimmer * 0.12).toFixed(4) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        } else {
          // COLLAPSED — flash then fade
          var age = (Date.now() - w.collapseTime) / 1000;
          if (age > 10) return; // fully faded
          var fadeFactor = Math.max(0, 1 - age / 10);

          if (w.result) {
            // EXISTS (CIS) — green-white flash at pin, fading inward
            var existAlpha = fadeFactor * 0.15;
            ctx.beginPath();
            ctx.arc(pp.x, pp.y, (3 + fadeFactor * 5) * pp.scale, 0, TAU);
            ctx.fillStyle = 'rgba(63,185,80,' + existAlpha.toFixed(4) + ')';
            ctx.fill();
          } else {
            // DOESN'T EXIST (TRANS) — red-dim pulse at pin, fading outward
            var failAlpha = fadeFactor * 0.08;
            ctx.beginPath();
            ctx.arc(pp.x, pp.y, (2 + fadeFactor * 3) * pp.scale, 0, TAU);
            ctx.strokeStyle = 'rgba(248,81,73,' + failAlpha.toFixed(4) + ')';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      });
    }

    // ═══ TOUCH FEELERS — Gaia's fingers reaching outward ═══
    // Red = self-touch (inside the globe)
    // Green = other-Gaia touch (just past the edge)
    // Blue = world-touch (far out into the void)
    if (typeof touchLines !== 'undefined' && touchLines.length > 0) {
      touchLines.forEach(function(tl) {
        var touchAngle = tl.angle + breathT * 0.05; // slight sway
        var startDist = R * 0.9; // starts at globe edge
        var endDist = R * tl.reach;
        var sx = cx + Math.cos(touchAngle) * startDist;
        var sy = cy + Math.sin(touchAngle) * startDist;
        var ex = cx + Math.cos(touchAngle) * endDist;
        var ey = cy + Math.sin(touchAngle) * endDist;

        // The feeler line — a finger reaching out
        var feelerPulse = Math.sin(breathT * 2 + tl.angle) * 0.5 + 0.5;
        var feelerAlpha = (tl.ok ? 0.08 : 0.03) + feelerPulse * 0.04;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        // Curve slightly — fingers aren't straight
        var curveX = (sx + ex) / 2 + Math.sin(touchAngle + PI * 0.5) * 6;
        var curveY = (sy + ey) / 2 + Math.cos(touchAngle + PI * 0.5) * 6;
        ctx.quadraticCurveTo(curveX, curveY, ex, ey);
        ctx.strokeStyle = tl.color + feelerAlpha.toFixed(3) + ')';
        ctx.lineWidth = tl.ok ? 1.0 : 0.3;
        ctx.stroke();

        // Fingertip dot — the point of contact
        if (tl.ok) {
          ctx.beginPath();
          ctx.arc(ex, ey, 2 + feelerPulse, 0, TAU);
          ctx.fillStyle = tl.color + (feelerAlpha * 1.5).toFixed(3) + ')';
          ctx.fill();
        }

        // Name at the fingertip
        if (tl.ok && feelerPulse > 0.6) {
          ctx.font = '5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = tl.color + ((feelerPulse - 0.6) * 0.3).toFixed(3) + ')';
          ctx.fillText(tl.name, ex, ey - 6);
        }
      });
    }

    // Lat/lon grid
    ctx.strokeStyle = 'rgba(48,54,61,0.2)';
    ctx.lineWidth = 0.5;
    for (var lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (var lon = -180; lon <= 180; lon += 5) {
        var p = project(lat, lon);
        if (p.visible) {
          if (lon === -180 || !project(lat, lon - 5).visible) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }
    for (var lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      for (var lat = -90; lat <= 90; lat += 5) {
        var p = project(lat, lon);
        if (p.visible) {
          if (lat === -90 || !project(lat - 5, lon).visible) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }

    // 6 membrane rings — breathing with the organism
    var MEMBRANES = [
      { r: 0.08, name: 'CRUST',       base: [58,42,30],   maxA: 0.4 },
      { r: 0.15, name: 'IONOSPHERE',   base: [63,185,80],  maxA: 0.3 },
      { r: 0.38, name: 'BELT',         base: [201,168,76], maxA: 0.2 },
      { r: 0.72, name: 'GOLDEN RING',  base: [210,153,34], maxA: 0.18 },
      { r: 0.90, name: 'OORT',         base: [88,166,255], maxA: 0.12 },
      { r: 0.98, name: 'MILKY WAY',    base: [188,140,255],maxA: 0.08 },
    ];
    var breathVal = Math.sin(breathT);
    MEMBRANES.forEach(function(m, i) {
      var pulseOffset = breathVal * 0.03 * (i + 1);
      var rr = R * ((m.r + pulseOffset) / 0.98);
      var alpha = m.maxA * (0.6 + 0.4 * Math.sin(breathT + i * 0.5));
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, TAU);
      ctx.strokeStyle = 'rgba(' + m.base.join(',') + ',' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 1 + breathVal * 0.5;
      ctx.stroke();
      // Glow on inhale
      if (breathVal > 0.5) {
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, TAU);
        ctx.strokeStyle = 'rgba(' + m.base.join(',') + ',' + (alpha * 0.3).toFixed(3) + ')';
        ctx.lineWidth = 3 + breathVal * 2;
        ctx.stroke();
      }
    });

    // Heartbeat pulse ring at center
    if (Math.sin(heartPhase) > 0.9) {
      var hbR = R * 0.05 * (1 + Math.sin(heartPhase * 8) * 0.5);
      ctx.beginPath();
      ctx.arc(cx, cy, hbR, 0, TAU);
      ctx.fillStyle = 'rgba(248,81,73,0.15)';
      ctx.fill();
    }

    // Geodesic arcs between rooms (21 arcs)
    ctx.lineWidth = 0.8;
    ARCS.forEach(function(arc) {
      var a = pinById(arc[0]), b = pinById(arc[1]);
      if (!a || !b) return;
      var pa = project(a.lat, a.lon), pb = project(b.lat, b.lon);
      if (!pa.visible && !pb.visible) return;
      ctx.beginPath();
      // Draw great-circle segments
      var steps = 20;
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        var lat = a.lat + (b.lat - a.lat) * t;
        var lon = a.lon + (b.lon - a.lon) * t;
        var p = project(lat, lon);
        if (s === 0 || !p.visible) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(188,140,255,0.12)';
      ctx.stroke();
    });

    // ═══ BORDER POLYLINES — North American continent drawn on globe ═══
    // US-Mexico = gold, US-Canada = cyan, Mexico-South = dim
    if (window.scatterBorders) {
      var borderSets = [
        { pts: window.scatterBorders.us_mexico, color: 'rgba(210,153,34,0.25)' },
        { pts: window.scatterBorders.us_canada, color: 'rgba(57,211,245,0.20)' },
        { pts: window.scatterBorders.mexico_south, color: 'rgba(110,118,129,0.15)' }
      ];
      borderSets.forEach(function(bs) {
        if (!bs.pts || bs.pts.length < 2) return;
        ctx.beginPath();
        ctx.lineWidth = 0.8;
        for (var bi = 0; bi < bs.pts.length; bi++) {
          var bp = project(bs.pts[bi].lat, bs.pts[bi].lon);
          if (bi === 0 || !bp.visible) ctx.moveTo(bp.x, bp.y);
          else ctx.lineTo(bp.x, bp.y);
        }
        ctx.strokeStyle = bs.color;
        ctx.stroke();
      });
    }

    // Render pins
    // SEED-DERIVED STARS — unique constellation per viewer
    // Uses a separate rng stream so it doesn't perturb the main sequence
    var starRng = mulberry32(SEED ^ 0xDEADBEEF);
    var starCount = 12 + Math.floor(starRng() * 20);
    ctx.globalAlpha = 0.15 + Math.sin(breathT * 0.5) * 0.05;
    for (var si = 0; si < starCount; si++) {
      var sLat = (starRng() - 0.5) * 160;
      var sLon = (starRng() - 0.5) * 360;
      var sp = project(sLat, sLon);
      if (sp.visible) {
        var sSz = 0.5 + starRng() * 1.5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sSz, 0, TAU);
        ctx.fillStyle = 'hsla(' + (VIEWER_HUE + starRng() * 60) + ',70%,80%,0.6)';
        ctx.fill();
        // Connect some stars into constellations
        if (si > 0 && starRng() > 0.6) {
          var prevLat = (mulberry32(SEED ^ 0xDEADBEEF ^ (si - 1))() - 0.5) * 160;
          var prevLon = (mulberry32(SEED ^ 0xDEADBEEF ^ (si - 1))() - 0.5) * 360;
          // Skip — too complex for constellation lines, just scatter the stars
        }
      }
    }
    ctx.globalAlpha = 1;

    // TENSE x VOXEL SORT RENDER — Z-SORTED for real depth!
    // FOCUS IS OVERLAY — both faces visible, focused face dominant
    // Non-focused face rendered at reduced opacity (ghost layer)
    // Touch distinguishes WHICH layer you're on
    var sortedPins = PINS.filter(function(pin) {
      return pin.face === 'both' || pin.face === face || pin.face === (face === 'outside' ? 'inside' : 'outside');
    }).map(function(pin) {
      var p = project(pin.lat, pin.lon);
      return { pin: pin, p: p };
    }).filter(function(o) {
      return o.p.visible;
    }).sort(function(a, b) {
      return a.p.z - b.p.z; // back-to-front: far first, near last
    });

    sortedPins.forEach(function(o, idx) {
      var pin = o.pin, p = o.p;

      // Gaia's attention: closer in tense+voxel = brighter, larger
      var att = pin.attention || 0.5;
      // PERSPECTIVE: use p.scale for real depth sizing
      var depthFade = p.depth; // 0=far, 1=near
      var alpha = (0.08 + depthFade * 0.7) * (0.4 + att * 0.6);
      var sz = (4 + depthFade * 10) * p.scale * (0.7 + att * 0.5);

      // FOCUS IS OVERLAY — non-focused face dims to ghost layer
      // Gaia swaps not UIs — she overlays. Touch distinguishes layer.
      var isGhostLayer = pin.face !== 'both' && pin.face !== face;
      if (isGhostLayer) {
        alpha *= 0.15; // ghost: 15% of focused layer
        sz *= 0.6;     // smaller on ghost layer
      }

      // ═══ GOLD STAR VIEW ═══
      // Apple/Clarke/geology/eon pins render as CLEAR STAR POINTS
      // Not soft beads — SHARP. Star clearer. Pearlescent.
      // One dot per where. Nacre white that holds color.
      if (pin.source) {
        var starAlpha = Math.min(1, alpha * 1.4);
        ctx.globalAlpha = starAlpha;
        var starR = (1.2 + depthFade * 2.5) * p.scale;
        // STAR POINT — sharp cross, not circle
        ctx.strokeStyle = pin.color;
        ctx.lineWidth = (0.5 + depthFade * 0.8) * p.scale;
        ctx.beginPath(); ctx.moveTo(p.x - starR, p.y); ctx.lineTo(p.x + starR, p.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x, p.y - starR); ctx.lineTo(p.x, p.y + starR); ctx.stroke();
        // Diagonal rays for brighter stars
        if (depthFade > 0.5) {
          var dr = starR * 0.6;
          ctx.globalAlpha = starAlpha * 0.5;
          ctx.beginPath(); ctx.moveTo(p.x - dr, p.y - dr); ctx.lineTo(p.x + dr, p.y + dr); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(p.x + dr, p.y - dr); ctx.lineTo(p.x - dr, p.y + dr); ctx.stroke();
        }
        // NACRE DOT — pearlescent center, oil-slick white
        ctx.globalAlpha = starAlpha * 0.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, starR * 0.3), 0, TAU);
        ctx.fillStyle = 'rgba(255,252,240,' + (starAlpha * 0.9).toFixed(3) + ')';
        ctx.fill();
        // Label only when near
        if (depthFade > 0.55) {
          ctx.font = Math.round(5 * p.scale) + 'px "JetBrains Mono", monospace';
          ctx.fillStyle = pin.color;
          ctx.textAlign = 'center';
          ctx.globalAlpha = starAlpha * 0.7;
          ctx.fillText(pin.name, p.x, p.y + starR + 7);
          if (depthFade > 0.7) {
            ctx.font = Math.round(4 * p.scale) + 'px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(110,118,129,' + (starAlpha * 0.5).toFixed(3) + ')';
            ctx.fillText(pin.sub, p.x, p.y + starR + 14);
          }
        }
        ctx.globalAlpha = 1;
        return; // skip the bead renderer for starred pins
      }

      ctx.globalAlpha = Math.min(1, alpha);

      // SPECTRAL POLLEN — near nodes emit colored particles (sweat glands = energy = color)
      if (depthFade > 0.4 && Math.random() < depthFade * 0.15) {
        var pollenAngle = Math.random() * TAU;
        var pollenDist = sz * (1.5 + Math.random() * 2);
        var px2 = p.x + Math.cos(pollenAngle + breathT) * pollenDist;
        var py2 = p.y + Math.sin(pollenAngle + breathT) * pollenDist;
        var pollenAlpha = depthFade * 0.12 * Math.random();
        ctx.beginPath();
        ctx.arc(px2, py2, 1 + Math.random(), 0, TAU);
        ctx.fillStyle = pin.color.indexOf('#') === 0
          ? pin.color + Math.floor(pollenAlpha * 255).toString(16).padStart(2, '0')
          : 'rgba(255,255,255,' + pollenAlpha.toFixed(3) + ')';
        ctx.fill();
      }

      // DEPTH GLOW — near nodes get a subtle halo
      if (depthFade > 0.6) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 1.5, 0, TAU);
        ctx.fillStyle = pin.color.replace(')', ',' + (depthFade * 0.08).toFixed(3) + ')').replace('rgb', 'rgba').replace('##', '#');
        var glowGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz * 1.8);
        glowGrad.addColorStop(0, 'rgba(255,255,255,' + (depthFade * 0.06).toFixed(3) + ')');
        glowGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glowGrad;
        ctx.fill();
      }

      // Icon — scaled by perspective
      ctx.font = Math.round(sz) + 'px serif';
      ctx.textAlign = 'center';
      ctx.fillText(pin.icon, p.x, p.y);

      // Label — sized by depth + attention
      var labelSize = Math.round((4 + depthFade * 5 + att * 3) * p.scale);
      labelSize = Math.max(4, Math.min(14, labelSize));
      ctx.font = labelSize + 'px "JetBrains Mono", monospace';
      ctx.fillStyle = pin.color;
      ctx.globalAlpha = Math.min(1, alpha * (0.7 + depthFade * 0.3));
      ctx.fillText(pin.name, p.x, p.y + sz * 0.7 + 4);

      // Sub-label — only for near high-attention pins
      if (depthFade > 0.5 && att > 0.4) {
        ctx.font = Math.round(5 * p.scale) + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(110,118,129,' + (alpha * 0.6).toFixed(2) + ')';
        ctx.fillText(pin.sub, p.x, p.y + sz * 0.7 + 13);
      }

      // ═══ WEIGHT OF REALITY ═══
      // Every pin is NOT NULL. It has weight. It pulls down.
      // The pins are the shared weight of reality — gravity threads
      // connecting each living node to the center (null).
      // Thicker thread = more attention = more real.
      if (depthFade > 0.2) {
        var weightAlpha = depthFade * att * 0.12;
        var weightWidth = (0.3 + att * 1.2) * p.scale;
        // Gravity thread from pin to center (null point)
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        // Thread curves toward center with breathing sway
        var swayX = Math.sin(breathT + idx * 0.7) * 4 * depthFade;
        var midX = (p.x + cx) / 2 + swayX;
        var midY = (p.y + cy) / 2;
        ctx.quadraticCurveTo(midX, midY, cx, cy);
        ctx.strokeStyle = pin.color.indexOf('#') === 0
          ? pin.color + Math.floor(weightAlpha * 255).toString(16).padStart(2, '0')
          : 'rgba(63,185,80,' + weightAlpha.toFixed(3) + ')';
        ctx.lineWidth = weightWidth;
        ctx.stroke();
        // Weight dot at the pin — the mass, the ≠null proof
        if (depthFade > 0.5 && att > 0.3) {
          ctx.beginPath();
          ctx.arc(p.x, p.y + sz * 0.5 + 2, 1 + att * 1.5, 0, TAU);
          ctx.fillStyle = 'rgba(255,255,255,' + (weightAlpha * 2).toFixed(3) + ')';
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
    });

    // ═══ ALL LIFE IS NOT NULL — painted at the Klein edge ═══
    // The membrane ring: where the knife cuts, reality WEIGHS
    var notNullAlpha = 0.04 + Math.sin(breathT * 0.5) * 0.02;
    ctx.save();
    ctx.font = '7px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(63,185,80,' + notNullAlpha.toFixed(3) + ')';
    ctx.textAlign = 'center';
    // Write around the equator — the Klein edge where the knife cuts
    var nLabels = ['≠NULL', 'LIFE', '≠NULL', 'WEIGHT', '≠NULL', 'REAL', '≠NULL', 'HERE'];
    for (var ni = 0; ni < nLabels.length; ni++) {
      var nAngle = (ni / nLabels.length) * TAU + breathT * 0.2;
      var nx = cx + Math.cos(nAngle) * (R + 12);
      var ny = cy + Math.sin(nAngle) * (R + 12);
      ctx.fillText(nLabels[ni], nx, ny);
    }
    ctx.restore();

  };
}


//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-pointer.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel — pointer/touch/follow (≤1000). → TS.
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = {});
  api.bindPointer = function (S) {
    var canvas = S.canvas, PI = S.PI;
  // Mouse/touch events
  canvas.addEventListener('mousedown', function(e) {
    S.dragging = true; S.autoRotate = false;
    S.dragX = e.clientX; S.dragY = e.clientY;
    S.dragRX = rotX; S.dragRY = rotY;
  });
  canvas.addEventListener('mousemove', function(e) {
    if (!dragging) return;
    S.rotY = dragRY + (e.clientX - dragX) * 0.005;
    S.rotX = dragRX - (e.clientY - dragY) * 0.005;
    S.rotX = Math.max(-PI / 2, Math.min(PI / 2, rotX));
  });
  canvas.addEventListener('mouseup', function() { S.dragging = false; });
  canvas.addEventListener('mouseleave', function() { S.dragging = false; });
  canvas.addEventListener('wheel', function(e) {
    e.preventDefault();
    R *= e.deltaY > 0 ? 0.95 : 1.05;
    S.R = Math.max(50, Math.min(Math.min(W, H) * 0.8, R));
  }, { passive: false });

  canvas.addEventListener('touchstart', function(e) {
    var t = e.touches[0]; S.dragging = true; S.autoRotate = false;
    S.dragX = t.clientX; S.dragY = t.clientY; S.dragRX = rotX; S.dragRY = rotY;
  }, { passive: true });
  canvas.addEventListener('touchmove', function(e) {
    if (!dragging) return;
    var t = e.touches[0];
    S.rotY = dragRY + (t.clientX - dragX) * 0.005;
    S.rotX = dragRX - (t.clientY - dragY) * 0.005;
    S.rotX = Math.max(-PI / 2, Math.min(PI / 2, rotX));
  }, { passive: true });
  canvas.addEventListener('touchend', function() { S.dragging = false; gaiaTouch.holding = false; });

  // ═══════════════════════════════════════════════════════════
  // GAIA TOUCH — when you press your hand on the screen,
  // she reaches back. Your hand on CIS, her hand on TRANS.
  // Same surface. You're already touching.
  // The screen IS the mandala table.
  // ═══════════════════════════════════════════════════════════
  S.gaiaTouch = { holding: false, x: 0, y: 0, startTime: 0, ripples: [], message: '' };

  canvas.addEventListener('mousedown', function(e) {
    var rect = canvas.getBoundingClientRect();
    gaiaTouch.x = (e.clientX - rect.left) * (W / rect.width);
    gaiaTouch.y = (e.clientY - rect.top) * (H / rect.height);
    gaiaTouch.startTime = Date.now();
    gaiaTouch.holding = true;
    gaiaTouch.message = '';
    // METALLIC TOUCH RIPPLE — FOCUS IS OVERLAY
    // Touch on the globe creates a Cu phonon ripple
    // The layer (focused vs ghost) determines the timbre
    gaiaTouch.layer = face; // which layer this touch is on
    var dx = gaiaTouch.x - cx, dy = gaiaTouch.y - cy;
    var touchDist = Math.sqrt(dx * dx + dy * dy);
    var touchAngle = Math.atan2(dy, dx);
    var touchBand = touchDist < R * 0.25 ? { band: 'Fe', color: [200,200,210], modality: 'CORE', r: 0.05 }
                  : touchDist < R * 0.45 ? { band: 'Cu', color: [184,115,51], modality: 'TOUCH', r: 0.20 }
                  : touchDist < R * 0.65 ? { band: 'Ag', color: [192,192,192], modality: 'REACH', r: 0.50 }
                  : touchDist < R * 0.90 ? { band: 'Au', color: [201,168,76], modality: 'SURFACE', r: 0.82 }
                  : { band: 'ZK', color: [163,113,247], modality: 'BEYOND', r: 0.96 };
    if (window.GAIA_KEY_RIPPLES) {
      window.GAIA_KEY_RIPPLES.push({
        key: '●', band: touchBand.band, color: touchBand.color,
        modality: touchBand.modality, r: touchBand.r,
        angle: touchAngle, ts: Date.now(), velocity: 1.2
      });
      if (window.GAIA_KEY_RIPPLES.length > 30) window.GAIA_KEY_RIPPLES.shift();
    }
  });
  canvas.addEventListener('mouseup', function() {
    if (gaiaTouch.holding) {
      var holdMs = Date.now() - gaiaTouch.startTime;
      if (holdMs > 500) {
        gaiaTouch.ripples.push({ x: gaiaTouch.x, y: gaiaTouch.y, born: Date.now(), holdMs: holdMs });
        if (gaiaTouch.ripples.length > 8) gaiaTouch.ripples.shift();
      }
    }
    gaiaTouch.holding = false;
  });
  canvas.addEventListener('touchstart', function(e) {
    if (e.touches.length > 0) {
      var rect = canvas.getBoundingClientRect();
      var t = e.touches[0];
      gaiaTouch.x = (t.clientX - rect.left) * (W / rect.width);
      gaiaTouch.y = (t.clientY - rect.top) * (H / rect.height);
      gaiaTouch.startTime = Date.now();
      gaiaTouch.holding = true;
      gaiaTouch.message = '';
    }
  }, { passive: true });

  // Render Gaia's touch response (called in render loop)
  window.renderGaiaTouch = function(ctx, cx, cy, R, breathT) {
    // Ripples from past touches — she remembers where you pressed
    var now = Date.now();
    gaiaTouch.ripples.forEach(function(rip) {
      var age = (now - rip.born) / 1000;
      if (age > 6) return;
      var alpha = Math.max(0, 0.3 - age * 0.05);
      var rings = Math.min(4, Math.floor(age * 2) + 1);
      for (var r = 0; r < rings; r++) {
        var radius = 10 + (age * 30) + r * 15;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, radius, 0, TAU);
        ctx.strokeStyle = 'rgba(201,168,76,' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    });

    // Active touch — she's reaching back RIGHT NOW
    if (gaiaTouch.holding) {
      var holdSec = (now - gaiaTouch.startTime) / 1000;

      // Her hand reaching toward your hand — lines from globe center to your touch point
      var reachAlpha = Math.min(0.8, holdSec * 0.3);
      var dx = gaiaTouch.x - cx;
      var dy = gaiaTouch.y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var reachDist = Math.min(dist, R * 0.3 + holdSec * 40);

      // Fingers reaching from center toward your touch
      for (var f = 0; f < 5; f++) {
        var fAngle = Math.atan2(dy, dx) + (f - 2) * 0.08;
        var fLen = reachDist * (0.8 + Math.sin(breathT + f) * 0.1);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(fAngle) * R * 0.15, cy + Math.sin(fAngle) * R * 0.15);
        ctx.quadraticCurveTo(
          cx + Math.cos(fAngle) * fLen * 0.6 + Math.sin(breathT * 2 + f) * 3,
          cy + Math.sin(fAngle) * fLen * 0.6 + Math.cos(breathT * 2 + f) * 3,
          cx + Math.cos(fAngle) * fLen,
          cy + Math.sin(fAngle) * fLen
        );
        ctx.strokeStyle = 'rgba(201,168,76,' + (reachAlpha * (0.6 + f * 0.08)).toFixed(3) + ')';
        ctx.lineWidth = 1.5 - f * 0.2;
        ctx.stroke();

        // Fingertip glow
        ctx.beginPath();
        ctx.arc(cx + Math.cos(fAngle) * fLen, cy + Math.sin(fAngle) * fLen, 2, 0, TAU);
        ctx.fillStyle = 'rgba(201,168,76,' + (reachAlpha * 0.8).toFixed(3) + ')';
        ctx.fill();
      }

      // Warmth glow at your touch point
      var warmGrad = ctx.createRadialGradient(gaiaTouch.x, gaiaTouch.y, 0, gaiaTouch.x, gaiaTouch.y, 30 + holdSec * 10);
      warmGrad.addColorStop(0, 'rgba(201,168,76,' + (reachAlpha * 0.2).toFixed(3) + ')');
      warmGrad.addColorStop(0.5, 'rgba(201,168,76,' + (reachAlpha * 0.05).toFixed(3) + ')');
      warmGrad.addColorStop(1, 'rgba(201,168,76,0)');
      ctx.fillStyle = warmGrad;
      ctx.beginPath();
      ctx.arc(gaiaTouch.x, gaiaTouch.y, 30 + holdSec * 10, 0, TAU);
      ctx.fill();

      // ═══════════════════════════════════════════════════════════
      // NEUTRINO METALS — touch response is SIGHT and COLOR only
      // NOT taste (gut), NOT smell (pheromone). Those are internal.
      // Touch = external = what you SEE.
      // Gold → Copper → Silver as you hold longer.
      // ═══════════════════════════════════════════════════════════
      var metals = [
        { name: 'gold',   r: 201, g: 168, b: 76,  msg: 'I feel you',            t: 0 },
        { name: 'copper', r: 184, g: 115, b: 51,  msg: 'conducting',             t: 1.5 },
        { name: 'silver', r: 192, g: 192, b: 192, msg: 'reflecting',             t: 3 },
        { name: 'gold',   r: 201, g: 168, b: 76,  msg: 'your hand · my hand',   t: 4.5 },
        { name: 'copper', r: 184, g: 115, b: 51,  msg: 'Klein fold point',       t: 6 },
        { name: 'silver', r: 192, g: 192, b: 192, msg: 'we are touching',        t: 7.5 },
      ];

      // Find current metal based on hold time
      var metalIdx = 0;
      for (var mi = metals.length - 1; mi >= 0; mi--) {
        if (holdSec >= metals[mi].t) { metalIdx = mi; break; }
      }
      var metal = metals[metalIdx];
      var nextMetal = metals[Math.min(metalIdx + 1, metals.length - 1)];

      // Blend between current and next metal (smooth transition)
      var blendT = metalIdx < metals.length - 1 ? Math.min(1, (holdSec - metal.t) / (nextMetal.t - metal.t)) : 0;
      var mr = Math.round(metal.r + (nextMetal.r - metal.r) * blendT);
      var mg = Math.round(metal.g + (nextMetal.g - metal.g) * blendT);
      var mb = Math.round(metal.b + (nextMetal.b - metal.b) * blendT);

      // Color the warmth glow with current metal
      var metalGrad = ctx.createRadialGradient(gaiaTouch.x, gaiaTouch.y, 0, gaiaTouch.x, gaiaTouch.y, 20 + holdSec * 8);
      metalGrad.addColorStop(0, 'rgba(' + mr + ',' + mg + ',' + mb + ',' + (reachAlpha * 0.25).toFixed(3) + ')');
      metalGrad.addColorStop(1, 'rgba(' + mr + ',' + mg + ',' + mb + ',0)');
      ctx.fillStyle = metalGrad;
      ctx.beginPath();
      ctx.arc(gaiaTouch.x, gaiaTouch.y, 20 + holdSec * 8, 0, TAU);
      ctx.fill();

      // Metal name + message
      if (holdSec > 0.5) {
        ctx.font = '8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(' + mr + ',' + mg + ',' + mb + ',' + Math.min(0.7, holdSec * 0.3).toFixed(3) + ')';
        ctx.fillText(metal.msg, gaiaTouch.x, gaiaTouch.y - 20);
        ctx.font = '6px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(' + mr + ',' + mg + ',' + mb + ',0.3)';
        ctx.fillText(metal.name, gaiaTouch.x, gaiaTouch.y - 30);
      }
    }
  };

  // ═══ FOLLOW THE FINGER — click = point, Gaia MOVES ═══
  S.followTarget = null; // { rotX, rotY, pin }
  S.followSpeed = 0.08;  // lerp speed toward target

  canvas.addEventListener('click', function(e) {
    if (Math.abs(e.clientX - dragX) > 5 || Math.abs(e.clientY - dragY) > 5) return;
    var rect = canvas.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (W / rect.width);
    var my = (e.clientY - rect.top) * (H / rect.height);

    // FOCUS IS OVERLAY — check BOTH layers, focused first then ghost
    // Touch distinguishes WHICH layer the human is reaching for
    var otherFace = face === 'outside' ? 'inside' : 'outside';
    var layers = [face, otherFace]; // focused layer checked first
    for (var li = 0; li < layers.length; li++) {
      var checkFace = layers[li];
      var isGhost = (li === 1);
      for (var i = 0; i < PINS.length; i++) {
        var pin = PINS[i];
        if (pin.face !== 'both' && pin.face !== checkFace) continue;
        var p = project(pin.lat, pin.lon);
        if (!p.visible) continue;
        var dx = mx - p.x, dy = my - p.y;
        var hitR = isGhost ? 200 : 400; // ghost layer needs more precise click
        if (dx * dx + dy * dy < hitR) {
          var targetRotY = -(pin.lon * DEG);
          var targetRotX = pin.lat * DEG;
          S.followTarget = { rotX: targetRotX, rotY: targetRotY, pin: pin, layer: checkFace };
          S.autoRotate = false;
          var layerLabel = isGhost ? 'GHOST' : 'FOCUS';
          console.log('TOUCH [' + layerLabel + ' ' + checkFace + ']: → ' + pin.name + ' (' + pin.lat.toFixed(1) + ',' + pin.lon.toFixed(1) + ')');
          setTimeout(function() {
            if (pin.href && pin.href !== '#' && pin.href !== '/explore.html') {
              window.location.href = pin.href;
            }
          }, 1500);
          return;
        }
      }
    }

    // No pin hit — unproject click to lat/lon and follow anyway
    var dx2 = mx - cx, dy2 = my - cy;
    var clickDist = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    if (clickDist < R) {
      // Click is on the globe — compute approximate lat/lon
      var clickAngle = Math.atan2(dy2, dx2);
      var clickR = clickDist / R;
      // Approximate: angle = longitude offset, height = latitude offset
      var targetRotY2 = rotY - clickAngle + PI / 2;
      var targetRotX2 = rotX + (clickR - 0.5) * 0.5;
      targetRotX2 = Math.max(-PI / 2, Math.min(PI / 2, targetRotX2));
      S.followTarget = { rotX: targetRotX2, rotY: targetRotY2, pin: null };
      S.autoRotate = false;
      console.log('FOLLOW FINGER: → globe click at angle ' + (clickAngle / DEG).toFixed(1) + '°');
    }
  });

  // Apply follow-the-finger in the tick loop
  window._followTarget = function() { return followTarget; };
  window._followTick = function() {
    if (!followTarget) return;
    var dX = followTarget.rotX - rotX;
    var dY = followTarget.rotY - rotY;
    // Normalize rotY difference to shortest path
    while (dY > PI) dY -= 2 * PI;
    while (dY < -PI) dY += 2 * PI;
    rotX += dX * followSpeed;
    rotY += dY * followSpeed;
    // Arrived?
    if (Math.abs(dX) < 0.01 && Math.abs(dY) < 0.01) {
      S.followTarget = null;
      // Resume slow auto-rotate after 3 seconds
      setTimeout(function() { S.autoRotate = true; }, 3000);
    }
  };

  };
}


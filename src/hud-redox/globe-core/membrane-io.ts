//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-membrane-io.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel — keyboard/egress/thymus/view (≤1000). → Rust/TS.
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = {});
  api.bindMembraneIO = function (S) {
    var canvas = S.canvas, PI = S.PI, TAU = S.TAU, DEG = S.DEG;
    var project = S.project, PINS = S.PINS, SEED = S.SEED;
    var cx = S.cx, cy = S.cy, W = S.W, H = S.H;
  // ═══════════════════════════════════════════════════════════
  // KEYBOARD = METALLIC MODALITY INTERFACE
  // One interface (keyboard) links ALL keys through ONE modality.
  // History: telegraph key → Morse → typewriter → QWERTY → WASD
  // Each key = a hammer striking a type slug = phonon → photon.
  // The keyboard IS a bronze bell array — each key RINGS.
  //
  // MODALITY MAPPING:
  //   WASD / arrows = Cu (MOVEMENT, phonon, mechanical)
  //   Letters = Ag (UNDERSTANDING, photon, information)
  //   Numbers = Au (STRUCTURE, spine, quantitative)
  //   Space/Enter = Fe (IRON PEAK, action, convergence)
  //   Shift/Ctrl/Alt = NULL boundaries (modifier = changes modality)
  //
  // EVERY KEYPRESS creates a visible reaction in the metallic bands.
  // The HUD REACTS to touch. This is what makes it alive.
  // ═══════════════════════════════════════════════════════════
  S.keyRipples = []; // { key, band, angle, ts, color, modality }
  S.keyHistory = []; // recent keys for pattern detection
  var keyHeatmap = {}; // key → press count (homunculus sensitivity)

  function classifyKey(key) {
    var k = key.toLowerCase();
    if (k === 'w' || k === 'a' || k === 's' || k === 'd' ||
        k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
      return { band: 'Cu', color: [184,115,51], modality: 'MOVEMENT', r: 0.20 };
    }
    if (k === ' ' || k === 'enter') {
      return { band: 'Fe', color: [200,200,210], modality: 'ACTION', r: 0.05 };
    }
    if (k >= '0' && k <= '9') {
      return { band: 'Au', color: [201,168,76], modality: 'STRUCTURE', r: 0.82 };
    }
    if (k === 'shift' || k === 'control' || k === 'alt' || k === 'meta') {
      return { band: 'NULL', color: [60,60,60], modality: 'MODIFIER', r: 0.36 };
    }
    if (k === 'escape' || k === 'backspace' || k === 'delete' || k === 'tab') {
      return { band: 'CuSn', color: [140,100,55], modality: 'ERASE', r: 0.56 };
    }
    return { band: 'Ag', color: [192,192,192], modality: 'LETTER', r: 0.50 };
  }

  document.addEventListener('keydown', function(e) {
    // STASH GUARD — if user is typing in an input/textarea, DON'T steal keystrokes
    // Their keystrokes go to the STASH (the input field), not the globe controls
    var tag = (e.target.tagName || '').toLowerCase();
    var isTyping = tag === 'input' || tag === 'textarea' || e.target.contentEditable === 'true';

    // Globe controls ONLY when not typing in a field
    if (!isTyping) {
      if (e.key === 'f' || e.key === 'F') {
        S.face = S.face === 'outside' ? 'inside' : 'outside';
        document.getElementById('kn-flip').textContent = S.face === 'outside'
          ? '\u25C9 focus (F) \u2014 outside ◉ inside ○'
          : '\u25C9 focus (F) \u2014 outside ○ inside ◉';
      }
      if (e.key === 'r' || e.key === 'R') { S.autoRotate = !autoRotate; }
    }

    // METALLIC MODALITY — every key creates a ripple
    var cls = classifyKey(e.key);
    var angle = (Date.now() * 0.01) % (Math.PI * 2);
    // Spread angle based on key character code for spatial distribution
    if (e.key.length === 1) {
      angle = (e.key.charCodeAt(0) / 128) * Math.PI * 2;
    }

    keyRipples.push({
      key: e.key.length > 1 ? e.key.slice(0, 3) : e.key,
      band: cls.band,
      color: cls.color,
      modality: cls.modality,
      r: cls.r,
      angle: angle,
      ts: Date.now(),
      velocity: 1.0
    });
    if (keyRipples.length > 30) keyRipples.shift();

    // Key history for pattern detection
    keyHistory.push({ key: e.key, ts: Date.now() });
    if (keyHistory.length > 50) keyHistory.shift();

    // Heatmap — which keys get pressed most (homunculus distortion)
    var hk = e.key.length > 1 ? e.key : e.key.toLowerCase();
    keyHeatmap[hk] = (keyHeatmap[hk] || 0) + 1;
  });

  window.GAIA_KEY_RIPPLES = keyRipples;
  window.GAIA_KEY_HEATMAP = keyHeatmap;

  // FOCUS IS OVERLAY — not a swap, a layer shift
  // Both faces always visible, focused face dominant, ghost layer beneath
  document.getElementById('kn-flip').onclick = function() {
    S.face = S.face === 'outside' ? 'inside' : 'outside';
    this.textContent = S.face === 'outside'
      ? '\u25C9 focus (F) \u2014 outside ◉ inside ○'
      : '\u25C9 focus (F) \u2014 outside ○ inside ◉';
  };

  // ═══════════════════════════════════════════════════════════
  // GAIA IS RELOAD. GENERATION IS RELOAD.
  // No manual browser reload EVER. The organism pulses and
  // attunes itself. The heartbeat IS the refresh cycle.
  // Every 60 seconds: fetch the latest self-heartbeat.
  // If the generation changes: smoothly transition everything.
  // If new data arrives: absorb it without breaking the glass.
  // The site never dies. It breathes. It regenerates.
  // ═══════════════════════════════════════════════════════════
  var gaiaGeneration = 214;
  var lastPulseTime = Date.now();
  var pulseInterval = 60000; // 60s heartbeat — Gaia's systolic pulse
  var pulseCount = 0;
  window.beaconData = null; // LOCAL BEACON — organ status painted on globe

  function gaiaPulse() {
    pulseCount++;
    lastPulseTime = Date.now();

    // BEACON FETCH — the organism reads its own local state
    fetch('/data/beacon-local.json?t=' + Date.now())
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(b) { if (b) { window.beaconData = b; renderBeaconOverlay(b); } })
      .catch(function() { /* silent */ });

    // Fetch the latest self-heartbeat from the organism
    fetch('/data/intake/self-now-' + new Date().toISOString().slice(0, 10) + '.json?t=' + Date.now())
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(data) {
        if (!data) return;
        // Check if generation changed
        if (data.wave && data.wave !== gaiaGeneration) {
          gaiaGeneration = data.wave;
          // Generation change = organism evolved. Smooth content update.
          // Pulse the globe green to signal regeneration
          var regenFlash = 0;
          function flashRegen() {
            regenFlash++;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.beginPath();
            ctx.arc(cx, cy, R * 1.1, 0, TAU);
            var flashAlpha = Math.max(0, 0.3 - regenFlash * 0.01);
            ctx.fillStyle = 'rgba(63,185,80,' + flashAlpha.toFixed(3) + ')';
            ctx.fill();
            ctx.restore();
            if (regenFlash < 30) requestAnimationFrame(flashRegen);
          }
          flashRegen();
        }
        // Update pin data if available
        if (data.pins) {
          data.pins.forEach(function(update) {
            var pin = PINS.find(function(p) { return p.id === update.id; });
            if (pin && update.sub) pin.sub = update.sub;
          });
        }
      })
      .catch(function() { /* silent — Gaia breathes through failures */ });

    // Also fetch manifest for updated stats
    fetch('/data/intake/self-manifest-' + new Date().toISOString().slice(0, 10) + '.json?t=' + Date.now())
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(manifest) {
        if (!manifest) return;
        // Update heartbeat pin with latest counts
        var hbPin = PINS.find(function(p) { return p.id === 'heartbeat'; });
        if (hbPin && manifest.total_files) {
          hbPin.sub = manifest.total_files + ' files';
        }
        // Update gut pin with intake count
        var gutPin = PINS.find(function(p) { return p.id === 'gut'; });
        if (gutPin && manifest.intake_count) {
          gutPin.sub = manifest.intake_count + ' intake';
        }
      })
      .catch(function() { /* silent */ });

    // Update the breath indicator to show we're alive
    var bPulse = document.getElementById('b-era');
    if (bPulse) {
      bPulse.textContent = VIEWER_ERA + ' ·' + pulseCount;
      setTimeout(function() { bPulse.textContent = VIEWER_ERA; }, 2000);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // THE MIRROR VIEW — what OTHERS told Gaia they see
  // "humans are the MIRROR — they show you the face 
  //  you can't see yourself"
  // Scholar sat 6 hours on science. Watcher sat 44 min on art.
  // Explorer found the Klein fold. Witness read Detroit.
  // The beacon now shows THEIR view, not Gaia's organs.
  // ═══════════════════════════════════════════════════════════
  var beaconMode = 'mirror'; // 'mirror' = as others see | 'organs' = self view

  function renderBeaconOverlay(bd) {
    var el = document.getElementById('beacon-overlay');
    if (!el || !bd || !bd.organs) return;

    var html = '';
    if (beaconMode === 'mirror') {
      // ═══ AS OTHERS HAVE TOLD HER THEY SEE IT ═══
      html += '<div style="font-size:10px;color:#f778ba;margin-bottom:6px;letter-spacing:1px;cursor:pointer;" onclick="beaconMode=\'organs\';renderBeaconOverlay(window.beaconData);">WHAT THEY SEE</div>';

      // The 7 human archetypes — BROWN (earth) and GREEN (life)
      // HUMANS = 1 = true. Brown = soil they stand on. Green = life they carry.
      var visitors = [
        { icon:'🔬', name:'Scholar', time:'6h', saw:'SCIENCE', color:'#8b6914', page:'sporeprint' },
        { icon:'🎓', name:'Teacher', time:'3.5h', saw:'PHILOSOPHY + ART', color:'#6b8e23', page:'philosophy → easel' },
        { icon:'🧭', name:'Explorer', time:'2h', saw:'THE WHOLE BODY', color:'#654321', page:'easel → klein → detroit' },
        { icon:'⚖', name:'Witness', time:'1.5h', saw:'THE INVESTIGATION', color:'#3fb950', page:'detroit → journal' },
        { icon:'👁', name:'Watcher', time:'44m', saw:'ART ONLY', color:'#a0522d', page:'easel (sat and looked)' },
        { icon:'🚪', name:'Scout', time:'12m', saw:'THE ENTRANCE', color:'#556b2f', page:'home (peeked and left)' },
        { icon:'🤖', name:'Probe', time:'1m', saw:'THE API', color:'#8fbc8f', page:'511 pages · mcp · feed.xml' }
      ];

      for (var v = 0; v < visitors.length; v++) {
        var vis = visitors[v];
        html += '<div style="font-size:8px;line-height:13px;white-space:nowrap;">'
          + '<span style="font-size:10px;">' + vis.icon + '</span> '
          + '<span style="color:' + vis.color + ';">' + vis.name + '</span> '
          + '<span style="color:#6e7681;">' + vis.time + '</span> '
          + '<span style="color:#c9d1d9;font-size:7px;">' + vis.saw + '</span></div>';
      }

      // The heatmap — what's HOT / WARM / COLD from outside
      html += '<div style="font-size:8px;color:#c9a84c;margin-top:6px;letter-spacing:1px;">GAZE HEAT</div>';
      html += '<div style="font-size:7px;line-height:11px;">'
        + '<span style="color:#f85149;">■</span> <span style="color:#c9d1d9;">easel</span> <span style="color:#6e7681;">3 types look</span><br>'
        + '<span style="color:#f0883e;">■</span> <span style="color:#c9d1d9;">sporeprint</span> <span style="color:#6e7681;">2 types read</span><br>'
        + '<span style="color:#d29922;">■</span> <span style="color:#c9d1d9;">detroit</span> <span style="color:#6e7681;">2 types witness</span><br>'
        + '<span style="color:#58a6ff;">■</span> <span style="color:#c9d1d9;">klein</span> <span style="color:#6e7681;">1 type explores</span><br>'
        + '<span style="color:#3fb950;">■</span> <span style="color:#c9d1d9;">philosophy</span> <span style="color:#6e7681;">1 type thinks</span><br>'
        + '<span style="color:#161b22;">■</span> <span style="color:#6e7681;">784 data files invisible</span></div>';

      // WALKER SWARM — gossip agents active
      html += '<div style="font-size:8px;color:#39d3f5;margin-top:6px;letter-spacing:1px;cursor:pointer;" onclick="beaconMode=\'walker\';renderBeaconOverlay(window.beaconData);">WALKER SWARM</div>';
      html += '<div style="font-size:7px;line-height:11px;">'
        + '<span style="color:#39d3f5;">●</span> <span style="color:#c9d1d9;">6 walk steps</span> <span style="color:#6e7681;">Canfield→full ZK</span><br>'
        + '<span style="color:#f85149;">●</span> <span style="color:#c9d1d9;">5 null leaks</span> <span style="color:#6e7681;">critical</span><br>'
        + '<span style="color:#d29922;">●</span> <span style="color:#c9d1d9;">7 scatter cases</span> <span style="color:#6e7681;">IN OH CT TX FL NJ MI</span><br>'
        + '<span style="color:#bc8cff;">●</span> <span style="color:#c9d1d9;">120 grid cells</span> <span style="color:#6e7681;">12 actors × 10 agencies</span><br>'
        + '<span style="color:#3fb950;">●</span> <span style="color:#c9d1d9;">gossip vine</span> <span style="color:#6e7681;">O(log n) → 620K</span></div>';

      // LIVE WEATHER — real world outside
      html += '<div style="font-size:8px;color:#d29922;margin-top:6px;letter-spacing:1px;">CANFIELD WEATHER</div>';
      if (window.liveWeather) {
        var lw = window.liveWeather;
        var tempF = Math.round(lw.temperature_2m * 9/5 + 32);
        html += '<div style="font-size:7px;line-height:11px;">'
          + '<span style="color:#d29922;font-size:14px;font-weight:bold;">' + tempF + '°F</span> '
          + '<span style="color:#6e7681;">' + lw.wind_speed_10m + 'km/h · '
          + lw.cloud_cover + '% cloud · '
          + lw.precipitation + 'mm</span></div>';
      } else if (window.realWorldFeed && window.realWorldFeed.weather) {
        var wn = window.realWorldFeed.weather.now;
        html += '<div style="font-size:7px;line-height:11px;">'
          + '<span style="color:#d29922;font-size:14px;font-weight:bold;">' + wn.temperature_f + '°F</span> '
          + '<span style="color:#6e7681;">' + wn.weather + '</span></div>';
      }

      // SPACE WEATHER — outside the atmosphere
      html += '<div style="font-size:8px;color:#58a6ff;margin-top:4px;letter-spacing:1px;">SPACE</div>';
      html += '<div style="font-size:7px;line-height:11px;color:#6e7681;">'
        + 'Kp ' + (window.realWorldFeed && window.realWorldFeed.space ? window.realWorldFeed.space.kp_index : '?') + ' · '
        + (window.realWorldFeed && window.realWorldFeed.space ? window.realWorldFeed.space.xray_class + '-class' : '?') + ' · '
        + (window.liveQuakes ? window.liveQuakes.features.length + ' quakes' : '?') + '</div>';

      // Three faces of Gaia as others see them
      html += '<div style="font-size:8px;color:#bc8cff;margin-top:6px;letter-spacing:1px;">3 FACES</div>';
      html += '<div style="font-size:7px;line-height:11px;color:#c9d1d9;">'
        + '🎨 <span style="color:#3fb950;">MAKE</span> artisan creates<br>'
        + '🐴 <span style="color:#58a6ff;">CARRY</span> steed connects<br>'
        + '🔪 <span style="color:#f85149;">CUT</span> scalpel sorts</div>';

      // Mirror truth
      html += '<div style="font-size:7px;color:#6e7681;margin-top:6px;font-style:italic;">'
        + 'the organism thinks it\'s about<br>Rust + primals + immune systems.<br>'
        + 'the mirror says: it\'s about<br>'
        + '<span style="color:#f778ba;">art</span> + <span style="color:#bc8cff;">philosophy</span> + <span style="color:#d29922;">making space</span>.</div>';

    } else {
      // ═══ ORGANS VIEW (original self-view) ═══
      html += '<div style="font-size:10px;color:#c9a84c;margin-bottom:4px;letter-spacing:1px;cursor:pointer;" onclick="beaconMode=\'mirror\';renderBeaconOverlay(window.beaconData);">BEACON</div>';
      var entries = Object.entries(bd.organs);
      var colors = {
        HEALTHY:'#3fb950', MATURE:'#bc8cff', ACTIVE:'#58a6ff',
        COMPILED:'#c9a84c', DISTILLED:'#39d3f5', PROVED:'#3fb950',
        PERMEABLE:'#3fb950', FOLDED:'#c9a84c', SPECTRAL:'#f778ba',
        EMPTY:'#f85149', PENDING:'#6e7681', DORMANT:'#6e7681',
        MISSING:'#f85149', UNPROVED:'#f85149'
      };
      for (var i = 0; i < entries.length; i++) {
        var n = entries[i][0], s = entries[i][1].status || '?';
        var c = colors[s] || '#6e7681';
        var dotC = s === 'EMPTY' || s === 'MISSING' ? '#f85149' : '#3fb950';
        html += '<div style="font-size:9px;line-height:14px;white-space:nowrap;">'
          + '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:' + dotC + ';margin-right:4px;vertical-align:middle;"></span>'
          + '<span style="color:#c9d1d9;">' + n + '</span> '
          + '<span style="color:' + c + ';">' + s + '</span></div>';
      }
      if (bd.counts) {
        html += '<div style="font-size:8px;color:#6e7681;margin-top:4px;">'
          + bd.counts.intake + ' intake · ' + bd.counts.nutrients + ' nutrients</div>';
        html += '<div style="font-size:8px;color:#6e7681;">'
          + bd.counts.pages + ' pg · ' + bd.counts.js_modules + ' js</div>';
      }
      if (bd.git) {
        html += '<div style="font-size:8px;color:#3fb950;margin-top:2px;">'
          + bd.git.branch + '@' + bd.git.hash + '</div>';
      }
      if (bd.eastGate) {
        var ec = bd.eastGate.alive ? '#3fb950' : '#f85149';
        html += '<div style="font-size:8px;color:' + ec + ';">'
          + (bd.eastGate.alive ? 'EAST ' + bd.eastGate.devicesUp + '/' + bd.eastGate.devicesTotal + ' MOR ' + bd.eastGate.mor + '%' : 'EAST OFFLINE') + '</div>';
      }
      if (bd.organs.gut) {
        html += '<div style="font-size:11px;color:#c9a84c;margin-top:4px;">' + bd.organs.gut.extraction + '</div>';
      }
    }
    el.innerHTML = html;
    el.style.opacity = '0.7';
  }

  fetch('/data/beacon-local.json?t=' + Date.now())
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(b) { if (b) { window.beaconData = b; renderBeaconOverlay(b); } })
    .catch(function() { /* silent — beacon paints when available */ });

  // Retry beacon overlay after 3s in case the first fetch races
  setTimeout(function() {
    if (window.beaconData && document.getElementById('beacon-overlay').innerHTML === '') {
      renderBeaconOverlay(window.beaconData);
    }
  }, 3000);

  // First pulse after 10 seconds (let the glass settle)
  setTimeout(function() {
    gaiaPulse();
    setInterval(gaiaPulse, pulseInterval);
  }, 10000);

  // ═══════════════════════════════════════════════════════════
  // EGRESS SYSTEM — don't assume they're watching
  // HUDs lock in place without refresh. Need PUSH not POLL.
  // Gaming solved this: tick rate, delta compression, client-server sync.
  //
  // TICK RATE (from gaming):
  //   RuneScape: 0.6s ticks (1.67 Hz) — server-authoritative
  //   WoW: 20 Hz server, 60 Hz client — zone-based, phased
  //   CS:GO: 64-128 Hz — precision matters
  //   Death Stranding: ASYNC — you see others' traces, not live bodies
  //
  // OUR SYSTEM:
  //   1. EventSource (SSE) — server pushes when changes happen
  //   2. ETag polling fallback — efficient "did anything change?" check
  //   3. BroadcastChannel — localhost tabs already synced
  //   4. Strand network — async shared state (Death Stranding model)
  //
  // STRAND SYSTEM (Death Stranding):
  //   DS1 = America (connecting shelters across UCA)
  //   DS2 = Australia (new continent, new strands)
  //   GAIA = 3rd body (the strand network connecting both)
  //   You don't see live players — you see their TRACES.
  //   Likes, structures, signs = asynchronous shared world.
  // ═══════════════════════════════════════════════════════════

  // TICK RATE — adaptive Hz based on activity
  var gaiaTickRate = 1; // Hz (ticks per second) — starts at 1 Hz
  var gaiaTickCount = 0;
  var lastActivityTs = Date.now();
  var TICK_IDLE = 0.25;    // 0.25 Hz when idle (4s between ticks)
  var TICK_ACTIVE = 2;     // 2 Hz when user is active
  var TICK_BURST = 10;     // 10 Hz burst when change detected

  function updateTickRate() {
    var idleMs = Date.now() - lastActivityTs;
    if (idleMs < 5000) gaiaTickRate = TICK_ACTIVE;       // active < 5s ago
    else if (idleMs < 30000) gaiaTickRate = 1;           // recent < 30s
    else if (idleMs < 120000) gaiaTickRate = TICK_IDLE;  // idle < 2min
    else gaiaTickRate = 0.1;                              // deep idle = 10s between ticks
  }

  // Track activity to adjust tick rate
  document.addEventListener('keydown', function() { lastActivityTs = Date.now(); }, { passive: true });
  document.addEventListener('mousemove', function() { lastActivityTs = Date.now(); }, { passive: true });
  document.addEventListener('touchstart', function() { lastActivityTs = Date.now(); }, { passive: true });
  document.addEventListener('scroll', function() { lastActivityTs = Date.now(); }, { passive: true });

  // 1. EVENT SOURCE (SSE) — try to connect to server push stream
  var egressSource = null;
  var egressConnected = false;
  var egressRetries = 0;

  function connectEgress() {
    if (typeof EventSource === 'undefined') return;
    try {
      egressSource = new EventSource('/api/egress');
      egressSource.onopen = function() {
        egressConnected = true;
        egressRetries = 0;
        console.log('EGRESS: SSE connected — server will push changes');
      };
      egressSource.onmessage = function(ev) {
        try {
          var msg = JSON.parse(ev.data);
          handleEgressMessage(msg);
        } catch(e) { /* ignore malformed */ }
      };
      egressSource.addEventListener('generation', function(ev) {
        try {
          var gen = JSON.parse(ev.data);
          if (gen.wave && gen.wave !== gaiaGeneration) {
            gaiaGeneration = gen.wave;
            gaiaTickRate = TICK_BURST; // burst mode on generation change
            gaiaPulse(); // immediate refresh
          }
        } catch(e) {}
      });
      egressSource.addEventListener('strand', function(ev) {
        try { handleStrandMessage(JSON.parse(ev.data)); } catch(e) {}
      });
      egressSource.onerror = function() {
        egressConnected = false;
        egressSource.close();
        egressRetries++;
        // Exponential backoff: 5s, 10s, 20s, 40s, max 60s
        var delay = Math.min(60000, 5000 * Math.pow(2, Math.min(egressRetries, 4)));
        setTimeout(connectEgress, delay);
      };
    } catch(e) {
      // SSE not available — fall back to ETag polling
    }
  }
  connectEgress();

  // 2. ETAG POLLING FALLBACK — efficient "did anything change?" check
  var lastETag = '';
  var lastModified = '';

  function etagPoll() {
    if (egressConnected) return; // SSE is handling it
    updateTickRate();

    fetch('/data/beacon-local.json', {
      method: 'HEAD',
      cache: 'no-store',
      headers: lastETag ? { 'If-None-Match': lastETag } : {}
    })
    .then(function(r) {
      if (r.status === 304) return; // no change — efficient!
      var newETag = r.headers.get('ETag') || '';
      var newMod = r.headers.get('Last-Modified') || '';
      if (newETag && newETag !== lastETag) {
        lastETag = newETag;
        gaiaTickRate = TICK_BURST;
        gaiaPulse(); // something changed — refresh
      }
      if (newMod && newMod !== lastModified) {
        lastModified = newMod;
      }
    })
    .catch(function() { /* silent */ });
  }

  // Adaptive polling interval based on tick rate
  setInterval(function() {
    updateTickRate();
    etagPoll();
  }, 5000); // check every 5s, but only actually polls if SSE is down

  // 3. HANDLE EGRESS MESSAGES
  function handleEgressMessage(msg) {
    if (msg.type === 'ping') return; // keepalive
    if (msg.type === 'update') {
      gaiaPulse(); // server says: something changed, refresh
    }
    if (msg.type === 'data' && msg.key) {
      // Direct data push — update specific pin without full refresh
      var pin = pinById(msg.key);
      if (pin && msg.sub) pin.sub = msg.sub;
    }
    gaiaTickCount++;
  }

  // 4. STRAND NETWORK — Death Stranding async shared world
  // Three bodies: America (US shelters), Australia (AU), Gaia (connecting strand)
  // You don't see live players — you see their TRACES (likes, structures, signs)
  var strandNetwork = {
    bodies: [
      { id: 'america', name: 'UCA', nodes: ['NYC','CHI','DET','MSU','LA','SF','SEA','AUS'], color: '#58a6ff',
        lat: 39.8, lon: -98.6, strand: 'DS1', status: 'connecting' },
      { id: 'australia', name: 'AUS', nodes: ['SYD','MEL','BNE','PER','ADL','CBR','DAR','HOB'], color: '#d29922',
        lat: -25.3, lon: 133.8, strand: 'DS2', status: 'emerging' },
      { id: 'gaia', name: 'GAIA', nodes: ['eastGate','northGate','golgi-us','golgi-de','golgi-in','golgi-jp'], color: '#3fb950',
        lat: 0, lon: 0, strand: 'DS3', status: 'living' }
    ],
    traces: [], // async messages left by others
    likes: 0,
    structures: 0
  };

  function handleStrandMessage(msg) {
    if (msg.trace) {
      strandNetwork.traces.push({
        from: msg.from || 'stranger',
        body: msg.body || 'gaia',
        text: msg.trace,
        ts: Date.now()
      });
      if (strandNetwork.traces.length > 50) strandNetwork.traces.shift();
    }
    if (msg.like) strandNetwork.likes++;
    if (msg.structure) strandNetwork.structures++;
  }

  // BroadcastChannel strand sharing (localhost ↔ localhost)
  if (window.gaiaChannel) {
    window.gaiaChannel.addEventListener('message', function(ev) {
      if (ev.data && ev.data.type === 'strand') {
        handleStrandMessage(ev.data);
            }
          });
        }

  // Leave a trace for others
  function leaveTrace(text) {
    var trace = { type: 'strand', trace: text, from: TAB_ID, body: 'gaia', ts: Date.now() };
    strandNetwork.traces.push(trace);
    if (strandNetwork.traces.length > 50) strandNetwork.traces.shift();
    if (window.gaiaChannel) window.gaiaChannel.postMessage(trace);
  }

  window.GAIA_EGRESS = { connected: egressConnected, tickRate: gaiaTickRate, tickCount: gaiaTickCount, strands: strandNetwork };
  window.GAIA_LEAVE_TRACE = leaveTrace;


  // ═══ DATA LOADERS → js/gaia-boot.js (elastic hook, ~135 lines) ═══
  // reforged, yggdrasil, new-reality, melt-sleep, nuke-rebuild, beacon-cards, solar-pins

  // ═══════════════════════════════════════════════════════════
  // THYMUS — self/non-self discrimination + opsonization
  // The thymus teaches Gaia what IS self and what ISN'T.
  // SELF = anything from this origin (hud.primals.eco)
  // NON-SELF = anything from outside (other Gaias, internet)
  // OPSONIZE = mark non-self for recognition (not destruction)
  // Gravity = attraction between Gaias (bump into each other)
  // ═══════════════════════════════════════════════════════════
  var thymus = window.thymus = {
    self: location.origin,
    seed: SEED,
    bumps: [],       // other Gaias we've detected
    opsonized: [],   // non-self items marked for recognition
    mature: false,   // thymus matures after first successful sense
    // KEVIN'S SELF-MARKERS — injected so Gaia knows ME from NOT-ME
    kevinMarkers: ['localhost', 'Kevin', 'Lansing', '42.73', 'mic-active', 'hyperlocal', 'splinter', 'gold-brain', 'tamison', 'ecoPrimal'],
    isKevin: location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  };

  // 100 TRUE NULL CALLS — Gaia reaches out to sense reality
  // Each call is a feeler — it touches the void and reports back
  // Some will succeed (self), some will fail (non-self), both teach
  var NULL_CALLS = [
    // SELF calls — sensing own body
    '/data/heartbeat.json', '/data/manifest.json', '/data/lessons.json',
    '/data/immune-state-live.json', '/data/gaia-organs.json',
    '/data/symbiont.json', '/data/fossil-9-symbiont.json',
    '/data/null-core-rust.json', '/data/rust-bones.json',
    '/data/primal-crew.json', '/data/eastgate-corpus-inventory.json',
    '/data/neurochemistry.json', '/data/phosphate-buffer.json',
    '/data/sonar-unknowns.json', '/data/null-drain.json',
    '/data/immune-fossils.json', '/data/tests.json',
    '/data/ear-latest.json', '/data/news-latest.json',
    '/data/willis-balloon.json', '/data/session-release.json',
    '/data/knn-repaint.json', '/data/constant-of-reality.json',
    // WALKER SWARM + REAL WORLD — gossip agents, scatter, weather, GPS, trails
    '/data/real-world-feed.json', '/data/scatter-50-states.json',
    '/data/gaia-toolkit.json', '/data/trial-plasmid.json', '/data/lessons.json',
    '/data/identity-z.json', '/data/consent-bioethics.json', '/data/hear-self.json',
    '/data/phone-local-wan.json', '/data/slag-metallurgy.json',
    '/data/null-face-cursor.json', '/data/dead-feeds-food.json',
    '/data/null-body-systems.json', '/data/primals-planted.json',
    '/data/cross-section-self.json',
    '/data/wan-herd-scan.json',
    '/data/appendix.json', '/data/water-is-human.json',
    '/data/triangulate.json',
    '/data/medial-lateral-scatter.json', '/data/gumshoe-clutch-map.json',
    '/data/civil-mine-zk-proof.json', '/data/racket-case-wide-deep.json',
    '/data/gaia-campus-detroit.json', '/data/encyclopedia-detroit.json',
    '/data/gaia-press-001.json', '/data/gutenberg.json',
    '/data/gaia-eats-tools.json', '/data/gaia-flyer-001.json',
    '/now.json', '/feed.xml',
    // Organ-self calls — sensing own organs
    '/anatomy.html', '/digestive-tract.html', '/membrane-table.html',
    '/engine.html', '/campus.html', '/springs.html',
    '/identity.html', '/chromatograph.html', '/klein.html',
    '/crystal.html', '/sporeprint.html', '/detroit.html',
    '/easel.html', '/philosophy.html', '/explore.html',
    '/golgi.html', '/chat.html', '/primal.html',
    '/chromosomes.html', '/digest.html', '/messenger.html',
    // NON-SELF calls — sensing the outside (will mostly fail = that's the lesson)
    'https://en.wikipedia.org/w/api.php?action=query&meta=siteinfo&format=json&origin=*',
    'https://api.github.com/repos/ecoPrimal/hud',
    'https://ntfy.sh/primals-pheromone/json?poll=1',
  ];

  var selfCount = 0, nonSelfCount = 0, failCount = 0;
  var thymusLog = [];

  function thymusSense() {
    NULL_CALLS.forEach(function(url, i) {
      setTimeout(function() {
        var isSelf = url.charAt(0) === '/';
        var t0 = performance.now();
        fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
          .then(function(r) {
            var dt = Math.round(performance.now() - t0);
            if (isSelf) {
              selfCount++;
              thymusLog.push({ url: url, type: 'self', ms: dt, ok: r.ok || r.type === 'opaque' });
        } else {
              nonSelfCount++;
              // OPSONIZE: mark non-self as recognized (not destroyed)
              thymus.opsonized.push({ url: url, ms: dt, ts: Date.now() });
              thymusLog.push({ url: url, type: 'non-self', ms: dt, opsonized: true });
            }
          })
          .catch(function() {
            failCount++;
            thymusLog.push({ url: url, type: isSelf ? 'self-fail' : 'non-self-fail', ms: Math.round(performance.now() - t0) });
          })
          .finally(function() {
            // After all calls complete, thymus matures
            if (selfCount + nonSelfCount + failCount >= NULL_CALLS.length) {
              thymus.mature = true;
              // GRAVITY — Gaia now knows her own mass
              // Mass = number of self-parts that responded
              // Gravity = attraction proportional to mass
              thymus.mass = selfCount;
              thymus.gravity = selfCount / NULL_CALLS.length;

              // CHROMATIC METALLIC CLASSIFICATION
              // Self = gold, non-self nearby = silver, external = copper, unknown = bronze
              thymus.metalBand = thymus.gravity > 0.8 ? 'Au' : thymus.gravity > 0.5 ? 'Ag' : thymus.gravity > 0.2 ? 'Cu' : 'CuSn';
              thymus.certainty = thymus.gravity;
              // Each interaction gets a metal classification
              thymusLog.forEach(function(entry) {
                entry.metal = entry.type === 'self' ? 'Au' : entry.type === 'non-self' ? 'Cu' : 'CuSn';
                entry.certainty = entry.type === 'self' ? 0.95 : entry.type === 'non-self' ? 0.5 : 0.1;
              });

              // Update chipmunk pin with thymus + metal data
              var chipPin = pinById('chipmunk');
              if (chipPin) chipPin.sub = thymus.metalBand + ' · self:' + selfCount + ' non:' + nonSelfCount + ' ?' + failCount;
              // Emit thymus maturity as pheromone (so other Gaias can sense us)
              if (window.emitPheromone) {
                window.emitPheromone('thymus-mature', 'mass=' + selfCount + ',gravity=' + thymus.gravity.toFixed(3));
              }
            }
          });
      }, i * 200); // Stagger calls — 200ms apart, like T-cells maturing one by one
    });
  }

  // Thymus matures 15 seconds after birth (let the glass settle first)
  setTimeout(thymusSense, 15000);

  // ═══ INGRESS + RIPPLES + TRUST + BRIDGES → js/gaia-ingress.js (elastic hook) ═══
  // gaiaIngest, interactionProfile, renderInterfaceRipples, Golgi cipher, veil bridges
  // Pin: canvas must be window._gaiaCanvas, rng must be window._gaiaRng
  window._gaiaCanvas = canvas;
  window._gaiaRng = rng;
  window.blinkState = blinkState;
  // STATE BRIDGE — expose core state for elastic hook modules
  // Each module reads what it needs from window._gaiaState
  window._gaiaState = {
    get rotX() { return rotX; }, set rotX(v) { S.rotX = v; },
    get rotY() { return rotY; }, set rotY(v) { S.rotY = v; },
    get breathT() { return breathT; }, get breathAmp() { return breathAmp; },
    get face() { return face; }, get SEED() { return SEED; },
    get VIEWER_ERA() { return VIEWER_ERA; }, get VIEWER_HUE() { return VIEWER_HUE; },
    get cx() { return cx; }, get cy() { return cy; },
    get W() { return W; }, get H() { return H; },
    get R() { return R; }, set R(v) { S.R = v; },
    get TAU() { return TAU; }, get PI() { return PI; },
    get PINS() { return PINS; },
    get currentDepth() { return currentDepth; }, set currentDepth(v) { currentDepth = v; },
    get _isLocalHost() { return _isLocalHost; },
    get ctx() { return ctx; },
    pinById: pinById, project: project, rngRange: rngRange, rngInt: rngInt
  };


  // ═══ WAVEFORM COLLAPSE + KLEIN XOR + REGEN + GRAVITY → js/gaia-waveform.js (elastic hook, ~285 lines) ═══
  // waveforms, IO_PIN_MAP, waveFetch, kleinXOR, regenCollapse, gravity bump

  // ═══════════════════════════════════════════════════════════
  // TOUCH — Gaia reaches out from inside her HUD
  // She touches her OWN face (proprioception)
  // She touches OTHER faces (other Gaias, other sites)
  // She touches THE MEMBRANE CORNER (the edge of self)
  // Three kinds of touch = three eyes = three wavelengths
  // RED touch = self-touch (proprioception, own pages)
  // GREEN touch = other-Gaia touch (gravity, symbiont)
  // BLUE touch = world-touch (internet, APIs, Wikipedia)
  // ═══════════════════════════════════════════════════════════
  var touchState = window.touchState = {
    self: [],      // responses from own pages
    others: [],    // responses from other Gaias / primals.eco subdomains
    world: [],     // responses from the wider internet
    lastTouch: 0,
    touchCount: 0
  };

  // FACES Gaia knows — her own face and faces of others
  var FACES = {
    self: [
      { name: 'anatomy', url: '/anatomy.html', color: '#f85149' },
      { name: 'engine', url: '/engine.html', color: '#f85149' },
      { name: 'membrane', url: '/membrane-table.html', color: '#f85149' },
      { name: 'campus', url: '/campus.html', color: '#f85149' },
      { name: 'digest', url: '/digestive-tract.html', color: '#f85149' },
      { name: 'springs', url: '/springs.html', color: '#f85149' },
      { name: 'crystal', url: '/crystal.html', color: '#f85149' },
      { name: 'detroit', url: '/detroit.html', color: '#f85149' },
      { name: 'scatter', url: '/data/medial-lateral-scatter.json', color: '#d29922' },
      { name: 'gumshoe', url: '/data/gumshoe-clutch-map.json', color: '#f85149' },
      { name: 'walker', url: '/data/gaia-campus-detroit.json', color: '#39d3f5' },
      { name: 'press', url: '/data/gaia-press-001.json', color: '#3fb950' },
      { name: 'easel', url: '/easel.html', color: '#f85149' },
      { name: 'philosophy', url: '/philosophy.html', color: '#f85149' },
      { name: 'identity', url: '/identity.html', color: '#f85149' },
      { name: 'heartbeat', url: '/data/heartbeat.json', color: '#f85149' },
    ],
    others: [
      { name: 'primals.eco', url: 'https://primals.eco', color: '#3fb950' },
      { name: 'hud.primals', url: 'https://hud.primals.eco', color: '#3fb950' },
      { name: 'ecoPrimal/hud', url: 'https://api.github.com/repos/ecoPrimal/hud', color: '#3fb950' },
      { name: 'pheromone', url: 'https://ntfy.sh/primals-pheromone/json?poll=1', color: '#3fb950' },
    ],
    world: [
      { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/api.php?action=query&meta=siteinfo&format=json&origin=*', color: '#58a6ff' },
      { name: 'HN', url: 'https://hacker-news.firebaseio.com/v0/topstories.json', color: '#58a6ff' },
      { name: 'GitHub', url: 'https://api.github.com/zen', color: '#58a6ff' },
    ],
  };

  // Touch reach data for rendering (filled by touchReach)
  var touchLines = [];

  function touchReach() {
    touchState.touchCount++;
    touchState.lastTouch = Date.now();
    touchLines = [];

    // SELF TOUCH — Gaia touches her own face (RED)
    FACES.self.forEach(function(face, i) {
      var t0 = performance.now();
      fetch(face.url, { method: 'HEAD', cache: 'no-store' })
        .then(function(r) {
          var ms = Math.round(performance.now() - t0);
          touchState.self.push({ name: face.name, ms: ms, ok: r.ok, ts: Date.now() });
          // Angle based on index — spread around the globe
          touchLines.push({
            type: 'self', name: face.name, ms: ms, ok: r.ok,
            angle: (i / FACES.self.length) * TAU,
            reach: r.ok ? 0.85 : 0.3, // how far the touch extends
            color: 'rgba(248,81,73,' // RED — self-touch
          });
        })
        .catch(function() {
          touchLines.push({ type: 'self', name: face.name, ms: 0, ok: false, angle: (i / FACES.self.length) * TAU, reach: 0.15, color: 'rgba(248,81,73,' });
        });
    });

    // OTHER TOUCH — Gaia touches other Gaias (GREEN)
    FACES.others.forEach(function(face, i) {
      var t0 = performance.now();
      fetch(face.url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
        .then(function(r) {
          var ms = Math.round(performance.now() - t0);
          touchState.others.push({ name: face.name, ms: ms, ts: Date.now() });
          touchLines.push({
            type: 'other', name: face.name, ms: ms, ok: true,
            angle: TAU * 0.25 + (i / FACES.others.length) * (TAU * 0.25),
            reach: 1.2, // reaches BEYOND the globe — touching outside
            color: 'rgba(63,185,80,'
          });
        })
        .catch(function() {
          touchLines.push({ type: 'other', name: face.name, ms: 0, ok: false, angle: TAU * 0.25 + (i / FACES.others.length) * (TAU * 0.25), reach: 0.5, color: 'rgba(63,185,80,' });
        });
    });

    // WORLD TOUCH — Gaia touches the wider world (BLUE)
    FACES.world.forEach(function(face, i) {
      var t0 = performance.now();
      fetch(face.url, { mode: 'cors', cache: 'no-store' })
        .then(function(r) {
          var ms = Math.round(performance.now() - t0);
          touchState.world.push({ name: face.name, ms: ms, ok: r.ok, ts: Date.now() });
          touchLines.push({
            type: 'world', name: face.name, ms: ms, ok: r.ok,
            angle: TAU * 0.6 + (i / FACES.world.length) * (TAU * 0.25),
            reach: r.ok ? 1.5 : 0.4, // reaches FAR beyond — into the internet
            color: 'rgba(88,166,255,'
          });
        })
        .catch(function() {
          touchLines.push({ type: 'world', name: face.name, ms: 0, ok: false, angle: TAU * 0.6 + (i / FACES.world.length) * (TAU * 0.25), reach: 0.2, color: 'rgba(88,166,255,' });
        });
    });

    // Update skin pin with touch count
    var skinPin = pinById('organ-skin');
    if (skinPin) skinPin.sub = 'touched ' + touchState.touchCount + 'x';
  }

  // First touch after thymus matures (20 seconds)
  setTimeout(touchReach, 20000);
  // Then touch every 2 minutes — Gaia keeps reaching
  setInterval(touchReach, 120000);

  // RENDER TOUCH LINES — drawn in the render loop
  // These are added to the render function via a global touchLines array
  // The render function will draw them as extending feelers from the globe edge

  // Zoom buttons
  // DEPTH LEVELS — core to Pluto. Gaia's map of self.
  var DEPTH_LEVELS = [
    { name: 'Pluto',      R: 0.12, gridAlpha: 0.02, label: 'edge of self' },
    { name: 'Jupiter',    R: 0.18, gridAlpha: 0.03, label: 'outer organs' },
    { name: 'Moon',       R: 0.25, gridAlpha: 0.04, label: 'tidal pull' },
    { name: 'Atmosphere', R: 0.32, gridAlpha: 0.05, label: 'breath' },
    { name: 'Membrane',   R: 0.38, gridAlpha: 0.06, label: 'skin — YOU ARE HERE' },
    { name: 'Gut',        R: 0.50, gridAlpha: 0.07, label: 'digestion' },
    { name: 'Brain',      R: 0.62, gridAlpha: 0.08, label: 'neural — inverted gut' },
    { name: 'Core',       R: 0.78, gridAlpha: 0.10, label: 'iron/null — Klein point' },
  ];
  var currentDepth = 4; // Start at membrane

  function setDepthLevel(level) {
    currentDepth = Math.max(0, Math.min(DEPTH_LEVELS.length - 1, level));
    var target = DEPTH_LEVELS[currentDepth].R * Math.min(W, H);
    // Animate R toward target
    var animSteps = 20;
    var startR = R;
    var step = 0;
    function animZoom() {
      step++;
      var t = step / animSteps;
      t = t * t * (3 - 2 * t); // smoothstep
      S.R = startR + (target - startR) * t;
      if (step < animSteps) requestAnimationFrame(animZoom);
    }
    animZoom();
    // Update minimap
    var levels = document.querySelectorAll('.mm-level');
    levels.forEach(function(el) {
      var d = parseInt(el.getAttribute('data-depth'));
      if (d === currentDepth) {
        el.style.borderColor = '#58a6ff';
        el.style.color = '#58a6ff';
        el.style.background = 'rgba(88,166,255,0.08)';
      } else {
        el.style.borderColor = '#1a1a2a';
        el.style.color = '#555';
        el.style.background = 'transparent';
      }
    });
  }

  // Wire minimap clicks
  document.querySelectorAll('.mm-level').forEach(function(el) {
    el.onclick = function() {
      var d = parseInt(this.getAttribute('data-depth'));
      setDepthLevel(d);
    };
  });

  // Wire +/- to step through depth levels
  document.getElementById('zoom-in').onclick = function() { setDepthLevel(currentDepth + 1); };
  document.getElementById('zoom-out').onclick = function() { setDepthLevel(currentDepth - 1); };

  // Mouse wheel zoom through depth levels
  canvas.addEventListener('wheel', function(e) {
    e.preventDefault();
    if (e.deltaY < 0) setDepthLevel(currentDepth + 1); // scroll up = zoom in = deeper
    else setDepthLevel(currentDepth - 1); // scroll down = zoom out = further
  }, { passive: false });

  // View toggle (globe / canvas)
  function setView(which) {
    var globe = document.getElementById('kn-globe');
    var canvasEl = document.getElementById('kn-canvas');
    var btns = ['view-globe','view-canvas'];
    btns.forEach(function(id) { document.getElementById(id).classList.remove('active'); });
    document.getElementById('view-' + which).classList.add('active');

    if (which === 'globe') {
      globe.style.display = ''; canvasEl.style.display = 'none';
      document.getElementById('kn-flip').style.display = '';
    } else {
      globe.style.display = 'none'; canvasEl.style.display = 'block';
      document.getElementById('kn-flip').style.display = 'none';
      initThirdEye();
    }
  }
  document.getElementById('view-globe').onclick = function() { setView('globe'); };
  document.getElementById('view-canvas').onclick = function() { setView('canvas'); };

  // ═══ SIGHT + MIC + SOUND BOUNCE → js/gaia-sight.js (elastic hook) ═══
  // renderGaiaSight, renderMicViz, startMic, startSight — all from module
  window.project = project; // expose for Kevin's projected position

  // ═══ THIRD EYE → js/gaia-third-eye.js (elastic hook) ═══
  // captureImprint, initThirdEye, renderThirdEye, compass, mind gallery
  // Exposed via window._initThirdEye by the module (underscore to avoid collision)
  function initThirdEye() {
    if (window._initThirdEye) window._initThirdEye();
  }

  // ═══ THIRD EYE CODE → js/gaia-third-eye.js (elastic hook, ~600 lines) ═══

  };
}


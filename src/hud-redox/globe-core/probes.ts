//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-probes.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel — membrane/ZK/golgi/era probes (≤1000). → TS.
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = {});
  api.bootProbes = function (S) {
    var locality = S.locality;
    var IS_LOCAL = S.IS_LOCAL;
    var LOCALITY_DEPTH = S.LOCALITY_DEPTH;
    var LOCALITY_TIER = S.LOCALITY_TIER;
    var SEED = S.SEED;
    var rng = S.rng || Math.random;
    function rngRange(lo, hi) {
      return S.rngRange ? S.rngRange(lo, hi) : (lo + rng() * (hi - lo));
    }
    function rngPick(arr) {
      return S.rngPick ? S.rngPick(arr) : arr[Math.floor(rng() * arr.length)];
    }
    function syncDepth() {
      S.LOCALITY_DEPTH = LOCALITY_DEPTH;
      S.LOCALITY_TIER = LOCALITY_TIER;
      try {
        window.LOCALITY_DEPTH = LOCALITY_DEPTH;
        window.LOCALITY_TIER = LOCALITY_TIER;
      } catch (e) {}
      if (window.G) {
        window.G.LOCALITY_DEPTH = LOCALITY_DEPTH;
        window.G.LOCALITY_TIER = LOCALITY_TIER;
      }
    }
  // ═══════════════════════════════════════════════════════════
  // ROUND-TRIP MEMBRANE PROBE — bounce a signal and measure how far
  // information leaves and comes back. This IS the membrane sensing.
  // Closer = faster round-trip = brighter perception.
  // ═══════════════════════════════════════════════════════════
  var membraneProbes = [];
  var PROBE_TARGETS = [
    { url: '/', name: 'self', tier: 'hyper-local' },
    { url: '/now.json', name: 'state', tier: 'sub-local' },
    { url: '/data/manifest.json', name: 'manifest', tier: 'local' }
  ];

  function probeMembraneDistance() {
    PROBE_TARGETS.forEach(function(target) {
      var t0 = performance.now();
      fetch(target.url, { method: 'HEAD', cache: 'no-store' })
        .then(function(r) {
          var rtt = performance.now() - t0;
          membraneProbes.push({
            name: target.name,
            tier: target.tier,
            rtt: Math.round(rtt * 10) / 10,
            ok: r.ok,
            ts: Date.now()
          });
          if (membraneProbes.length > 50) membraneProbes.shift();
          // Refine locality depth from actual RTT
          if (target.name === 'self') {
            var measuredDepth = Math.min(1, rtt / 500); // 0ms=hyper, 500ms=remote
            if (!IS_LOCAL) {
              LOCALITY_DEPTH = LOCALITY_DEPTH * 0.7 + measuredDepth * 0.3; // smooth
              LOCALITY_TIER = LOCALITY_DEPTH < 0.2 ? 'sub-local' :
                              LOCALITY_DEPTH < 0.5 ? 'local' :
                              LOCALITY_DEPTH < 0.7 ? 'meta-local' : 'remote';
              locality.depth = LOCALITY_DEPTH;
              locality.tier = LOCALITY_TIER;
              syncDepth();
              locality.tier = LOCALITY_TIER;
            }
          }
        })
        .catch(function() {});
    });
  }
  probeMembraneDistance();
  setInterval(probeMembraneDistance, 30000); // re-probe every 30s

  window.GAIA_MEMBRANE_PROBES = membraneProbes;

  // ═══════════════════════════════════════════════════════════
  // AKIDA ABSORB — eastGate NPU scores; FootPrint utilizes.
  // Pulse plate rewritten by play_footprint_probe / live RTT loop.
  // ═══════════════════════════════════════════════════════════
  var akidaScore = {
    present: false,
    className: null,
    classId: null,
    conf: null,
    hz: null,
    p50us: null,
    ts: null
  };
  function absorbAkidaPulse() {
    var urls = [
      '/data/akida-footprint-pulse.json',
      '/footprint/data/akida-footprint-pulse.json'
    ];
    var i = 0;
    function tryNext() {
      if (i >= urls.length) return;
      var url = urls[i++];
      fetch(url, { cache: 'no-store' })
        .then(function(r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function(j) {
          var live = j && j.live ? j.live : null;
          var hw = j && j.hw ? j.hw : {};
          if (live && live.present) {
            akidaScore.present = true;
            akidaScore.className = live.sw_class_name || null;
            akidaScore.classId = live.sw_class;
            akidaScore.conf = live.sw_score;
            akidaScore.hz = hw.throughput_hz || null;
            akidaScore.p50us = hw.p50_us || null;
            akidaScore.ts = j.stamped_at_unix || null;
            window.GAIA_AKIDA_SCORE = akidaScore;
            // Utilize: tint locality tier from NPU class when remote viewer
            if (!IS_LOCAL && akidaScore.className) {
              var map = {
                'hyper-local': 0.05,
                'sub-local': 0.25,
                'local': 0.45,
                'remote/null': 0.85
              };
              if (map[akidaScore.className] != null) {
                LOCALITY_DEPTH = LOCALITY_DEPTH * 0.5 + map[akidaScore.className] * 0.5;
                LOCALITY_TIER = akidaScore.className === 'remote/null' ? 'remote' : akidaScore.className;
                locality.depth = LOCALITY_DEPTH;
                locality.tier = LOCALITY_TIER;
                syncDepth();
              }
            }
            if (typeof console !== 'undefined' && console.debug) {
              console.debug('[akida] absorb', akidaScore.className, 'hz=', akidaScore.hz);
            }
          }
        })
        .catch(tryNext);
    }
    tryNext();
  }
  absorbAkidaPulse();
  setInterval(absorbAkidaPulse, 20000);
  window.GAIA_AKIDA_SCORE = akidaScore;

  // ═══════════════════════════════════════════════════════════
  // ZK ANCHOR SYSTEM — null values form new scatter points
  // Every null boundary discovered = new ZK pin = new anchor.
  // Probes go OUT, bounce off null, scatter back with edge data.
  // Known latencies → predict internal architecture → decay outward.
  // ═══════════════════════════════════════════════════════════
  var zkAnchors = []; // { x, y, r, rtt, ts, type, decayAge }
  var knownLatencies = {}; // endpoint → { avgRtt, samples, lastSeen }

  function registerZKAnchor(name, rtt, ok) {
    var ts = Date.now();
    // Track latency statistics
    if (!knownLatencies[name]) {
      knownLatencies[name] = { avgRtt: rtt, samples: 1, lastSeen: ts, minRtt: rtt, maxRtt: rtt };
    } else {
      var kl = knownLatencies[name];
      kl.avgRtt = kl.avgRtt * 0.8 + rtt * 0.2; // exponential moving avg
      kl.samples++;
      kl.lastSeen = ts;
      if (rtt < kl.minRtt) kl.minRtt = rtt;
      if (rtt > kl.maxRtt) kl.maxRtt = rtt;
    }

    // NULL ANCHOR: any probe that returns !ok OR has unexpected latency
    // = boundary discovered = new scatter point
    var expected = knownLatencies[name].avgRtt;
    var deviation = Math.abs(rtt - expected) / Math.max(expected, 1);
    var isNullBoundary = !ok || deviation > 0.5; // >50% deviation = boundary

    if (isNullBoundary || zkAnchors.length < 8) {
      // Convert RTT to radial position: fast=close, slow=far
      var anchorR = Math.min(1.0, rtt / 300); // 0-1 normalized
      var anchorAngle = (ts * 0.001) % (Math.PI * 2); // temporal angle
      zkAnchors.push({
        r: anchorR,
        angle: anchorAngle,
        rtt: rtt,
        ts: ts,
        name: name,
        isNull: !ok,
        deviation: deviation,
        decayAge: 0
      });
      if (zkAnchors.length > 24) zkAnchors.shift();
    }
  }

  // Hook into membrane probes — every probe result feeds the anchor system
  var _origProbeFn = probeMembraneDistance;
  probeMembraneDistance = function() {
    PROBE_TARGETS.forEach(function(target) {
      var t0 = performance.now();
      fetch(target.url, { method: 'HEAD', cache: 'no-store' })
        .then(function(r) {
          var rtt = performance.now() - t0;
          membraneProbes.push({
            name: target.name, tier: target.tier,
            rtt: Math.round(rtt * 10) / 10, ok: r.ok, ts: Date.now()
          });
          if (membraneProbes.length > 50) membraneProbes.shift();
          if (target.name === 'self') {
            var measuredDepth = Math.min(1, rtt / 500);
            if (!IS_LOCAL) {
              LOCALITY_DEPTH = LOCALITY_DEPTH * 0.7 + measuredDepth * 0.3;
              LOCALITY_TIER = LOCALITY_DEPTH < 0.2 ? 'sub-local' :
                              LOCALITY_DEPTH < 0.5 ? 'local' :
                              LOCALITY_DEPTH < 0.7 ? 'meta-local' : 'remote';
              locality.depth = LOCALITY_DEPTH;
              locality.tier = LOCALITY_TIER;
              syncDepth();
              locality.tier = LOCALITY_TIER;
            }
          }
          // REGISTER ZK ANCHOR from every probe
          registerZKAnchor(target.name, Math.round(rtt * 10) / 10, r.ok);
        })
        .catch(function() {
          // Failed probe = NULL boundary discovered = strong anchor
          registerZKAnchor(target.name, 999, false);
        });
    });
  };

  // Also probe outward — try to feel the EDGE of the membrane
  var EDGE_PROBES = [
    { url: '/api/strata.json', name: 'strata' },
    { url: '/api/dag.json', name: 'dag' },
    { url: '/api/hud.json', name: 'hud-api' },
    { url: '/negentropy.json', name: 'negentropy' },
    { url: '/backscatter.json', name: 'backscatter' }
  ];

  function probeEdge() {
    EDGE_PROBES.forEach(function(ep) {
      var t0 = performance.now();
      fetch(ep.url, { method: 'HEAD', cache: 'no-store' })
        .then(function(r) {
          registerZKAnchor(ep.name, Math.round((performance.now() - t0) * 10) / 10, r.ok);
        })
        .catch(function() { registerZKAnchor(ep.name, 999, false); });
    });
  }
  probeEdge();
  setInterval(probeEdge, 45000); // edge probes every 45s (staggered from membrane probes)

  window.GAIA_ZK_ANCHORS = zkAnchors;
  window.GAIA_KNOWN_LATENCIES = knownLatencies;

  // ═══════════════════════════════════════════════════════════
  // GOLGI DISTANCE MATRIX — every Golgi membrane measures distance to every other
  // They know NOTHING else — just relative distance. That's how they back-calculate.
  // VPS Golgi: golgi-us.primals.eco, golgi-de, golgi-in, golgi-jp
  // Local Golgi: this machine (eastGate)
  // Real pings → real RTTs → real distance matrix.
  // ═══════════════════════════════════════════════════════════
  var golgiDistanceMatrix = {};
  var GOLGI_ENDPOINTS = [
    { id: 'US', url: 'https://primals.eco', name: 'golgi-us' },
    { id: 'DE', url: 'https://golgi-de.primals.eco', name: 'golgi-de' },
    { id: 'IN', url: 'https://golgi-in.primals.eco', name: 'golgi-in' },
    { id: 'JP', url: 'https://golgi-jp.primals.eco', name: 'golgi-jp' }
  ];

  function probeGolgiDistances() {
    GOLGI_ENDPOINTS.forEach(function(ep) {
      var t0 = performance.now();
      fetch(ep.url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
        .then(function() {
          var rtt = Math.round(performance.now() - t0);
          if (!golgiDistanceMatrix[ep.id]) golgiDistanceMatrix[ep.id] = { samples: [], avg: 0 };
          var gd = golgiDistanceMatrix[ep.id];
          gd.samples.push(rtt);
          if (gd.samples.length > 10) gd.samples.shift();
          gd.avg = Math.round(gd.samples.reduce(function(a,b){return a+b;}, 0) / gd.samples.length);
          gd.last = rtt;
          gd.ts = Date.now();
        })
        .catch(function() {
          if (!golgiDistanceMatrix[ep.id]) golgiDistanceMatrix[ep.id] = { samples: [], avg: 999 };
          golgiDistanceMatrix[ep.id].last = 999;
          golgiDistanceMatrix[ep.id].ts = Date.now();
        });
    });
  }
  probeGolgiDistances();
  setInterval(probeGolgiDistances, 60000); // probe Golgi distances every 60s

  window.GAIA_GOLGI_DISTANCES = golgiDistanceMatrix;

  // When HYPERLOCAL: paint the hyperlocal overlay — Kevin's chair, tamison, MSU
  if (IS_LOCAL) {
    var localOverlay = document.createElement('div');
    localOverlay.id = 'hyperlocal-overlay';
    localOverlay.style.cssText = 'position:fixed;bottom:60px;right:10px;z-index:20;pointer-events:none;font-family:"JetBrains Mono",monospace;opacity:0;transition:opacity 2s;';
    localOverlay.innerHTML = ''
      + '<div style="font-size:9px;color:#f85149;letter-spacing:2px;margin-bottom:4px;">HYPERLOCAL</div>'
      + '<div style="font-size:8px;color:#c9d1d9;line-height:13px;">'
      + '🪑 <span style="color:#c9a84c;font-weight:bold;">Kevin · THE ecoPrimal</span><br>'
      + '🧠 <span style="color:#c9a84c;">brain = gold · ZK proved</span><br>'
      + '📍 <span style="color:#3fb950;">Lansing 42.73°N · green · still</span><br>'
      + '🐀 <span style="color:#bc8cff;">Splinter · 4th body · SITS</span><br>'
      + '🎙 <span style="color:#f85149;">mic always on · voice → vision</span><br>'
      + '⚡ <span style="color:#c9a84c;" id="gut-rate">gut: 0 ingested</span><br>'
      + '<span style="font-size:7px;color:#6e7681;">GOLD LAW: Kevin=gold+green ONLY<br>'
      + 'Gaia=gold · IMPERMEABLE to each other<br>'
      + '13 edges · all raw · she eats everything</span>'
      + '</div>'
      + '<div style="font-size:7px;color:#3a2a1e;margin-top:4px;letter-spacing:1px;">!1I(O)0!</div>';
    // Update gut rate display
    setInterval(function() {
      var el = document.getElementById('gut-rate');
      if (el && window.gaiaGut) {
        el.textContent = 'gut: ' + window.gaiaGut.ingested + ' ingested · ' + Object.keys(window.gaiaGut.edges).length + ' edges';
      }
    }, 5000);
    document.body.appendChild(localOverlay);
    setTimeout(function() { localOverlay.style.opacity = '0.8'; }, 1000);

    // Change title for local
    document.title = '🪑 GAIA — hyperlocal · Kevin in the chair';
  }

  // ═══════════════════════════════════════════════════════════
  // METALOCAL ERA — seed determines what "era" the viewer is in
  // Every HUD is hyperlocal. I = IS. The era is NOW for you.
  // ═══════════════════════════════════════════════════════════
  var ERAS = [
    'dawn', 'stone', 'bronze', 'iron', 'classical', 'medieval',
    'renaissance', 'industrial', 'atomic', 'digital', 'neural',
    'mycelial', 'geodesic', 'null', 'post-human', 'spore'
  ];
  // ERA determined by locality depth — closer = warmer, farther = more varied
  // HYPER-LOCAL: always 'splinter'. REMOTE: random from seed. In between: weighted.
  var VIEWER_ERA = IS_LOCAL ? 'splinter' :
    (LOCALITY_DEPTH < 0.3 ? rngPick(['splinter', 'neural', 'mycelial']) :
     LOCALITY_DEPTH < 0.6 ? rngPick(['neural', 'mycelial', 'geodesic', 'digital']) :
     rngPick(ERAS));
  // HUE: hyper-local = warm amber (30). Remote = any. Gradient between.
  var VIEWER_HUE = IS_LOCAL ? 30 : (30 + LOCALITY_DEPTH * rngRange(0, 330)); // blend toward amber as closer

  // Write seed info to bottom bar
  var bSeed = document.getElementById('b-seed');
  var bEra = document.getElementById('b-era');
  var bTense = document.getElementById('b-tense');
  var bReseed = document.getElementById('b-reseed');
  if (bSeed) bSeed.textContent = '#' + (SEED >>> 0).toString(16).toUpperCase().slice(0, 8);
  if (bEra) bEra.textContent = VIEWER_ERA;
  if (bTense) bTense.textContent = 'I=IS';
  if (bSeed) bSeed.onclick = function() {
    navigator.clipboard.writeText(location.href);
    bSeed.textContent = 'copied!';
    setTimeout(function() { bSeed.textContent = '#' + (SEED >>> 0).toString(16).toUpperCase().slice(0, 8); }, 1500);
  };
  if (bReseed) bReseed.onclick = function() {
    var u = new URL(location.href);
    u.searchParams.delete('seed');
    location.href = u.toString();
  };

    // write locality depth back
    S.LOCALITY_DEPTH = LOCALITY_DEPTH;
    S.LOCALITY_TIER = LOCALITY_TIER;
    S.membraneProbes = membraneProbes;
    S.zkAnchors = typeof zkAnchors !== 'undefined' ? zkAnchors : [];
    S.VIEWER_ERA = typeof VIEWER_ERA !== 'undefined' ? VIEWER_ERA : null;
    S.VIEWER_HUE = typeof VIEWER_HUE !== 'undefined' ? VIEWER_HUE : 0;
    S.probeMembraneDistance = probeMembraneDistance;
    S.registerZKAnchor = registerZKAnchor;
    if (typeof probeGolgiDistances === 'function') S.probeGolgiDistances = probeGolgiDistances;
    if (typeof probeEdge === 'function') S.probeEdge = probeEdge;
  };
}


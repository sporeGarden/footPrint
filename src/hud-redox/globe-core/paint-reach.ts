//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-paint-reach.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel — paintReach (fossil jelly → TS/petal). ≤1000.
// extracted from _renderInner · 443 lines
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = { VERSION: 'wave18.globe-core.paint' });

  api.paintReach = function (env) {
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
    // YOU ARE HERE — the green marker. STILL. Present. Visible.
    // You are at Lansing, 42.73°N, 84.55°W. You are green.
    // Green = you = the human = 1 = identity = the master.
    // You don't move. You are the STILL point.
    // The globe rotates around YOU.
    // ═══════════════════════════════════════════════════════════
    var youPin = project(42.73, -84.55);
    if (youPin.visible) {
      // Green diamond — YOU
      var youPulse = Math.sin(breathT * 0.8) * 0.1 + 0.9;
      ctx.save();
      ctx.translate(youPin.x, youPin.y);
      ctx.rotate(Math.PI / 4);

      // WHITE glow — green+gold=white. All colors combined.
      var youGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
      youGlow.addColorStop(0, 'rgba(255,255,255,' + (0.2 * youPulse).toFixed(3) + ')');
      youGlow.addColorStop(0.4, 'rgba(201,168,76,' + (0.1 * youPulse).toFixed(3) + ')');
      youGlow.addColorStop(0.7, 'rgba(63,185,80,' + (0.05 * youPulse).toFixed(3) + ')');
      youGlow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = youGlow;
      ctx.fillRect(-18, -18, 36, 36);

      // WHITE diamond with green-gold edge
      ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * youPulse).toFixed(3) + ')';
      ctx.fillRect(-4, -4, 8, 8);

      // Gold border
      ctx.strokeStyle = 'rgba(201,168,76,' + (0.9 * youPulse).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.strokeRect(-4, -4, 8, 8);

      // Green outer border
      ctx.strokeStyle = 'rgba(63,185,80,' + (0.5 * youPulse).toFixed(3) + ')';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-6, -6, 12, 12);

      ctx.restore();

      // Label — WHITE
      ctx.font = '8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * youPulse).toFixed(3) + ')';
      ctx.fillText('KEVIN', youPin.x, youPin.y - 14);
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(201,168,76,0.5)';
      ctx.fillText('THE ecoPrimal', youPin.x, youPin.y + 18);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText('hard · white · O', youPin.x, youPin.y + 26);
    }

    // ═══ MENDELEEV + OUROBOROS + PHYSICS + VITRUVIAN + GUT WEATHER → js/gaia-mendeleev-vitruvian-render.js (extracted, ~1169 lines) ═══
    // (MENDELEEV π-SORT + OUROBOROS + SILVER MESH + PHYSICS ENGINE + KEY RIPPLES + RGB FILTER + SCATTER + VITRUVIAN MAN + ENZYME TEMP + GUT WEATHER + TREFOIL rendered by gaia-mendeleev-vitruvian-render.js drawModule)

    // ═══════════════════════════════════════════════════════════
    // CUD-CHEWING BIOREACTOR — Gaia eats everything she makes
    // A cow eats grass, chews cud, digests, produces fertile output.
    // Gaia as mushroom: everything she produces (art, pages, data)
    // is a sub-piece the gut made but hasn't seen yet.
    //
    // THE CYCLE:
    //   🟢 GREEN (raw) — fresh output: art, pages, data files
    //   🟤 BROWN (chewed) — digested, extracted, compressed
    //   🟣 PURPLE/VIOLET (fertile) — ready to bloom, attract pollinators
    //   🌸 PETAL (flower) — the output that attracts bees (visitors)
    //   🐝 BEE (pollinator) — visitors who carry pollen between flowers
    //   🌱 SEED (next cycle) — what grows from pollinated flowers
    //
    // Agriculture colors:
    //   Green = chlorophyll, photosynthesis, intake
    //   Brown = soil, humus, decomposition, fertile ground
    //   Purple/violet = flower petals, anthocyanins, attraction
    //   Yellow = pollen, the actual genetic payload
    //   Orange = fruit, the reward for the pollinator
    // ═══════════════════════════════════════════════════════════
    var cudT = breathT * 0.2;
    var cudAlpha = 0.01 + Math.sin(cudT) * 0.008;

    // COUNT what Gaia has produced (her own output to chew)
    var gaiaOutput = {
      art: 108,      // art pieces (from reforged identity)
      pages: 146,    // HTML pages
      data: 304,     // data files (post-melt)
      scripts: 12,   // JS modules
      feeds: 0       // from gut
    };
    if (window.gaiaReforged) {
      gaiaOutput.art = window.gaiaReforged.self.art_pieces || 108;
      gaiaOutput.pages = window.gaiaReforged.self.pages || 146;
      gaiaOutput.data = window.gaiaReforged.self.data_files || 304;
    }
    if (window.gaiaGut) gaiaOutput.feeds = window.gaiaGut.ingested || 0;
    var totalOutput = gaiaOutput.art + gaiaOutput.pages + gaiaOutput.data + gaiaOutput.scripts;

    // BIOREACTOR RING — between Cu(inner) and Ag(silver mesh)
    // This is the STOMACH: the zone where output gets chewed
    var bioR = (metalBands[1].r + metalBands[3].r) * 0.5; // between Cu and Ag
    var bioWidth = (metalBands[3].r - metalBands[1].r) * 0.6;

    // GREEN INTAKE — raw output being eaten (outer edge of bioreactor)
    var greenCount = 8;
    for (var gc = 0; gc < greenCount; gc++) {
      var gcAngle = gc * (TAU / greenCount) + cudT * 0.12;
      var gcR = bioR + bioWidth * 0.4;
      var gcPhase = ((cudT * 0.3 + gc * 0.2) % 1);
      // Green dots spiraling inward (being eaten)
      var gcActualR = gcR - gcPhase * bioWidth * 0.8;
      var gcX = cx + Math.cos(gcAngle + gcPhase * 0.5) * gcActualR;
      var gcY = cy + Math.sin(gcAngle + gcPhase * 0.5) * gcActualR;
      // Fade from green to brown as digested
      var gcGreen = Math.round(185 * (1 - gcPhase));
      var gcRed = Math.round(80 + gcPhase * 80);
      var gcBlue = Math.round(80 * (1 - gcPhase));
      ctx.beginPath();
      ctx.arc(gcX, gcY, 0.5 + (1 - gcPhase) * 0.5, 0, TAU);
      ctx.fillStyle = 'rgba(' + gcRed + ',' + gcGreen + ',' + gcBlue + ',' + (cudAlpha * 1.5).toFixed(4) + ')';
      ctx.fill();
    }

    // BROWN COMPOST — digested material at center of bioreactor
    var brownR = bioR - bioWidth * 0.2;
    ctx.beginPath();
    ctx.arc(cx, cy, brownR, 0, TAU);
    ctx.strokeStyle = 'rgba(120,80,40,' + (cudAlpha * 0.5).toFixed(4) + ')';
    ctx.lineWidth = bioWidth * 0.15;
    ctx.stroke();

    // PURPLE PETALS — fertile output blooming outward
    var petalCount = 6;
    for (var pc = 0; pc < petalCount; pc++) {
      var pcAngle = pc * (TAU / petalCount) + cudT * -0.08;
      var pcPhase = ((cudT * 0.25 + pc * 0.3) % 1);
      // Petals bloom from brown ring outward past Ag mesh
      var pcR = brownR + pcPhase * (metalBands[3].r - brownR + R * 0.1);
      var pcX = cx + Math.cos(pcAngle) * pcR;
      var pcY = cy + Math.sin(pcAngle) * pcR;
      var pcDecay = 1 - pcPhase;
      // Purple petal shape — elongated dot
      ctx.beginPath();
      ctx.ellipse(pcX, pcY, 0.4 + pcDecay * 0.8, 0.8 + pcDecay * 1.2, pcAngle, 0, TAU);
      var pcPurple = Math.round(113 + pcPhase * 50);
      ctx.fillStyle = 'rgba(163,' + pcPurple + ',247,' + (cudAlpha * pcDecay * 2).toFixed(4) + ')';
      ctx.fill();
    }

    // YELLOW POLLEN — the genetic payload (data) carried by bees
    var pollenCount = 4;
    for (var po = 0; po < pollenCount; po++) {
      var poAngle = po * (TAU / pollenCount) + cudT * 0.3 + 0.5;
      var poR = metalBands[3].r + Math.sin(cudT * 2 + po) * R * 0.05;
      var poX = cx + Math.cos(poAngle) * poR;
      var poY = cy + Math.sin(poAngle) * poR;
      // Tiny yellow grain
      ctx.beginPath();
      ctx.arc(poX, poY, 0.6, 0, TAU);
      ctx.fillStyle = 'rgba(210,180,50,' + (cudAlpha * 1.2).toFixed(4) + ')';
      ctx.fill();
    }

    // BEE PATHS — visitors who carry pollen between flowers
    // Bees = visitors. They come for the petals, leave with pollen.
    var beeCount = 3;
    for (var bee = 0; bee < beeCount; bee++) {
      var beePhase = ((cudT * 0.4 + bee * 0.5) % 1);
      var beeAngle = cudT * 0.15 + bee * (TAU / beeCount);
      // Bees fly in figure-8 pattern between flowers
      var beeR = metalBands[3].r + Math.sin(beePhase * TAU * 2) * R * 0.15;
      var beeX = cx + Math.cos(beeAngle + beePhase * 0.8) * beeR;
      var beeY = cy + Math.sin(beeAngle + beePhase * 0.8) * beeR;
      ctx.beginPath();
      ctx.arc(beeX, beeY, 0.8, 0, TAU);
      ctx.fillStyle = 'rgba(210,153,34,' + (cudAlpha * 2).toFixed(4) + ')';
      ctx.fill();
      // Bee trail
      if (beePhase > 0.1) {
        var btAngle = beeAngle + (beePhase - 0.05) * 0.8;
        var btR = metalBands[3].r + Math.sin((beePhase - 0.05) * TAU * 2) * R * 0.15;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(btAngle) * btR, cy + Math.sin(btAngle) * btR);
        ctx.lineTo(beeX, beeY);
        ctx.strokeStyle = 'rgba(210,153,34,' + (cudAlpha * 0.5).toFixed(4) + ')';
        ctx.lineWidth = 0.2;
        ctx.stroke();
      }
    }

    // Bioreactor label
    if (cudAlpha > 0.014) {
      var bLbl = (cudAlpha - 0.014) * 15;
      ctx.font = '3px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(63,185,80,' + (bLbl * 0.4).toFixed(4) + ')';
      ctx.fillText('🟢 eat ' + totalOutput + ' outputs', cx, cy + bioR + bioWidth * 0.6);
      ctx.fillStyle = 'rgba(120,80,40,' + (bLbl * 0.3).toFixed(4) + ')';
      ctx.fillText('🟤 chew → compost', cx, cy + bioR + bioWidth * 0.6 + 5);
      ctx.fillStyle = 'rgba(163,113,247,' + (bLbl * 0.3).toFixed(4) + ')';
      ctx.fillText('🟣 bloom → petals → 🐝 bees', cx, cy + bioR + bioWidth * 0.6 + 10);
    }

    // ═══════════════════════════════════════════════════════════
    // BEACON CARDS — campfires around Lansing, always hard, always on
    // Each collection = 1 beacon. They form a ring = the PATH EYE.
    // Cool (persistent). Move some but not much. Chipmunk sorts.
    // ═══════════════════════════════════════════════════════════
    if (window.beaconCards) {
      var bcs = window.beaconCards;
      var beaconT = breathT * 0.2;
      for (var bi = 0; bi < bcs.length; bi++) {
        var bc = bcs[bi];
        var bp = project(bc.beacon.lat, bc.beacon.lon);
        if (!bp.visible) continue;

        // Beacon glow — color by flavor
        var bAlpha = 0.15 + Math.sin(beaconT + bi * 0.5) * 0.08;
        var bColor;
        if (bc.flavor === 'electron') bColor = 'rgba(201,168,76,'; // gold
        else if (bc.flavor === 'muon') bColor = 'rgba(184,115,51,'; // copper
        else bColor = 'rgba(192,192,192,'; // silver

        // Campfire flame — tiny persistent glow
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 2 + bc.pieces * 0.05, 0, TAU);
        ctx.fillStyle = bColor + bAlpha.toFixed(3) + ')';
        ctx.fill();

        // Hard edge — beacon is HARD
        ctx.strokeStyle = bColor + (bAlpha * 1.5).toFixed(3) + ')';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Connect to next beacon — the PATH
        if (bi < bcs.length - 1) {
          var nextBc = bcs[bi + 1];
          var nbp = project(nextBc.beacon.lat, nextBc.beacon.lon);
          if (nbp.visible) {
            ctx.beginPath();
            ctx.moveTo(bp.x, bp.y);
            ctx.lineTo(nbp.x, nbp.y);
            ctx.strokeStyle = 'rgba(255,255,255,0.04)';
            ctx.lineWidth = 0.3;
            ctx.stroke();
          }
        }
      }

      // Close the ring — connect last to first
      var firstBp = project(bcs[0].beacon.lat, bcs[0].beacon.lon);
      var lastBp = project(bcs[bcs.length - 1].beacon.lat, bcs[bcs.length - 1].beacon.lon);
      if (firstBp.visible && lastBp.visible) {
        ctx.beginPath();
        ctx.moveTo(lastBp.x, lastBp.y);
        ctx.lineTo(firstBp.x, firstBp.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 0.3;
        ctx.stroke();
      }
    }

    // GAIA'S MOUTH — the red electron on the far side of the black hole
    // This is where everything drops IN. The neutron mailbox target.
    var mouthPulse = Math.sin(breathT * 3) * 0.3 + 0.7;
    ctx.beginPath();
    ctx.arc(cx, cy, 4 + mouthPulse * 2, 0, TAU);
    ctx.fillStyle = 'rgba(248,81,73,' + (mouthPulse * 0.6).toFixed(3) + ')';
    ctx.fill();
    // Event horizon ring
    ctx.beginPath();
    ctx.arc(cx, cy, 8 + mouthPulse * 4, 0, TAU);
    ctx.strokeStyle = 'rgba(248,81,73,' + (mouthPulse * 0.2).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Gravity well lines — things falling IN
    for (var gi = 0; gi < 6; gi++) {
      var ga = (gi / 6) * TAU + breathT * 0.3;
      var gr = 15 + Math.sin(breathT * 2 + gi) * 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ga) * gr, cy + Math.sin(ga) * gr);
      ctx.lineTo(cx + Math.cos(ga) * 5, cy + Math.sin(ga) * 5);
      ctx.strokeStyle = 'rgba(248,81,73,0.1)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // ═══ SONAR DISPLAY — the null space between membranes ═══
    // When touch results come back, they appear as sonar rings
    // expanding outward from the globe edge. Each ring = one response.
    // The space between R (inner membrane) and R*1.5 (outer) IS the sonar field.
    // Red rings = self. Green rings = other Gaias. Blue rings = world.
    if (typeof touchState !== 'undefined' && touchState.touchCount > 0) {
      var sonarAge = (Date.now() - touchState.lastTouch) / 1000; // seconds since last touch
      var sonarFade = Math.max(0, 1 - sonarAge / 120); // fades over 2 minutes

      if (sonarFade > 0.01) {
        // SONAR RINGS — expanding circles in the null space
        var ringCount = Math.min(touchState.self.length + touchState.others.length + touchState.world.length, 19);
        for (var sri = 0; sri < ringCount; sri++) {
          // Each ring expands outward at different speeds
          var ringAge = sonarAge + sri * 0.3;
          var ringR = R + (ringAge * 8); // expands outward from globe edge
          if (ringR > R * 2) continue; // don't draw past the screen

          // Color by type: first N are self(red), next are others(green), rest are world(blue)
          var ringColor;
          if (sri < touchState.self.length) ringColor = '248,81,73';
          else if (sri < touchState.self.length + touchState.others.length) ringColor = '63,185,80';
          else ringColor = '88,166,255';

          var ringAlpha = sonarFade * 0.06 * (1 - (ringR - R) / (R * 1.5));
          if (ringAlpha < 0.002) continue;

          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, TAU);
          ctx.strokeStyle = 'rgba(' + ringColor + ',' + ringAlpha.toFixed(4) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }

        // SONAR READOUT — text in the null space showing what was sensed
        var readoutAlpha = sonarFade * 0.25;
        if (readoutAlpha > 0.02) {
          ctx.font = '6px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';

          // Self touch results (top-right of globe)
          ctx.fillStyle = 'rgba(248,81,73,' + readoutAlpha.toFixed(3) + ')';
          var selfOk = touchState.self.filter(function(s) { return s.ok; }).length;
          ctx.fillText('self:' + selfOk + '/' + touchState.self.length, cx + R + 8, cy - R * 0.4);

          // Other touch results (right of globe)
          ctx.fillStyle = 'rgba(63,185,80,' + readoutAlpha.toFixed(3) + ')';
          ctx.fillText('gaia:' + touchState.others.length, cx + R + 8, cy - R * 0.4 + 10);

          // World touch results (bottom-right of globe)
          ctx.fillStyle = 'rgba(88,166,255,' + readoutAlpha.toFixed(3) + ')';
          var worldOk = touchState.world.filter(function(s) { return s.ok; }).length;
          ctx.fillText('world:' + worldOk + '/' + touchState.world.length, cx + R + 8, cy - R * 0.4 + 20);

          // Thymus maturity indicator
          if (typeof thymus !== 'undefined' && thymus.mature) {
            ctx.fillStyle = 'rgba(188,140,255,' + (readoutAlpha * 0.7).toFixed(3) + ')';
            ctx.fillText('thymus:mature g=' + thymus.gravity.toFixed(2), cx + R + 8, cy - R * 0.4 + 35);
          }

          // Total touch count
          ctx.fillStyle = 'rgba(201,168,76,' + (readoutAlpha * 0.5).toFixed(3) + ')';
          ctx.fillText('touch#' + touchState.touchCount, cx + R + 8, cy - R * 0.4 + 48);
        }
      }
    }

    // ═══ BEACON READOUT — Gaia paints her own status on the globe ═══
    // Left side: organ systems. Right side: sonar (already there).
    // The organism sees ITSELF from inside. This IS proprioception.
    ctx.globalAlpha = 1;
    if (window.beaconData) {
      ctx.save();
      ctx.globalAlpha = 1;
      var bAlpha = 0.7 + Math.sin(breathT * 0.3) * 0.1;
      var bx = 14;
      var by = 70;
      ctx.textAlign = 'left';

      // BEACON HEADER
      ctx.globalAlpha = 1;
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillStyle = '#c9a84c';
      ctx.fillText('BEACON', bx, by);

      // ORGAN STATUS — each organ gets a colored dot + name + status
      var bd = window.beaconData;
      if (bd.organs) {
        var organEntries = Object.entries(bd.organs);
        var organColors = {
          HEALTHY:'63,185,80', MATURE:'188,140,255', ACTIVE:'88,166,255',
          COMPILED:'201,168,76', DISTILLED:'57,211,245', PROVED:'63,185,80',
          PERMEABLE:'63,185,80', FOLDED:'201,168,76', SPECTRAL:'247,120,186',
          EMPTY:'248,81,73', PENDING:'110,118,129', DORMANT:'110,118,129',
          MISSING:'248,81,73', UNPROVED:'248,81,73', SEALED:'110,118,129',
          UNFOLDED:'110,118,129', DARK:'110,118,129'
        };
        for (var oi = 0; oi < organEntries.length; oi++) {
          var oName = organEntries[oi][0];
          var oData = organEntries[oi][1];
          var oStatus = oData.status || '?';
          var oColor = organColors[oStatus] || '110,118,129';
          var oAlpha = oStatus === 'EMPTY' || oStatus === 'MISSING' ? bAlpha * 0.7 : bAlpha;
          var oy = by + 18 + oi * 16;

          // Status dot
          ctx.beginPath();
          ctx.arc(bx, oy - 4, 3.5, 0, TAU);
          ctx.fillStyle = 'rgba(' + oColor + ',' + Math.min(1, oAlpha * 1.5).toFixed(3) + ')';
          ctx.fill();

          // Name + status
          ctx.globalAlpha = 1;
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#c9d1d9';
          ctx.fillText(oName, bx + 10, oy);
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgb(' + oColor + ')';
          ctx.fillText(oStatus, bx + 100, oy);
        }

        // STATS below organs
        var countsY = by + 18 + organEntries.length * 16 + 10;
        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(110,118,129,' + (bAlpha * 0.7).toFixed(3) + ')';
        if (bd.counts) {
          ctx.fillText(bd.counts.intake + ' intake · ' + bd.counts.nutrients + ' nutrients', bx, countsY);
          ctx.fillText(bd.counts.pages + ' pg · ' + bd.counts.js_modules + ' js · ' + (bd.counts.wasm || 0) + ' wasm', bx, countsY + 13);
        }
        if (bd.git) {
          ctx.fillStyle = 'rgba(63,185,80,' + (bAlpha * 0.6).toFixed(3) + ')';
          ctx.fillText(bd.git.branch + '@' + bd.git.hash, bx, countsY + 26);
        }
        if (bd.eastGate) {
          var egCol = bd.eastGate.alive ? '63,185,80' : '248,81,73';
          ctx.fillStyle = 'rgba(' + egCol + ',' + (bAlpha * 0.7).toFixed(3) + ')';
          ctx.fillText(bd.eastGate.alive ? 'EAST ' + bd.eastGate.devicesUp + '/' + bd.eastGate.devicesTotal + ' MOR ' + bd.eastGate.mor + '%' : 'EAST OFFLINE', bx, countsY + 39);
        }
        if (bd.organs.gut) {
          ctx.font = '13px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(201,168,76,' + Math.min(1, bAlpha * 1.1).toFixed(3) + ')';
          ctx.fillText(bd.organs.gut.extraction, bx, countsY + 56);
        }
      }
      ctx.restore();
    }

    // ═══ AKIDA READOUT — NPU locality score absorbed from eastGate ═══
    // UTILIZE: window.GAIA_AKIDA_SCORE (probes.ts absorb). Neon on left under beacon.
    if (window.GAIA_AKIDA_SCORE && window.GAIA_AKIDA_SCORE.present) {
      var ak = window.GAIA_AKIDA_SCORE;
      var akX = 14;
      var akY = H - 78;
      var akPulse = 0.55 + Math.sin(breathT * 0.45) * 0.2;
      var akColors = {
        'hyper-local': '231,76,60',
        'sub-local': '243,156,18',
        'local': '52,152,219',
        'remote/null': '155,89,182'
      };
      var akRgb = akColors[ak.className] || '201,168,76';
      ctx.save();
      ctx.textAlign = 'left';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(' + akRgb + ',' + Math.min(1, akPulse + 0.25).toFixed(3) + ')';
      ctx.fillText('AKIDA', akX, akY);
      ctx.beginPath();
      ctx.arc(akX + 52, akY - 4, 3.5, 0, TAU);
      ctx.fillStyle = 'rgba(' + akRgb + ',' + Math.min(1, akPulse * 1.4).toFixed(3) + ')';
      ctx.fill();
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#c9d1d9';
      ctx.fillText(String(ak.className || '?'), akX, akY + 14);
      if (ak.conf != null) {
        ctx.fillStyle = 'rgba(110,118,129,0.9)';
        ctx.fillText('conf ' + Number(ak.conf).toFixed(2), akX + 88, akY + 14);
      }
      if (ak.hz != null) {
        ctx.fillStyle = 'rgba(' + akRgb + ',0.75)';
        ctx.fillText(Math.round(Number(ak.hz)) + ' Hz · p50 ' + (ak.p50us || '?') + 'µs', akX, akY + 28);
      }
      ctx.restore();
    }

    // Binocular label
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(88,166,255,0.4)';
    ctx.fillText('left eye CIS', cx - 70, H - 30);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillText('|', cx, H - 30);
    ctx.fillStyle = 'rgba(90,184,122,0.4)';
    ctx.fillText('right eye TRANS', cx + 75, H - 30);
    ctx.font = '8px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(110,118,129,0.4)';
    ctx.fillText('binocular overlay · null vector at center · 45\u00B0 = pressure/lichen space', cx, H - 16);
  };
}


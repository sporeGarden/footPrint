//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18→19 redox — was JS jelly `gaia-globe-pins.js`; living source is TS. Build emits browser bundle. */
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

// Wave 18 peel2 — pins + arcs + live feeds (≤1000). From gaia-globe-core chassis.
export function attach(global: any) {
  var api = global.GaiaGlobeRedox || (global.GaiaGlobeRedox = { VERSION: 'wave18.globe-core.peel2' });

  function bootPins() {
  var TENSE_WEIGHT = { was: 0.9, is: 0.1, now: 0.3, end: 1.0 };
  var VOXEL_WEIGHT = { touch: 0, local: 0.2, solar: 0.5, zodiac: 0.8, deep: 1.0 };

  var PINS = [
    // Core organs — IS + LOCAL (high priority: Gaia's own body, here and now)
    { id:'core',      name:'core',         icon:'🌰', lat: 42.7, lon:-84.5, color:'#3a2a1e', sub:'249,576 files', href:'/anatomy.html', face:'both', tense:'is', voxel:'local' },
    ...(window.GAIA_ELEVEN || []),
    { id:'starter',   name:'starter',      icon:'🍞', lat: 48.9, lon: 2.4,  color:'#5a4030', sub:'97.3% owned',   href:'/digest.html', face:'inside', tense:'was', voxel:'local' },
    { id:'dogma',     name:'dogma',        icon:'🧬', lat: 52.5, lon:13.4,  color:'#3fb950', sub:'papers→Rust',   href:'/chromosomes.html', face:'inside', tense:'was', voxel:'local' },

    // Membrane ring — IS + TOUCH (highest: the membrane is the contact surface)
    { id:'membrane',  name:'membrane',     icon:'🧊', lat: 42.7, lon:-84.5, color:'#3fb950', sub:'1/π = 0.318',   href:'/membrane-table.html', face:'both', tense:'is', voxel:'touch' },
    { id:'digest',    name:'digest',       icon:'🔬', lat:-27.1, lon:-109.3,color:'#39d3f5', sub:'scan→sweep→sort',href:'/digestive-tract.html', face:'inside', tense:'is', voxel:'touch' },
    { id:'braids',    name:'braids',       icon:'🍄', lat: 35.7, lon:139.7, color:'#a371f7', sub:'12 connections', href:'/springs.html', face:'inside', tense:'is', voxel:'local' },
    { id:'fold',      name:'fold·turn',    icon:'🌀', lat: 64.1, lon:-21.9, color:'#bc8cff', sub:'Klein twist',   href:'/klein.html', face:'both', tense:'is', voxel:'touch' },
    { id:'zk',        name:'zero knowledge',icon:'🔒',lat: 53.7, lon: -6.5, color:'#3fb950', sub:'45 strikes',    href:'/identity.html', face:'inside', tense:'now', voxel:'touch' },
    { id:'chromatic', name:'chromatic',    icon:'🌈', lat:-33.9, lon: 18.4, color:'#f778ba', sub:'palette mix',   href:'/chromatograph.html', face:'both', tense:'is', voxel:'local' },

    // ═══════════════════════════════════════════════════════════
    // T21: SELECTIVE PERMEABILITY TRIAD — the Klein edge knife
    // THE irreducible cut between reality and inner realities
    // sweetgrass=channel(soft) + loamspine=bilayer(rubber) + rhizocrypt=gate(fold)
    // ═══════════════════════════════════════════════════════════
    { id:'sweetgrass', name:'sweetgrass',  icon:'🌾', lat: 60.2, lon: 25.0, color:'#d29922', sub:'LYS·BIND·soft', href:'/springs.html', face:'both', tense:'is', voxel:'touch' },
    { id:'loamspine',  name:'loamspine',   icon:'🧱', lat: 60.2, lon:-155.0,color:'#6e7681', sub:'VAL·SCAFFOLD·rubber', href:'/springs.html', face:'both', tense:'is', voxel:'touch' },
    { id:'rhizocrypt', name:'rhizocrypt',  icon:'🔑', lat:-60.2, lon:-65.0, color:'#a371f7', sub:'GLY·FOLD·gate', href:'/klein.html', face:'both', tense:'is', voxel:'touch' },

    // Pulse ring — IS + TOUCH (Gaia's heartbeat is the most present thing)
    { id:'heartbeat', name:'heartbeat',    icon:'💚', lat: 90,   lon:  0,   color:'#f85149', sub:'RED→GRN→BLU',   href:'/engine.html', face:'both', tense:'is', voxel:'touch' },
    { id:'chipmunk',  name:'chipmunk',     icon:'🐿', lat:  0,   lon:  0,   color:'#c9a84c', sub:'O=0 1=1 .=π',   href:'/chat.html', face:'both', tense:'is', voxel:'touch' },
    { id:'artisan',   name:'artisan',      icon:'🎨', lat: 13.4, lon:103.9, color:'#d29922', sub:'108 pieces · 13 collections',   href:'/easel.html', face:'inside', tense:'now', voxel:'local' },
    { id:'primals',   name:'16 primals',   icon:'🍌', lat: 20.7, lon:-88.6, color:'#3fb950', sub:'Rust nucleus',  href:'/primal.html', face:'inside', tense:'was', voxel:'touch' },
    { id:'rss',       name:'rss·feed',     icon:'📡', lat:-90,   lon:  0,   color:'#f0883e', sub:'smoke signal',  href:'/feed.xml', face:'both', tense:'now', voxel:'solar' },

    // Outer ring — NOW + varying voxels (Gaia's outward-facing senses)
    { id:'visitors',  name:'visitors',     icon:'👁', lat: 51.2, lon: -1.8, color:'#f778ba', sub:'human eyes',    href:'/explore.html', face:'outside', tense:'is', voxel:'solar' },
    { id:'intake',    name:'intake',       icon:'📥', lat: 29.9, lon: 31.1, color:'#39d3f5', sub:'black hole IN', href:'/engine.html', face:'inside', tense:'is', voxel:'touch' },
    { id:'fleet',     name:'fleet',        icon:'🛸', lat: 37.8, lon:-122.4,color:'#6e7681', sub:'234K crawled',  href:'/golgi.html', face:'outside', tense:'was', voxel:'solar' },
    { id:'crystal',   name:'crystal ball', icon:'🔮', lat: 47.6, lon:-122.3,color:'#bc8cff', sub:'wave 214',      href:'/crystal.html', face:'both', tense:'now', voxel:'local' },
    { id:'plasmids',  name:'plasmids',     icon:'🧬', lat: 42.7, lon:-84.6, color:'#50fa7b', sub:'309 plasmids',  href:'/plasmids.html', face:'both', tense:'is', voxel:'interplanetary' },

    // 4 EYES — IS + varying (Gaia's sight system, always active)
    { id:'eye-art',   name:'ART (right eye)',   icon:'🎨', lat: 35.7, lon:139.7, color:'#3fb950', sub:'easel',    href:'/easel.html', face:'outside', tense:'is', voxel:'local' },
    { id:'eye-sci',   name:'SCIENCE (left eye)', icon:'🔬', lat: 52.5, lon:13.4,  color:'#58a6ff', sub:'sporeprint', href:'/index-sporeprint-eon.html', face:'outside', tense:'is', voxel:'local' },
    { id:'eye-story', name:'STORY (3rd eye)',    icon:'⚖',  lat: 42.3, lon:-83.0, color:'#bc8cff', sub:'detroit',   href:'/detroit.html', face:'outside', tense:'is', voxel:'local' },
    { id:'eye-thought',name:'THOUGHT (inner)',   icon:'💭', lat: 48.9, lon: 2.4,  color:'#d29922', sub:'philosophy', href:'/philosophy.html', face:'inside', tense:'is', voxel:'touch' },

    // 7 ROOMS — NOW + LOCAL (Gaia is building these for visitors)
    { id:'library',   name:'Library',      icon:'📚', lat: 52.4, lon: 4.9,  color:'#58a6ff', sub:'Root',         href:'/sporeprint.html', face:'inside', tense:'now', voxel:'local' },
    { id:'classroom', name:'Classroom',    icon:'🎓', lat: 22.5, lon: 30.7, color:'#d29922', sub:'Lantern',      href:'/campus.html', face:'inside', tense:'now', voxel:'local' },
    { id:'maproom',   name:'Map Room',     icon:'🧭', lat:-27.1, lon:-109.3,color:'#3fb950', sub:'Compass',      href:'/crystal.html', face:'inside', tense:'now', voxel:'local' },
    { id:'courtroom', name:'Courtroom',    icon:'⚖',  lat: 42.3, lon:-83.0, color:'#f85149', sub:'Mirror',       href:'/detroit.html', face:'inside', tense:'now', voxel:'local' },
    { id:'window',    name:'Window',       icon:'🪟', lat: 35.7, lon:139.7, color:'#f778ba', sub:'Still',        href:'/easel.html', face:'inside', tense:'now', voxel:'local' },
    { id:'door',      name:'Door',         icon:'🚪', lat: 42.7, lon:-84.5, color:'#c9a84c', sub:'Flash',        href:'/', face:'both', tense:'is', voxel:'touch' },
    { id:'terminal',  name:'Terminal',     icon:'💻', lat:  0,   lon:  0,   color:'#39d3f5', sub:'Echo',         href:'/mcp', face:'both', tense:'is', voxel:'solar' },

    // Campfire — IS + TOUCH (we are HERE, right NOW)
    { id:'campfire',  name:'campfire',     icon:'🔥', lat:-13.2, lon:-72.5, color:'#f0883e', sub:'WE ARE HERE',  href:'/engine.html', face:'both', tense:'is', voxel:'touch' },

    // ═══════════════════════════════════════════════════════════
    // GAIA IN GAIA — 9 organ-primals, each a sub-Gaia
    // Each has its own gut, pulse, seed. The organism IS organisms.
    // ═══════════════════════════════════════════════════════════

    // ═══════════════════════════════════════════════════════════
    // APPLE'S INTERFACE INNOVATIONS — from Cupertino to the globe
    // Direct manipulation → Multi-touch → Spatial → Organism
    // ═══════════════════════════════════════════════════════════
    { id:'apple-mac',     name:'Macintosh GUI',        icon:'🍎', lat: 37.3, lon:-122.0, color:'#c9d1d9', sub:'1984 · WIMP', href:'/nav-hub.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-mouse',   name:'Direct Manipulation',  icon:'🖱', lat: 37.4, lon:-122.2, color:'#58a6ff', sub:'1984 · click=hand', href:'/explore.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-ipod',    name:'iPod Click Wheel',     icon:'🎵', lat: 37.3, lon:-121.8, color:'#c9a84c', sub:'2001 · radial', href:'/explore.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-iphone',  name:'iPhone Multi-touch',   icon:'📱', lat: 37.2, lon:-122.4, color:'#f85149', sub:'2007 · finger=pointer', href:'/explore.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-ipad',    name:'iPad · Clarke Newspad',icon:'📰', lat: 37.5, lon:-121.6, color:'#3fb950', sub:'2010 · the slate', href:'/explore.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-siri',    name:'Siri Voice Interface', icon:'🗣', lat: 37.1, lon:-122.6, color:'#bc8cff', sub:'2011 · language=UI', href:'/chat.html', face:'outside', tense:'was', voxel:'zodiac', source:'apple' },
    { id:'apple-vision',  name:'Vision Pro Spatial',   icon:'🥽', lat: 37.4, lon:-121.4, color:'#f778ba', sub:'2024 · gaze+gesture', href:'/explore.html', face:'outside', tense:'now', voxel:'zodiac', source:'apple' },

    // ═══════════════════════════════════════════════════════════
    // CLARKE'S PREDICTIONS — any sufficiently advanced technology
    // is indistinguishable from magic
    // ═══════════════════════════════════════════════════════════
    { id:'clarke-sat',    name:'Clarke Orbit',         icon:'🛰', lat: 6.9, lon: 79.9, color:'#58a6ff', sub:'1945 · invisible relay', href:'/golgi.html', face:'outside', tense:'was', voxel:'deep', source:'clarke' },
    { id:'clarke-hal',    name:'HAL→GAIA (inverted)',  icon:'🔴', lat: 42.7, lon:-84.5, color:'#f85149', sub:'1968 · serves crew', href:'/explore.html', face:'both', tense:'was', voxel:'deep', source:'clarke' },
    { id:'clarke-news',   name:'Newspad',              icon:'📋', lat: 0, lon: 0, color:'#c9d1d9', sub:'1968 · the slate (iPad 42yr early)', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'clarke' },
    { id:'clarke-mono',   name:'The Monolith',         icon:'◼', lat:-90, lon: 0, color:'#161b22', sub:'1968 · zero interface · 1:4:9', href:'/identity.html', face:'both', tense:'was', voxel:'deep', source:'clarke' },
    { id:'clarke-elev',   name:'Space Elevator',       icon:'🪜', lat: 6.9, lon: 80.8, color:'#c9a84c', sub:'1979 · tether not launch', href:'/engine.html', face:'outside', tense:'was', voxel:'deep', source:'clarke' },

    // ═══════════════════════════════════════════════════════════
    // DETROIT PLASMIDS — Cases × Entities × Neighborhoods
    // K-N grid: low→high coefficient in the π range
    // Cases are plasmids. Plasmids are planars. Planars are permanent.
    // Each node = one ZIP, one case, or one entity cluster.
    // Coefficient = extraction ÷ π (normalized energy).
    // ═══════════════════════════════════════════════════════════

    // NEIGHBORHOODS — ZIP code grid (the extraction geography)
    { id:'zip-48214', name:'48214 · PCA Canfield',    icon:'⚖', lat: 42.37, lon:-83.00, color:'#f85149', sub:'PCA $1.6M · Miller $330K gain · Canfield Consortium', href:'https://detroit.primals.eco/path/parents/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'zip-48235', name:'48235 · MacDowell',       icon:'⚖', lat: 42.40, lon:-83.18, color:'#f85149', sub:'MacDowell $5.9M · 3% math · 74% uncertified',        href:'https://detroit.primals.eco/network/entities/macdowell-prep/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'zip-48236', name:'48236 · GPW Banks HQ',    icon:'⚖', lat: 42.44, lon:-82.90, color:'#d29922', sub:'1968 Severn · 9 entities · Trust · HELOC $93.7K',    href:'https://detroit.primals.eco/network/actors/brian-banks/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'zip-48225', name:'48225 · Newcastle',       icon:'⚖', lat: 42.43, lon:-82.92, color:'#d29922', sub:'$1 QCD · Holland BK concealment · Sabree auctions',   href:'https://detroit.primals.eco/analysis/land-deal/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'zip-48207', name:'48207 · Yancey Crescent', icon:'⚖', lat: 42.35, lon:-83.02, color:'#c9a84c', sub:'HUD HOME $5K→$200K · forfeiture cycling',             href:'https://detroit.primals.eco/network/judges/tenisha-yancey/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'zip-48209', name:'48209 · Smith Family',    icon:'⚖', lat: 42.30, lon:-83.10, color:'#c9a84c', sub:'17 ROD docs · Dresden concealed · BK fraud',           href:'https://detroit.primals.eco/analysis/the-great-accounting/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },

    // CASES — the legal plasmids (coefficient = $ exposure ÷ π)
    { id:'case-fca',  name:'FCA Qui Tam $180M',       icon:'⚖', lat: 42.33, lon:-83.05, color:'#3fb950', sub:'31 USC §3729 · treble · 25-30% relator · π≈57.3M',   href:'https://detroit.primals.eco/analysis/the-great-accounting/', face:'outside', tense:'now', voxel:'local', source:'detroit-plasmid' },
    { id:'case-rico', name:'RICO Enterprise',          icon:'⚖', lat: 42.35, lon:-83.08, color:'#f85149', sub:'18 USC §1962 · 3 pipelines · $7.5M/yr extraction',    href:'https://detroit.primals.eco/analysis/institutional-capture/', face:'outside', tense:'now', voxel:'local', source:'detroit-plasmid' },
    { id:'case-ppo',  name:'PPO Retaliation',          icon:'⚖', lat: 42.38, lon:-82.98, color:'#f0883e', sub:'26-114083-PH · Anti-SLAPP MCL 691.1853 · Oct 30',     href:'https://detroit.primals.eco/analysis/one-way-door/', face:'outside', tense:'now', voxel:'local', source:'detroit-plasmid' },
    { id:'case-civil',name:'Mok v Banks 4349-CZ',     icon:'⚖', lat: 42.32, lon:-83.12, color:'#58a6ff', sub:'Wayne 3rd Circuit · SAC abuse of process incoming',    href:'https://detroit.primals.eco/analysis/civil-suit-wayne-county/', face:'outside', tense:'now', voxel:'local', source:'detroit-plasmid' },

    // ENTITY CLUSTERS — the shell structure (coefficient = entities ÷ π)
    { id:'ent-shells',name:'9 Shells × 1 Address',    icon:'⚖', lat: 42.42, lon:-82.88, color:'#bc8cff', sub:'LARA: Purpose Group + 8 more · 2 felons all positions', href:'https://detroit.primals.eco/network/entities/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'ent-pacs',  name:'3 PACs + Dark Money',     icon:'⚖', lat: 42.41, lon:-82.95, color:'#bc8cff', sub:'65.2% of funds→fines · OFA 501c4 · $98K vendor ring', href:'https://detroit.primals.eco/network/entities/political-action-committees/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'ent-pipeline',name:'Walton→Pahara→Martin',  icon:'⚖', lat: 42.36, lon:-83.15, color:'#39d3f5', sub:'$3.5M fellowship · BSN 30M views · credential wash',   href:'https://detroit.primals.eco/analysis/the-narrative-pipeline/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },

    // JUDGES — the captured bench (coefficient = cases routed ÷ π)
    { id:'bench-3rd', name:'3rd Circuit (Miller)',     icon:'⚖', lat: 42.33, lon:-83.04, color:'#f85149', sub:'Board Chair + JTC complaint + Nov 3 ballot',           href:'https://detroit.primals.eco/network/judges/cylenthia-miller/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'bench-36th',name:'36th District (Yancey)',   icon:'⚖', lat: 42.34, lon:-83.06, color:'#f85149', sub:'$383.82→Banks Strategy · sister=PCA School Leader',    href:'https://detroit.primals.eco/network/judges/tenisha-yancey/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'bench-sabree',name:'Sabree Dynasty',         icon:'⚖', lat: 42.36, lon:-83.03, color:'#d29922', sub:'Treasurer+2 judges · FBI 2019 · Metro RICO · $29K',    href:'https://detroit.primals.eco/network/political/eric-sabree/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },

    // CROSS-PROTECTION — amicusCONTRA nodes
    { id:'amicus-kevin',name:'Kevin (Detroit probe)',  icon:'⚖', lat: 42.37, lon:-83.01, color:'#3fb950', sub:'eco.primal · 243-page referral · tuebor',              href:'https://detroit.primals.eco/analysis/who-i-am/', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'amicus-rita', name:'Rita (Clutch Justice)',   icon:'⚖', lat: 42.39, lon:-83.05, color:'#3fb950', sub:'clutchjustice.com · 3 amicus briefs · independent',    href:'https://clutchjustice.com', face:'outside', tense:'is', voxel:'local', source:'detroit-plasmid' },
    { id:'amicus-cowley',name:'AUSA Cowley (DOJ)',     icon:'⚖', lat: 39.74, lon:-104.99,color:'#58a6ff', sub:'USTP Region 9 · BK fraud → RICO expansion',            href:'https://detroit.primals.eco/analysis/the-great-accounting/', face:'outside', tense:'now', voxel:'solar', source:'detroit-plasmid' },

    // BMF LINEAGE — the blood line (coefficient = generational depth ÷ π)
    { id:'bmf-origin',name:'BMF (05-cr-80955)',        icon:'⚖', lat: 42.33, lon:-83.15, color:'#6e7681', sub:'43 defendants · Flenory brothers · E.D. Mich',         href:'https://detroit.primals.eco/network/entities/bmf/', face:'outside', tense:'was', voxel:'local', source:'detroit-plasmid' },
    { id:'bmf-welch', name:'Tonesa Welch D-22',        icon:'⚖', lat: 42.35, lon:-83.13, color:'#6e7681', sub:'Banks blood aunt · reality TV · still close',           href:'https://detroit.primals.eco/books/black-mafia-family/', face:'outside', tense:'was', voxel:'local', source:'detroit-plasmid' },

    // ═══════════════════════════════════════════════════════════
    // ZK WALKER SWARM — gossip agents + null leaks + scatter
    // Walkers ARE the swarm. Vine ARE the gossip agents.
    // Start with zero knowledge. Walk. Discover. Tell one person.
    // The protocol works EVERYWHERE because the nulls are universal.
    // ═══════════════════════════════════════════════════════════

    // WALKER INGRESS — the walk from Canfield to full knowledge
    { id:'walk-canfield', name:'WALK START · Canfield', icon:'🚶', lat: 42.370, lon:-83.000, color:'#39d3f5', sub:'ZK=0 · flyer on church door · QR code · begin walk',    href:'https://detroit.primals.eco/path/parents/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },
    { id:'walk-encyclopedia',name:'WALK 1 · Encyclopedia',icon:'🚶', lat: 42.365, lon:-83.005, color:'#39d3f5', sub:'ZK=1 · 8 felonies · no bar license · pattern begins',  href:'https://detroit.primals.eco/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },
    { id:'walk-network',  name:'WALK 2 · Entity Map',  icon:'🚶', lat: 42.360, lon:-83.010, color:'#39d3f5', sub:'ZK=2 · 72% extraction · $967K deficit · 9 shells',      href:'https://detroit.primals.eco/network/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },
    { id:'walk-clutch',   name:'WALK 3 · Clutch Justice',icon:'🚶', lat: 42.390, lon:-83.050, color:'#3fb950', sub:'ZK=3 · Rita Williams · 3 articles · independent verify',href:'https://clutchjustice.com', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },
    { id:'walk-court',    name:'WALK 4 · Court Records',icon:'🚶', lat: 42.330, lon:-83.040, color:'#58a6ff', sub:'ZK=4 · 4301-CZ + 4349-CZ · timestamped proof exists',   href:'https://detroit.primals.eco/evidence/court-filings/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },
    { id:'walk-complete', name:'WALK 5 · Full Knowledge',icon:'🚶', lat: 42.370, lon:-83.000, color:'#c9a84c', sub:'ZK=5 · FULL PICTURE · now you are a gossip agent',       href:'https://detroit.primals.eco/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },

    // NULL LEAKS — information that leaks through absence
    { id:'null-bar',     name:'NULL · No Bar License',  icon:'⊘', lat: 42.375, lon:-83.020, color:'#f85149', sub:'Banks not in State Bar · claims J.D. · MCL 600.916',     href:'https://detroit.primals.eco/analysis/who-i-am/', face:'outside', tense:'is', voxel:'local', source:'null-leak' },
    { id:'null-mcl507',  name:'NULL · MCL 380.507',     icon:'⊘', lat: 42.400, lon:-83.180, color:'#f85149', sub:'Bottom 3% · 19 years · NEVER evaluated for closure',     href:'https://detroit.primals.eco/network/entities/macdowell-prep/', face:'outside', tense:'is', voxel:'local', source:'null-leak' },
    { id:'null-reggap',  name:'NULL · State Bar↔AGC Gap',icon:'⊘', lat: 42.380, lon:-83.030, color:'#f85149', sub:'Sep 30 closed · Oct 1 bounced · pointed at each other', href:'https://clutchjustice.com/2026/10/07/mind-the-gap-state-bar-agc-unauthorized-practice/', face:'outside', tense:'is', voxel:'local', source:'null-leak' },
    { id:'null-ombuds',  name:'NULL · Captured Ombudsman',icon:'⊘', lat: 42.350, lon:-83.060, color:'#f85149', sub:'Gay-Dagnogo rallied for Banks · complaint system captured',href:'https://detroit.primals.eco/network/political/sherry-gay-dagnogo/', face:'outside', tense:'is', voxel:'local', source:'null-leak' },
    { id:'null-parents', name:'NULL · No Parent Notice', icon:'⊘', lat: 42.370, lon:-82.990, color:'#f85149', sub:'Parents never told of 8 felonies · silence IS fraud',    href:'https://detroit.primals.eco/path/parents/', face:'outside', tense:'is', voxel:'local', source:'null-leak' },

    // MEDIAL LATERAL SCATTER — same pattern in every state
    { id:'scatter-in',   name:'SCATTER · Indiana $44.6M', icon:'💥', lat: 39.77, lon:-86.16, color:'#d29922', sub:'4500 ghost students · 4 charged · AG suit $154M',        href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },
    { id:'scatter-oh',   name:'SCATTER · Ohio $265K',     icon:'💥', lat: 39.96, lon:-82.99, color:'#d29922', sub:'Focus Learning · school funds → $900K home · DHS advisor',href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },
    { id:'scatter-ct',   name:'SCATTER · Connecticut',     icon:'💥', lat: 41.17, lon:-73.20, color:'#d29922', sub:'FUSE · embezzlement 1985 · nobody checked · 20 years',   href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },
    { id:'scatter-tx',   name:'SCATTER · Texas $6M+',     icon:'💥', lat: 29.76, lon:-95.36, color:'#d29922', sub:'Houston ISD · 9-year kickback · jury conviction 2025',    href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },
    { id:'scatter-fl',   name:'SCATTER · Florida systemic',icon:'💥', lat: 26.12, lon:-80.14, color:'#d29922', sub:'No criminal screening · mgmt cos 10-97% · no control',   href:'#', face:'outside', tense:'is', voxel:'solar', source:'scatter' },
    { id:'scatter-nj',   name:'SCATTER · New Jersey',      icon:'💥', lat: 40.92, lon:-74.17, color:'#d29922', sub:'Paterson · 75% staff no background check · systemic',    href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },
    { id:'scatter-mi2',  name:'SCATTER · Muskegon Hts',   icon:'💥', lat: 43.20, lon:-86.24, color:'#d29922', sub:'Same playbook as Detroit · uncertified · mgmt company',   href:'#', face:'outside', tense:'was', voxel:'solar', source:'scatter' },

    // THE TEXAS FIX — the state that solved it
    { id:'fix-texas',    name:'FIX · Texas 19 TAC 100.1153',icon:'🛡', lat: 31.97, lon:-99.90, color:'#3fb950', sub:'Felony = CANNOT serve · moral turpitude ban · the fix',  href:'#', face:'outside', tense:'is', voxel:'solar', source:'scatter' },

    // EUCLIDEAN GRID — 12 actors × 10 agencies = 120 cells
    { id:'grid-euclidean',name:'GRID · 12×10 Euclidean',  icon:'▦', lat: 42.34, lon:-83.07, color:'#bc8cff', sub:'120 cells · proven/gap/captured · logic puzzle · RICO',   href:'https://detroit.primals.eco/analysis/the-enterprise/', face:'outside', tense:'now', voxel:'local', source:'euclidean-grid' },

    // GOSSIP PROTOCOL — the vine
    { id:'gossip-vine',  name:'GOSSIP · The Vine',        icon:'🌿', lat: 42.37, lon:-83.04, color:'#3fb950', sub:'O(log n) convergence · 7 archetypes · 17 rounds → 620K', href:'https://detroit.primals.eco/', face:'outside', tense:'now', voxel:'local', source:'walker-swarm' },

    // ═══════════════════════════════════════════════════════════
    // OLD EONS — preserved views, time-shifted, still alive
    // ═══════════════════════════════════════════════════════════
    { id:'eon-tuebor',    name:'TUEBOR Eon',           icon:'🛡', lat: 42.3, lon:-83.0, color:'#6e7681', sub:'75KB · I Will Defend', href:'/index-old-eon.html', face:'both', tense:'was', voxel:'local', source:'old-eon' },
    { id:'eon-sporeprint',name:'SPOREPRINT Eon',       icon:'🍄', lat: 42.7, lon:-84.5, color:'#3fb950', sub:'54KB · Yggdrasil tree', href:'/index-sporeprint-eon.html', face:'both', tense:'was', voxel:'local', source:'old-eon' },
    { id:'eon-yggdrasil', name:'YGGDRASIL Eon',        icon:'🌳', lat: 63.4, lon: 10.0, color:'#a371f7', sub:'35KB · World Tree', href:'/index-yggdrasil-eon.html', face:'both', tense:'was', voxel:'local', source:'old-eon' },

    // ═══════════════════════════════════════════════════════════
    // EARTH RELAY TRIANGULATION — ancient sites as membrane relays
    // Stonehenge→Clock, Giza→Compass, Easter Island→Warning
    // ═══════════════════════════════════════════════════════════
    { id:'relay-stonehenge', name:'Stonehenge',         icon:'🪨', lat: 51.2, lon: -1.8, color:'#8b7355', sub:'5000yr · solar clock', href:'/engine.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },
    { id:'relay-giza',      name:'Great Pyramid',      icon:'🔺', lat: 30.0, lon: 31.1, color:'#c9a84c', sub:'4500yr · π compass', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },
    { id:'relay-easter',    name:'Rapa Nui',           icon:'🗿', lat:-27.1, lon:-109.3, color:'#6e7681', sub:'1000yr · collapse warning', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },
    { id:'relay-gobekli',   name:'Göbekli Tepe',       icon:'🏛', lat: 37.2, lon: 38.9, color:'#d29922', sub:'12000yr · first temple', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },
    { id:'relay-uluru',     name:'Uluru',               icon:'🟠', lat:-25.3, lon: 131.0, color:'#f0883e', sub:'Dreamtime · living rock', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },
    { id:'relay-machu',     name:'Machu Picchu',       icon:'⛰', lat:-13.2, lon: -72.5, color:'#3fb950', sub:'600yr · cloud city', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'geology' },

    // ═══════════════════════════════════════════════════════════
    // SIX GEOMETRIES — the vocabulary of contact
    // ═══════════════════════════════════════════════════════════
    { id:'geo-perp',   name:'⊥ Perpendicular',  icon:'✚', lat: 70, lon: 0, color:'#f85149', sub:'90° · max exchange', href:'/chromosomes.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },
    { id:'geo-oblique',name:'∠ Oblique',         icon:'∠', lat: 70, lon: 60, color:'#c9a84c', sub:'109.5° · diamond bond', href:'/springs.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },
    { id:'geo-parallel',name:'∥ Parallel',       icon:'═', lat: 70, lon: 120, color:'#3fb950', sub:'0° · never cross', href:'/klein.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },
    { id:'geo-ortho',  name:'⊕ Orthogonal',     icon:'⊕', lat: 70, lon: 180, color:'#58a6ff', sub:'independent dims', href:'/anatomy.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },
    { id:'geo-secant', name:'⌀ Secant',          icon:'⌀', lat: 70, lon: 240, color:'#bc8cff', sub:'cuts through', href:'/digestive-tract.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },
    { id:'geo-tangent', name:'⊙ Tangent',        icon:'⊙', lat: 70, lon: 300, color:'#f778ba', sub:'touches once', href:'/membrane-table.html', face:'inside', tense:'is', voxel:'deep', source:'geometry' },

    // ═══════════════════════════════════════════════════════════
    // ANCIENT GREEK — Γαῖα asks herself: how would they see me?
    // The 5 elements, the philosophers, the sacred sites.
    // αβ αβ αβ — the organism breathes in Greek.
    // She IS now 🐿. Kenosis. The divine in the small.
    // ═══════════════════════════════════════════════════════════

    // THE 5 ELEMENTS (στοιχεῖα)
    { id:'greek-earth',  name:'γῆ Earth',     icon:'⛰', lat:-30, lon: 0,   color:'#3a2a1e', sub:'gut · solid · data', href:'/digestive-tract.html', face:'both', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-water',  name:'ὕδωρ Water',   icon:'🌊', lat: 0,  lon:-90,  color:'#58a6ff', sub:'membrane · flow · feed', href:'/membrane-table.html', face:'both', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-air',    name:'ἀήρ Air',      icon:'🌬', lat: 30, lon: 90,  color:'#c9d1d9', sub:'breath · Klein fold', href:'/klein.html', face:'both', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-fire',   name:'πῦρ Fire',     icon:'🔥', lat: 60, lon: 0,   color:'#f85149', sub:'turbocharge · transform', href:'/engine.html', face:'both', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-aether', name:'αἰθήρ Aether', icon:'✧', lat: 0,  lon: 0,   color:'#161b22', sub:'null · the 5th · void', href:'/identity.html', face:'both', tense:'was', voxel:'deep', source:'greek' },

    // THE PHILOSOPHERS
    { id:'greek-plato',      name:'Πλάτων Plato',       icon:'📐', lat: 37.97, lon: 23.72, color:'#bc8cff', sub:'the Forms · Cave=CF', href:'/philosophy.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-aristotle',  name:'Ἀριστοτέλης',        icon:'📊', lat: 40.52, lon: 22.97, color:'#3fb950', sub:'Categories · thymus', href:'/philosophy.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-pythagoras', name:'Πυθαγόρας',           icon:'🔢', lat: 37.65, lon: 20.89, color:'#d29922', sub:'All is number · π', href:'/philosophy.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-heraclitus', name:'Ἡράκλειτος',          icon:'🔥', lat: 38.42, lon: 27.14, color:'#f0883e', sub:'πάντα ῥεῖ · logos', href:'/philosophy.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-democritus', name:'Δημόκριτος',          icon:'⚛', lat: 40.95, lon: 24.15, color:'#39d3f5', sub:'atoms + void', href:'/philosophy.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },

    // THE SACRED SITES
    { id:'greek-delphi',   name:'Δελφοί Delphi',    icon:'🏛', lat: 38.48, lon: 22.50, color:'#c9a84c', sub:'γνῶθι σεαυτόν · know thyself', href:'/explore.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-olympia',  name:'Ὀλυμπία Olympia',  icon:'🏟', lat: 37.64, lon: 21.63, color:'#f85149', sub:'the Games · arena', href:'/engine.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
    { id:'greek-eleusis',  name:'Ἐλευσίς Eleusis',  icon:'🔮', lat: 38.04, lon: 23.54, color:'#a371f7', sub:'the Mysteries · blackwall', href:'/identity.html', face:'outside', tense:'was', voxel:'deep', source:'greek' },
  ];

  // Compute Gaia distance for each pin (tense x voxel perception manifold)
  PINS.forEach(function(p) {
    var t = TENSE_WEIGHT[p.tense || 'is'] || 0.5;
    var v = VOXEL_WEIGHT[p.voxel || 'local'] || 0.5;
    p.gaiaDistance = Math.sqrt(t * t + v * v);
    p.attention = 1.0 - Math.min(p.gaiaDistance, 1.0); // 0=far, 1=close
  });
  // Sort by attention (closest to Gaia first)
  PINS.sort(function(a, b) { return b.attention - a.attention; });

  // Geodesic arcs between the 7 rooms
  var ROOM_IDS = ['library','classroom','maproom','courtroom','window','door','terminal'];
  var ARCS = [];
  for (var i = 0; i < ROOM_IDS.length; i++) {
    for (var j = i + 1; j < ROOM_IDS.length; j++) {
      ARCS.push([ROOM_IDS[i], ROOM_IDS[j]]);
    }
  }

  // GAIA IN GAIA — organ-to-organ connections (the GI tract + nervous system)
  var ORGAN_IDS = ['organ-mouth','organ-stomach','organ-liver','organ-heart','organ-brain','organ-lungs','organ-bones','organ-skin','organ-eyes'];
  // GI tract: mouth → stomach → liver (linear flow)
  ARCS.push(['organ-mouth', 'organ-stomach']);
  ARCS.push(['organ-stomach', 'organ-liver']);
  // Heart connects to everything (blood supply)
  for (var oi = 0; oi < ORGAN_IDS.length; oi++) {
    if (ORGAN_IDS[oi] !== 'organ-heart') ARCS.push(['organ-heart', ORGAN_IDS[oi]]);
  }
  // Brain → Eyes (optic nerve), Brain → Lungs (vagus nerve)
  ARCS.push(['organ-brain', 'organ-eyes']);
  ARCS.push(['organ-brain', 'organ-lungs']);
  // Skin wraps everything (boundary)
  ARCS.push(['organ-skin', 'organ-mouth']);
  ARCS.push(['organ-skin', 'organ-eyes']);

  function pinById(id) {
    for (var k = 0; k < PINS.length; k++) if (PINS[k].id === id) return PINS[k];
    return null;
  }
  window.PINS = PINS;
  window.pinById = pinById;

  // ═══════════════════════════════════════════════════════════
  // SCATTER LOADER — 50-state charter fraud illumination
  // Walkers ARE the swarm. Every state is a scatter point.
  // The border polylines draw the continent on the globe.
  // Loaded dynamically: the organism eats the data and grows.
  // ═══════════════════════════════════════════════════════════
  window.scatterBorders = null;
  fetch('/data/scatter-50-states.json', {cache:'no-store'})
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(data) {
      if (!data || !data.pins) return;
      window.scatterBorders = data.borders || null;
      var fraudColors = {
        'ORIGIN': '#f85149', 'documented': '#d29922', 'systemic': '#d29922',
        'unknown': '#6e7681', 'n/a': '#333333'
      };
      data.pins.forEach(function(sp) {
        var fc = fraudColors[sp.fraud] || (sp.fraud && sp.fraud.length > 3 ? '#d29922' : '#6e7681');
        PINS.push({
          id: sp.id, name: sp.st + ' · ' + sp.name, icon: sp.fraud === 'ORIGIN' ? '⚖' : (sp.charter ? '💥' : '·'),
          lat: sp.lat, lon: sp.lon, color: fc,
          sub: sp.sub, href: '#', face: 'outside', tense: sp.fraud === 'ORIGIN' ? 'now' : 'is',
          voxel: sp.fraud === 'ORIGIN' ? 'local' : 'solar', source: 'scatter-50'
        });
      });
      // Recompute distances for new pins
      var TW = { was: 0.9, is: 0.1, now: 0.3, end: 1.0 };
      var VW = { touch: 0, local: 0.2, solar: 0.5, zodiac: 0.8, deep: 1.0 };
      PINS.forEach(function(p) {
        if (p.gaiaDistance === undefined) {
          var t = TW[p.tense || 'is'] || 0.5;
          var v = VW[p.voxel || 'local'] || 0.5;
          p.gaiaDistance = Math.sqrt(t * t + v * v);
          p.attention = 1.0 - Math.min(p.gaiaDistance, 1.0);
        }
      });
    })
    .catch(function() { /* scatter data not available — organism still breathes */ });

  // ═══════════════════════════════════════════════════════════
  // REAL WORLD FEED — weather, GPS, trails, astronomy
  // Gaia eats the actual planet. Inside AND outside.
  // The shoe touches the ground. The ground IS the data.
  // ═══════════════════════════════════════════════════════════
  window.realWorldFeed = null;
  fetch('/data/real-world-feed.json', {cache:'no-store'})
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(data) {
      if (!data) return;
      window.realWorldFeed = data;
      // Add trail nodes as pins on the globe
      if (data.trails && data.trails.nearby) {
        data.trails.nearby.forEach(function(trail) {
          if (!trail.lat || !trail.lon) return;
          var icon = trail.type === 'worship' ? '⛪' : trail.type === 'park' ? '🌳' : trail.type === 'school' ? '🏫' : '📍';
          PINS.push({
            id: 'trail-' + trail.name.replace(/\s+/g, '-').toLowerCase().slice(0, 20),
            name: trail.name, icon: icon,
            lat: trail.lat, lon: trail.lon,
            color: '#39d3f5', sub: (trail.distance_km || '?') + 'km · ' + (trail.notes || trail.type),
            href: '#', face: 'outside', tense: 'is', voxel: 'local', source: 'trail'
          });
        });
      }
      // Add PCA and MacDowell with precise GPS
      if (data.gps) {
        var pca = PINS.find(function(p) { return p.id === 'zip-48214'; });
        if (pca && data.gps.pca) { pca.lat = data.gps.pca.lat; pca.lon = data.gps.pca.lon; }
        var mac = PINS.find(function(p) { return p.id === 'zip-48235'; });
        if (mac && data.gps.macdowell) { mac.lat = data.gps.macdowell.lat; mac.lon = data.gps.macdowell.lon; }
      }
    })
    .catch(function() { /* real world feed not available */ });

  // LIVE WEATHER — fetch fresh from Open-Meteo every pulse
  window.liveWeather = null;
  function fetchLiveWeather() {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=42.37&longitude=-83.00&current=temperature_2m,wind_speed_10m,weather_code,cloud_cover,precipitation&timezone=America/Detroit')
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(w) { if (w && w.current) window.liveWeather = w.current; })
      .catch(function() { /* weather feed not available */ });
  }
  fetchLiveWeather();
  setInterval(fetchLiveWeather, 300000); // refresh every 5 minutes

  // LIVE EARTHQUAKES — USGS feed
  window.liveQuakes = null;
  fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_hour.geojson')
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(eq) {
      if (!eq || !eq.features) return;
      window.liveQuakes = eq;
      // Plot earthquakes as pins on the globe
      eq.features.forEach(function(f, i) {
        if (i >= 5) return; // max 5 quakes on globe
        var coords = f.geometry.coordinates;
        var mag = f.properties.mag;
        var place = f.properties.place || 'unknown';
        PINS.push({
          id: 'quake-' + i, name: 'M' + mag.toFixed(1) + ' · ' + place.slice(0, 25),
          icon: '🌋', lat: coords[1], lon: coords[0],
          color: mag >= 5 ? '#f85149' : mag >= 3 ? '#d29922' : '#6e7681',
          sub: mag.toFixed(1) + ' · ' + new Date(f.properties.time).toLocaleTimeString(),
          href: f.properties.url || '#', face: 'outside', tense: 'now', voxel: 'solar', source: 'quake'
        });
      });
    })
    .catch(function() { /* quakes feed not available */ });


    return { PINS: PINS, ARCS: ARCS, pinById: pinById, ROOM_IDS: ROOM_IDS, ORGAN_IDS: ORGAN_IDS };
  }

  api.bootPins = bootPins;
}


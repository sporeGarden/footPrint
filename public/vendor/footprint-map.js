/* L1 map. Leaflet only. Layers beyond the local catalog load after a person checks them. */
(function () {
  var stage = document.getElementById('stage');
  var mapEl = document.getElementById('map');
  if (!stage || !mapEl || typeof L === 'undefined') return;

  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: 'vendor/leaflet/images/marker-icon.png',
    iconRetinaUrl: 'vendor/leaflet/images/marker-icon-2x.png',
    shadowUrl: 'vendor/leaflet/images/marker-shadow.png'
  });

  var MAP_FLOOR = 3;
  stage.classList.add('globe');
  var map = L.map(mapEl, {
    worldCopyJump: true,
    minZoom: MAP_FLOOR,
    maxZoom: 12,
    zoomControl: false
  }).setView([20, 0], MAP_FLOOR);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 12,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  L.control.scale({ imperial: false, metric: true }).addTo(map);

  var groups = {
    places: L.layerGroup().addTo(map)
  };
  var catalog = [];

  function marker(lat, lon, title, body, color) {
    return L.circleMarker([lat, lon], {
      radius: 6,
      color: '#1a1a2e',
      weight: 1,
      fillColor: color,
      fillOpacity: 0.95
    }).bindPopup('<strong>' + title + '</strong><br>' + body);
  }

  function addPlace(group, place, color) {
    if (place.lon === null || place.lon === undefined) return;
    var body = place.lat.toFixed(5) + ', ' + place.lon.toFixed(5);
    if (place.href) body += '<br><a href="' + place.href + '">Record</a>';
    marker(place.lat, place.lon, place.name, body, color || '#e94560').addTo(group);
  }

  function flyTo(place) {
    if (!place || place.lon === null || place.lon === undefined) {
      var note = document.getElementById('map-note');
      if (note) note.textContent = place.name + ' has latitude ' + place.lat + ' and no recorded longitude.';
      return;
    }
    showMap(place.lat, place.lon, place.zoom || 8);
  }

  function fillPicker() {
    var picker = document.getElementById('place-picker');
    if (!picker) return;
    catalog.forEach(function (place) {
      var option = document.createElement('option');
      option.value = place.id;
      option.textContent = place.name;
      picker.appendChild(option);
    });
    picker.addEventListener('change', function () {
      var place = catalog.find(function (item) { return item.id === picker.value; });
      if (place) flyTo(place);
    });
  }

  function search() {
    var input = document.getElementById('place-search');
    var note = document.getElementById('map-note');
    if (!input) return;
    var query = input.value.trim().toLowerCase();
    var place = catalog.find(function (item) {
      return item.name.toLowerCase().indexOf(query) !== -1 || item.id.toLowerCase().indexOf(query) !== -1;
    });
    if (!place) {
      if (note) note.textContent = 'No catalog entry matches that name.';
      return;
    }
    if (note) note.textContent = place.name;
    flyTo(place);
  }

  var form = document.querySelector('header form');
  if (form) form.addEventListener('submit', function (event) { event.preventDefault(); search(); });
  document.getElementById('place-search-btn').addEventListener('click', search);
  document.getElementById('place-search').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      search();
    }
  });

  fetch('atlas/places.json').then(function (response) { return response.json(); }).then(function (data) {
    catalog = data.places.concat(data.unlocated || []);
    data.places.forEach(function (place) { addPlace(groups.places, place, '#e94560'); });
    fillPicker();
    if (stage.classList.contains('globe')) drawGlobe();
    var hash = location.hash.replace('#place-', '').replace('#', '');
    var selected = catalog.find(function (place) { return place.id === hash; });
    if (selected) flyTo(selected);
  });

  // The browser sends map state only. No search strings, saved views or model calls.
  var status = document.getElementById('provision-status');
  var records = document.getElementById('provision-records');
  var globe = document.getElementById('provision-globe');
  var detail = document.getElementById('provision-detail');
  var slices = L.layerGroup().addTo(map);
  var requestNumber = 0, current, timer;
  var optional = ['neon','nws','globe','live-weather','terrain','cad'];
  var reading = document.getElementById('reading');
  var readingNote = document.getElementById('reading-note');
  function showReading(data) {
    var corpus = data.corpus;
    if (!corpus || corpus.state === 'unavailable') {
      readingNote.textContent = 'Local reading index unavailable. The science library is still linked below.';
      return;
    }
    var publications = data.right_foot.filter(function (r) {return r.role === 'publication';});
    readingNote.textContent = publications.length ?
      publications.length + ' sources · ' + corpus.positions + ' locations. ' +
      (corpus.positions > 12 ? 'Zoom in for individual points.' : 'Select a gold ring for its sources.') :
      'No catalog match here. This does not imply an absence of research.';
    publications.forEach(function (r) {
      var url = new URL(r.href);
      if (url.origin !== 'https://protokarya.github.io' || !url.pathname.startsWith('/sporePrint/')) return;
      var li = document.createElement('li'), a = document.createElement('a');
      var note = document.createElement('small');
      a.href = url.href;
      a.textContent = r.name;
      a.id = 'reading-' + r.id.slice('sporeprint:'.length);
      note.textContent = r.kind + (r.status ? ' · ' + r.status : '') + ' · ' + r.related + '. ' + r.scope;
      li.append(a,note);
      reading.appendChild(li);
    });
    corpus.points.forEach(function (p) {
      var popup = document.createElement('div');
      p.items.forEach(function (item) {
        var line = document.createElement('p');
        line.textContent = item.label + ' · ' + item.role;
        popup.appendChild(line);
        item.docs.forEach(function (id) {
          var link = document.getElementById('reading-'+id);
          if (!link) return;
          var copy = link.cloneNode(true);
          copy.removeAttribute('id');
          popup.append(copy,document.createElement('br'));
        });
      });
      L.circleMarker([p.lat,p.lon],{radius:9,color:'#f6bb46',weight:3,fillOpacity:0.08})
        .bindPopup(popup,{maxHeight:220}).addTo(slices);
    });
  }
  document.querySelectorAll('[data-read-view]').forEach(function (button) {
    button.addEventListener('click',function () {
      var view = button.dataset.readView.split(',').map(Number);
      showMap(view[0], view[1], view[2]);
    });
  });
  function resetSlice() {
    reading.replaceChildren();
    readingNote.textContent = "";
    slices.clearLayers();
    records.replaceChildren();
    globe.hidden = true;
    globe.removeAttribute('src');
    detail.textContent = '';
  }
  function paintSlice(data) {
    if (!data || !data.left_foot || !Array.isArray(data.left_foot.places) || data.left_foot.places.length > 128 ||
        !Array.isArray(data.right_foot) || data.right_foot.length > 128) throw Error('Invalid slice');
    data.left_foot.places.forEach(function (point) {
      if (point.kind !== 'neon' && point.kind !== 'nws') return;
      var label = document.createElement('span');
      label.textContent = point.name;
      L.circleMarker([point.lat,point.lon], {radius:5,weight:1,color:'#132842',fillOpacity:1,
        fillColor:point.kind === 'neon' ? '#2ecc71' : '#5dade2'}).bindPopup(label).addTo(slices);
    });
    if (data.left_foot.globe) {
      var svg = data.left_foot.globe.svg;
      if (typeof svg !== 'string' || svg.length > 121000) throw Error('Invalid locator');
      globe.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      globe.hidden = false;
    }
    data.right_foot.forEach(function (record) {
      if (record.role === 'latitude-only' || record.role === 'publication') return;
      var url = new URL(record.href, document.baseURI);
      if (url.origin !== 'https://deims.org' &&
          !(url.origin === location.origin && /\/atlas\/(neon-sites|nws-stations-sample)\.json$/.test(url.pathname))) return;
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = url.href;
      a.textContent = record.name || record.id;
      li.appendChild(a);
      records.appendChild(li);
    });
    showReading(data);
    var refusals = data.refused.map(function (item) {return item.class + ' — ' + item.reason;});
    status.textContent = (data.warm ? 'Warm' : 'Cold') + ' · ' + data.left_foot.places.length +
      ' catalog entries · ' + records.children.length + ' records. ' + refusals.join('. ');
    detail.textContent = 'Shown: ' + (data.drawn || data.executed || []).join(', ') + '. Cell ' + data.cell + ' · slice ' + (data.slice ? data.slice.slice(0,10) : 'not issued') +
      ' · ' + data.coverage_cells + ' cached cells. ' +
      (data.left_foot.unlocated.length ? data.left_foot.unlocated.length + ' latitude-only references excluded. ' : '') +
      (data.created ? new Date(data.created*1000).toISOString() : '');
  }
  async function requestSlice(number) {
    if (!stage.classList.contains('live')) return;
    var b = map.getBounds(), zoom = map.getZoom();
    var west = b.getWest(), east = b.getEast();
    function wrap(lon) { return ((lon + 180) % 360 + 360) % 360 - 180; }
    var world = east - west >= 360;
    var box = [world ? -180 : wrap(west), Math.max(-90,b.getSouth()),
               world ? 180 : wrap(east), Math.min(90,b.getNorth())];
    var layers = ['places'].concat(optional.filter(function (key) {
      return document.getElementById('layer-'+key).checked;
    }));
    var query = new URLSearchParams({west:box[0].toFixed(5),south:box[1].toFixed(5),
      east:box[2].toFixed(5),north:box[3].toFixed(5),
      z:String(zoom),layers:layers.join(',')});
    var controller = new AbortController();
    current = controller;
    var timeout = setTimeout(function () {controller.abort();}, 4500);
    try {
      var r = await fetch('provision?' + query, {signal:controller.signal,credentials:'omit',
        redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
      if (!r.ok || !(r.headers.get('content-type') || '').includes('application/json') ||
          Number(r.headers.get('content-length')) > 151000) throw Error('Provision unavailable');
      var data = await r.json();
      if (number === requestNumber) paintSlice(data);
    } catch (_) {
      if (number !== requestNumber) return;
      resetSlice();
      status.textContent = 'Extra layers unavailable. The base map and known places remain usable.';
    } finally {
      clearTimeout(timeout);
      if (current === controller) current = null;
    }
  }
  function cancelSlice() {
    requestNumber++;
    clearTimeout(timer);
    if (current) current.abort();
  }
  function scheduleSlice() {
    cancelSlice();
    resetSlice();
    status.textContent = 'Checking this view…';
    var number = requestNumber;
    timer = setTimeout(function () {requestSlice(number);}, 300);
  }
  optional.forEach(function (key) {
    document.getElementById('layer-'+key).addEventListener('change',scheduleSlice);
  });
  map.on('moveend', function () { if (stage.classList.contains('live')) scheduleSlice(); });
  document.getElementById('refresh-provision').addEventListener('click',scheduleSlice);
  var zoomOut = map.zoomOut.bind(map);
  map.zoomOut = function (delta, options) {
    if (map.getZoom() <= MAP_FLOOR) { showGlobe(); return map; }
    return zoomOut(delta, options);
  };
  map.getContainer().addEventListener('wheel', function (event) {
    if (event.deltaY > 0 && map.getZoom() <= MAP_FLOOR) {
      event.preventDefault();
      showGlobe();
    }
  }, true);

  var coords = document.getElementById('coords');
  map.on('mousemove', function (event) {
    if (!coords) return;
    coords.textContent = event.latlng.lat.toFixed(5) + ', ' + event.latlng.lng.toFixed(5) + ' · zoom ' + map.getZoom();
  });

  var look = { lat: 20, lon: 0 };
  var landRings = [];
  var earth = document.getElementById('earth-globe');
  var earthLand = document.getElementById('earth-land');
  var earthPlaces = document.getElementById('earth-places');

  function project(lon, lat) {
    var lambda = lon * Math.PI / 180, phi = lat * Math.PI / 180;
    var lambda0 = look.lon * Math.PI / 180, phi0 = look.lat * Math.PI / 180;
    var facing = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);
    if (facing < 0) return null;
    return [
      Math.cos(phi) * Math.sin(lambda - lambda0),
      -(Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0))
    ];
  }

  function drawGlobe() {
    if (!earthLand) return;
    var drawn = '';
    landRings.forEach(function (ring) {
      var pen = false;
      ring.forEach(function (point) {
        var projected = project(point[0], point[1]);
        if (!projected) { pen = false; return; }
        drawn += (pen ? 'L' : 'M') + projected[0].toFixed(3) + ' ' + projected[1].toFixed(3);
        pen = true;
      });
    });
    earthLand.setAttribute('d', drawn);
    paintPlateLines();
    if (!earthPlaces) return;
    earthPlaces.replaceChildren();
    catalog.forEach(function (place) {
      if (place.lon === null || place.lon === undefined) return;
      var projected = project(place.lon, place.lat);
      if (!projected) return;
      var dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', projected[0].toFixed(3));
      dot.setAttribute('cy', projected[1].toFixed(3));
      dot.setAttribute('r', '0.018');
      dot.setAttribute('fill', '#e94560');
      earthPlaces.appendChild(dot);
    });
    platePoints.forEach(function (point) {
      var projected = project(point.lon, point.lat);
      if (!projected) return;
      var dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', projected[0].toFixed(3));
      dot.setAttribute('cy', projected[1].toFixed(3));
      dot.setAttribute('r', '0.01');
      dot.setAttribute('fill', point.color);
      earthPlaces.appendChild(dot);
    });
  }

  function showGlobe() {
    cancelSlice();
    outTicks = 0;
    clearSky();
    stage.classList.remove('live');
    stage.classList.add('globe');
    drawGlobe();
    if (status) status.textContent = 'Globe. Zoom in for the map. Zoom out for the solar orrery.';
  }

  function showMap(lat, lon, zoom) {
    var entering = !stage.classList.contains('live');
    outTicks = 0;
    clearSky();
    stage.classList.remove('globe');
    stage.classList.add('live');
    map.setView([lat, lon], Math.max(MAP_FLOOR, zoom), { animate: false });
    if (entering) {
      map.invalidateSize();
      scheduleSlice();
    }
  }

  if (earth) {
    fetch('atlas/world.svg').then(function (response) { return response.text(); }).then(function (text) {
      text.split('Z').forEach(function (chunk) {
        var ring = [], match, pattern = /[ML]\s*(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g;
        while ((match = pattern.exec(chunk))) ring.push([Number(match[1]) / 960 * 360 - 180, 90 - Number(match[2]) / 480 * 180]);
        if (ring.length > 2) landRings.push(ring);
      });
      if (stage.classList.contains('globe')) drawGlobe();
    }).catch(function () { if (status && stage.classList.contains('globe')) status.textContent = 'Globe outline unavailable. Zoom in for the map.'; });
    earth.addEventListener('wheel', function (event) {
      event.preventDefault();
      if (event.deltaY < 0) showMap(look.lat, look.lon, MAP_FLOOR);
      else zoomFarther();
    });
    var drag = null;
    earth.addEventListener('pointerdown', function (event) {
      drag = { x: event.clientX, y: event.clientY, lon: look.lon, lat: look.lat };
      if (earth.setPointerCapture) earth.setPointerCapture(event.pointerId);
    });
    earth.addEventListener('pointermove', function (event) {
      if (!drag) return;
      look.lon = drag.lon - (event.clientX - drag.x) * 0.35;
      look.lat = Math.max(-80, Math.min(80, drag.lat + (event.clientY - drag.y) * 0.25));
      drawGlobe();
    });
    earth.addEventListener('pointerup', function () { drag = null; });
    earth.addEventListener('pointercancel', function () { drag = null; });
  }
  var zoomIn = document.getElementById('zoom-in');
  var zoomOutBtn = document.getElementById('zoom-out');
  if (zoomIn) zoomIn.addEventListener('click', zoomCloser);
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', zoomFarther);
  if (stage.classList.contains('globe') && status) status.textContent = 'Globe. Zoom in for the map. Zoom out for the solar orrery.';

  var outTicks = 0;
  var platePoints = [];
  var plateLines = [];
  var skyTargets = [];
  var earthLines = document.getElementById('earth-lines');
  var skyRings = document.getElementById('sky-rings');
  var skyBodies = document.getElementById('sky-bodies');
  var skyStage = document.getElementById('sky-stage');
  var triGroup = L.layerGroup().addTo(map);
  var RING_COLOR = { metro:'#1abc9c', near:'#2ecc71', campus:'#16a085', city:'#f1c40f', hydro:'#3498db', ocean:'#5dade2', divide:'#9b59b6', park:'#27ae60', relief:'#e67e22', far:'#e74c3c', ancient:'#f39c12', heritage:'#c0392b', region:'#95a5a6' };
  var DEG = Math.PI / 180;

  function clearSky() { stage.classList.remove('solar', 'galaxy', 'universe'); }
  function svgEl(name) { return document.createElementNS('http://www.w3.org/2000/svg', name); }
  function zoomCloser() {
    if (stage.classList.contains('universe')) showSky('galaxy');
    else if (stage.classList.contains('galaxy')) showSky('solar');
    else if (stage.classList.contains('solar')) showGlobe();
    else if (stage.classList.contains('globe')) showMap(look.lat, look.lon, MAP_FLOOR);
    else map.zoomIn();
  }
  function zoomFarther() {
    if (stage.classList.contains('live') && map.getZoom() > MAP_FLOOR) { map.zoomOut(); return; }
    if (stage.classList.contains('live')) { showGlobe(); return; }
    var next = stage.classList.contains('globe') ? 'solar' : stage.classList.contains('solar') ? 'galaxy' : stage.classList.contains('galaxy') ? 'universe' : '';
    if (!next) return;
    outTicks += 1;
    if (outTicks >= 2) showSky(next);
    else if (status) status.textContent = next === 'solar' ? 'One more zoom-out opens the solar orrery.' : next === 'galaxy' ? 'One more zoom-out opens the galaxy.' : 'One more zoom-out opens the universes.';
  }
  function showSky(name) {
    cancelSlice();
    outTicks = 0;
    clearSky();
    stage.classList.remove('live', 'globe');
    stage.classList.add(name);
    drawSky();
    if (status) status.textContent = name === 'solar' ? 'Solar orrery. Zoom in for the globe. Zoom out for the galaxy.' : name === 'galaxy' ? 'Galaxy. Zoom in for the orrery. Zoom out for the universes.' : 'Universes. Zoom in for the galaxy.';
  }
  function paintPlateLines() {
    if (!earthLines) return;
    earthLines.replaceChildren();
    var buckets = {};
    plateLines.forEach(function (line) {
      var d = '', pen = false;
      line.coords.forEach(function (coord) {
        var projected = project(coord[0], coord[1]);
        if (!projected) { pen = false; return; }
        d += (pen ? 'L' : 'M') + projected[0].toFixed(3) + ' ' + projected[1].toFixed(3);
        pen = true;
      });
      if (d) buckets[line.color] = (buckets[line.color] || '') + d;
    });
    Object.keys(buckets).forEach(function (color) {
      var path = svgEl('path');
      path.setAttribute('d', buckets[color]);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '0.004');
      earthLines.appendChild(path);
    });
  }
  function ringAt(radius, color) {
    var ring = svgEl('circle');
    ring.setAttribute('cx', '0');
    ring.setAttribute('cy', '0');
    ring.setAttribute('r', String(radius));
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', color);
    ring.setAttribute('stroke-width', '0.004');
    skyRings.appendChild(ring);
  }
  function skyDot(x, y, radius, color, label) {
    var dot = svgEl('circle');
    dot.setAttribute('cx', x.toFixed(3));
    dot.setAttribute('cy', y.toFixed(3));
    dot.setAttribute('r', String(radius));
    dot.setAttribute('fill', color);
    skyBodies.appendChild(dot);
    if (!label) return;
    var text = svgEl('text');
    text.setAttribute('x', (x + 0.03).toFixed(3));
    text.setAttribute('y', y.toFixed(3));
    text.setAttribute('fill', '#eaeaea');
    text.setAttribute('font-size', '0.045');
    text.textContent = label;
    skyBodies.appendChild(text);
  }
  function rev(x) { return x - Math.floor(x / 360) * 360; }
  function kepler(M, e) {
    var E = M + e * Math.sin(M) * (1 + e * Math.cos(M)), k, dE;
    for (k = 0; k < 30; k++) {
      dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-9) break;
    }
    return E;
  }
  function helio(q, pullDeg) {
    var N0 = q[0], i0 = q[1], w0 = q[2], a = q[3], e = q[4], M0 = q[5];
    var E = kepler(rev(M0) * DEG, e);
    var xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
    var r = Math.sqrt(xv * xv + yv * yv), u = Math.atan2(yv, xv) + w0 * DEG;
    var N = N0 * DEG, i = i0 * DEG;
    var x = r * (Math.cos(N) * Math.cos(u) - Math.sin(N) * Math.sin(u) * Math.cos(i));
    var y = r * (Math.sin(N) * Math.cos(u) + Math.cos(N) * Math.sin(u) * Math.cos(i));
    if (pullDeg) {
      var flat = Math.sqrt(x * x + y * y), lon = Math.atan2(y, x) + pullDeg * DEG;
      x = flat * Math.cos(lon); y = flat * Math.sin(lon);
    }
    return { x: x, y: y, r: Math.sqrt(x * x + y * y) };
  }
  function orreryNow() {
    var ms = Date.now(), year = 2000 + (ms - 946684800000) / (365.2425 * 86400000), t = year - 2000;
    var d = (ms + (62.92 + 0.32217 * t + 0.005589 * t * t) * 1000) / 86400000 - 10956;
    var T = (d - 1.5) / 36525, ws = 282.9404 + 4.70935e-5 * d, es = 0.016709 - 1.151e-9 * d;
    var Ms = rev(356.047 + 0.9856002585 * d), E = kepler(Ms * DEG, es);
    var sunLon = rev(Math.atan2(Math.sqrt(1 - es * es) * Math.sin(E), Math.cos(E) - es) / DEG + ws);
    var earthLon = rev(sunLon + 180) * DEG;
    var sunFar = Math.sqrt(Math.pow(Math.cos(E) - es, 2) + (1 - es * es) * Math.pow(Math.sin(E), 2));
    var orbits = {
      mercury: [48.3313 + 3.24587e-5 * d, 7.0047, 29.1241, 0.387098, 0.205635, 168.6562 + 4.0923344368 * d],
      venus: [76.6799, 3.3946, 54.891, 0.72333, 0.006773, 48.0052 + 1.6021302244 * d],
      mars: [49.5574, 1.8497, 286.5016, 1.523688, 0.093405, 18.6021 + 0.5240207766 * d],
      jupiter: [100.4542, 1.303, 273.8777, 5.20256, 0.048498, 19.895 + 0.0830853001 * d],
      saturn: [113.6634, 2.4886, 339.3939, 9.55475, 0.055546, 316.967 + 0.0334442282 * d],
      uranus: [74.0005, 0.7733, 96.6612, 19.18171, 0.047318, 142.5905 + 0.011725806 * d],
      neptune: [131.7806, 1.77, 272.8461, 30.05826, 0.008606, 260.2471 + 0.005995147 * d],
      pluto: [110.30347, 17.14175, 113.76349, 39.48168677, 0.24880766, 14.86012204 + 0.00408631541 * d]
    };
    var meta = { sun:['Sun','☉','#f5c542'], mercury:['Mercury','☿','#b0b8c0'], venus:['Venus','♀','#e8c878'], earth:['Earth','⊕','#2ecc71'], mars:['Mars','♂','#e74c3c'], jupiter:['Jupiter','♃','#e0a86a'], saturn:['Saturn','♄','#f0d090'], uranus:['Uranus','♅','#7ec8e0'], neptune:['Neptune','♆','#4169e1'], pluto:['Pluto','♇','#c4a882'], moon:['Moon','☾','#c0c8d4'] };
    var bodies = [{ id:'sun', name:'Sun', glyph:'☉', color:'#f5c542', x:0, y:0 }];
    var order = ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','pluto'];
    order.forEach(function (id) {
      var h = id === 'earth' ? { x: sunFar * Math.cos(earthLon), y: sunFar * Math.sin(earthLon) } : helio(orbits[id], 0);
      bodies.push({ id:id, name:meta[id][0], glyph:meta[id][1], color:meta[id][2], x:h.x, y:h.y });
    });
    var Mm = rev(115.3654 + 13.0649929509 * d), Em = kepler(Mm * DEG, 0.0549);
    var rEr = 60.2666 * (Math.cos(Em) - 0.0549);
    var moonAu = Math.sqrt(rEr * rEr + Math.pow(60.2666 * Math.sqrt(1 - 0.0549 * 0.0549) * Math.sin(Em), 2)) / 23454.8;
    var earth = bodies.filter(function (b) { return b.id === 'earth'; })[0];
    bodies.push({ id:'moon', name:'Moon', glyph:'☾', color:'#c0c8d4', x:earth.x + moonAu * Math.cos(Mm * DEG), y:earth.y + moonAu * Math.sin(Mm * DEG) });
    return bodies;
  }
  function mapAu(au) { return Math.log(1 + Math.max(0, au)) / Math.log(41); }
  function mapLy(dist) {
    var d = Math.max(1e-9, dist), auLy = 1 / 63241.1, planet = 40 * auLy, oort = 100000 * auLy;
    if (d <= planet) return 0.02;
    if (d <= oort) return 0.11;
    if (d <= 100000) return 0.11 + 0.41 * Math.min(1, (Math.log10(d) - Math.log10(oort)) / (Math.log10(100000) - Math.log10(oort)));
    return 0.52 + 0.48 * Math.min(1, Math.log10(d / 100000) / Math.log10(465000));
  }
  function drawSolar() {
    [0.387,0.723,1,1.524,5.203,9.555,19.182,30.058,39.482].forEach(function (au) { ringAt(mapAu(au), '#243044'); });
    orreryNow().forEach(function (body) {
      var radius = Math.hypot(body.x, body.y);
      var ang = Math.atan2(body.y, body.x);
      var r = body.id === 'sun' ? 0 : mapAu(radius);
      skyDot(r * Math.cos(ang), -r * Math.sin(ang), body.id === 'sun' ? 0.045 : 0.02, body.color, body.glyph + ' ' + body.name);
    });
  }
  function drawGalaxy(universes) {
    ringAt(0.11, '#334');
    ringAt(0.52, '#446');
    if (universes) ringAt(1.05, '#623');
    skyDot(0, 0, 0.03, '#f2c85a', '☉ Sol');
    skyTargets.forEach(function (target) {
      var outer = target.cls === 'furthest' || target.cls === 'horizon' || target.cls === 'cluster' || target.ly > 1000000;
      if (universes ? !(outer || target.cls === 'andromeda') : outer) return;
      var ra = target.ra <= 24 ? target.ra * 15 : target.ra;
      var radius = Math.min(1.05, mapLy(target.ly || 1));
      skyDot(radius * Math.cos(ra * DEG), -radius * Math.sin(ra * DEG) * 0.55, target.cls === 'andromeda' ? 0.03 : 0.016, target.color, target.name);
    });
  }
  function drawSky() {
    if (!skyRings || !skyBodies) return;
    skyRings.replaceChildren();
    skyBodies.replaceChildren();
    if (stage.classList.contains('solar')) drawSolar();
    else if (stage.classList.contains('galaxy')) drawGalaxy(false);
    else drawGalaxy(true);
  }
  function colorFor(props) { return RING_COLOR[props.ring] || RING_COLOR[props.ring_from] || '#f2c85a'; }
  function addPoint(coord, name, color) {
    if (!coord || platePoints.length > 6000) return;
    var lon = Number(coord[0]), lat = Number(coord[1]);
    if (!isFinite(lon) || !isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    platePoints.push({ lon: lon, lat: lat, name: name || 'point', color: color });
  }
  function addLine(coords, color) {
    if (!coords || plateLines.length > 5000) return;
    plateLines.push({ coords: coords, color: color });
  }
  function takeFeature(feature) {
    var props = feature.properties || {};
    if (props.house || props.ip || props.privacy) return;
    if (props.dist_ly != null && (props.ra != null || props.igal_class)) {
      skyTargets.push({ name: String(props.name || 'target'), ly: Number(props.dist_ly) || 0, ra: Number(props.ra) || 0, dec: Number(props.dec) || 0, cls: String(props.igal_class || 'nearby'), color: props.igal_class === 'andromeda' ? '#e8f0ff' : props.igal_class === 'furthest' || props.igal_class === 'horizon' ? '#ff6b8a' : '#7fdbff' });
      return;
    }
    var geom = feature.geometry || {}, color = colorFor(props);
    if (geom.type === 'Point') addPoint(geom.coordinates, props.name, color);
    else if (geom.type === 'LineString') addLine(geom.coordinates, color);
    else if (geom.type === 'MultiLineString') geom.coordinates.forEach(function (line) { addLine(line, color); });
    else if (geom.type === 'Polygon' && geom.coordinates[0] && geom.coordinates[0].length) {
      var ring = geom.coordinates[0], sx = 0, sy = 0;
      ring.forEach(function (coord) { sx += Number(coord[0]); sy += Number(coord[1]); });
      addPoint([sx / ring.length, sy / ring.length], props.name, color);
    }
  }
  function paintMapPlates() {
    triGroup.clearLayers();
    platePoints.forEach(function (point) {
      L.circleMarker([point.lat, point.lon], { radius: 4, color: point.color, fillColor: point.color, fillOpacity: 0.85, weight: 1 }).bindPopup(point.name).addTo(triGroup);
    });
    plateLines.forEach(function (line) {
      L.polyline(line.coords.map(function (coord) { return [coord[1], coord[0]]; }), { color: line.color, weight: 1.4, opacity: 0.75 }).addTo(triGroup);
    });
  }
  if (skyStage) skyStage.addEventListener('wheel', function (event) {
    event.preventDefault();
    if (event.deltaY < 0) zoomCloser();
    else zoomFarther();
  });
  ['osint-tri-beacons','us-national-parks','hydrothermal-earth','yellowstone-taq','antarctica-south-pole','real-coasts-targets','solar-celestial-triad','milky-way-stars','intergalactic-targets'].forEach(function (name) {
    fetch('data/reality/' + name + '.geojson').then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
      if (!data || !Array.isArray(data.features)) return;
      data.features.forEach(takeFeature);
      paintMapPlates();
      if (stage.classList.contains('globe')) drawGlobe();
      if (stage.classList.contains('solar') || stage.classList.contains('galaxy') || stage.classList.contains('universe')) drawSky();
    }).catch(function () {});
  });

  function goWorld() { look.lat = 20; look.lon = 0; showGlobe(); }
  function goYellowstone() {
    var place = catalog.find(function (item) { return item.id === 'yellowstone'; });
    if (place) flyTo(place);
  }
  var worldBtn = document.getElementById('nav-world');
  var localBtn = document.getElementById('nav-local');
  if (worldBtn) worldBtn.addEventListener('click', goWorld);
  if (localBtn) localBtn.addEventListener('click', goYellowstone);

  document.addEventListener('keydown', function (event) {
    var tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (!stage.classList.contains('live')) {
      if (event.key === '+' || event.key === '=') zoomCloser();
      else if (event.key === '-' || event.key === '_') zoomFarther();
      else if (!stage.classList.contains('globe')) return;
      else if (event.key === 'ArrowLeft') { look.lon -= 12; drawGlobe(); }
      else if (event.key === 'ArrowRight') { look.lon += 12; drawGlobe(); }
      else if (event.key === 'ArrowUp') { look.lat = Math.min(80, look.lat + 8); drawGlobe(); }
      else if (event.key === 'ArrowDown') { look.lat = Math.max(-80, look.lat - 8); drawGlobe(); }
      else if (event.key === '0') goWorld();
      else return;
      event.preventDefault();
      return;
    }
    if (event.key === '+' || event.key === '=') map.zoomIn();
    else if (event.key === '-' || event.key === '_') map.zoomOut();
    else if (event.key === 'ArrowLeft') map.panBy([-80, 0]);
    else if (event.key === 'ArrowRight') map.panBy([80, 0]);
    else if (event.key === 'ArrowUp') map.panBy([0, -80]);
    else if (event.key === 'ArrowDown') map.panBy([0, 80]);
    else if (event.key === '0') goWorld();
    else return;
    event.preventDefault();
  });

  var BOOK_KEY = 'footprint-l1-bookmarks';
  function readBooks() {
    try { return JSON.parse(localStorage.getItem(BOOK_KEY) || '[]'); } catch (e) { return []; }
  }
  function paintBooks() {
    var list = document.getElementById('bookmark-list');
    if (!list) return;
    list.textContent = '';
    readBooks().forEach(function (book) {
      var item = document.createElement('li');
      var link = document.createElement('button');
      link.type = 'button';
      link.textContent = book.name;
      link.addEventListener('click', function () { showMap(book.lat, book.lon, book.zoom); });
      item.appendChild(link);
      list.appendChild(item);
    });
  }
  var saveBtn = document.getElementById('bookmark-save');
  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      var center = map.getCenter();
      var name = window.prompt('Name this view');
      if (!name) return;
      var books = readBooks();
      books.push({ name: name, lat: center.lat, lon: center.lng, zoom: map.getZoom() });
      localStorage.setItem(BOOK_KEY, JSON.stringify(books.slice(-12)));
      paintBooks();
    });
  }
  paintBooks();

  window.addEventListener('pagehide', function () {
    cancelSlice();
    map.remove();
  });
})();

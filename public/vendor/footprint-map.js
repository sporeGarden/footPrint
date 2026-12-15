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

  stage.classList.add('live');
  var map = L.map(mapEl, {
    worldCopyJump: true,
    minZoom: 2,
    maxZoom: 12,
    zoomControl: true
  }).setView([20, 0], 2);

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
    map.flyTo([place.lat, place.lon], place.zoom || 8);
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
      map.setView([view[0],view[1]],view[2]);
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
  map.on('moveend',scheduleSlice);
  document.getElementById('refresh-provision').addEventListener('click',scheduleSlice);
  scheduleSlice();

  var coords = document.getElementById('coords');
  map.on('mousemove', function (event) {
    if (!coords) return;
    coords.textContent = event.latlng.lat.toFixed(5) + ', ' + event.latlng.lng.toFixed(5) + ' · zoom ' + map.getZoom();
  });

  function goWorld() { map.setView([20, 0], 2); }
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
      link.addEventListener('click', function () { map.setView([book.lat, book.lon], book.zoom); });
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

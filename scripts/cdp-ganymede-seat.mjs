#!/usr/bin/env node
/** Force FootPrint CAD map onto Ganymede via Electron CDP :9222 */
import WebSocket from 'ws';

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((p) => p.type === 'page' && /3002|FootPrint|ganymede/i.test(p.url + p.title));
if (!page?.webSocketDebuggerUrl) {
  console.error('no page', list);
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
function send(method, params = {}) {
  const i = ++id;
  return new Promise((res, rej) => {
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => {
      if (pending.has(i)) {
        pending.delete(i);
        rej(new Error('timeout ' + method));
      }
    }, 15000);
  });
}
ws.on('message', (raw) => {
  const msg = JSON.parse(String(raw));
  if (msg.id && pending.has(msg.id)) {
    const { res } = pending.get(msg.id);
    pending.delete(msg.id);
    res(msg);
  }
});
await new Promise((r) => ws.on('open', r));
await send('Runtime.enable');

const expression = `(() => {
  const m = window.__FP_MAP__;
  if (!m) return { err: 'no map' };
  const before = { lat: m.getCenter().lat, lng: m.getCenter().lng, z: m.getZoom() };
  m.setView([30, 180], 6, { animate: false });
  document.querySelectorAll('#data-source-list li').forEach((li) => {
    const name = li.querySelector('.ds-name')?.textContent || '';
    const cb = li.querySelector('.ds-toggle');
    if (!cb) return;
    if (/Kenshi|Ganymede|Jovian|Solar moons/i.test(name) && !cb.checked) cb.click();
    if (/eastGate|Michigan|Parks|diaspora|Bering|Nations|States|Water Flow|Depth|Body KNN|Solar system local/i.test(name) && cb.checked) cb.click();
  });
  document.getElementById('btn-walk-ganymede')?.click();
  m.setView([30, 180], 6, { animate: false });
  const after = { lat: m.getCenter().lat, lng: m.getCenter().lng, z: m.getZoom() };
  const biomes = [...document.querySelectorAll('img')].filter((i) => /biomemap/i.test(i.src || '')).map((i) => ({ src: i.src, w: i.naturalWidth, h: i.naturalHeight }));
  const overlayCount = document.querySelectorAll('.leaflet-overlay-pane svg, .leaflet-overlay-pane img, .leaflet-marker-pane *').length;
  return {
    before,
    after,
    biomes,
    overlayCount,
    logo: document.querySelector('.logo')?.textContent,
    pill: document.getElementById('kenshi-gate-pill')?.textContent,
    hash: location.hash,
    search: location.search,
  };
})()`;

const r = await send('Runtime.evaluate', {
  expression,
  returnByValue: true,
  awaitPromise: true,
});
console.log(JSON.stringify(r.result ?? r, null, 2));
ws.close();

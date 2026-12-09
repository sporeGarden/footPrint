import WebSocket from 'ws';
const list=await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page=list.find(p=>p.type==='page');
const ws=new WebSocket(page.webSocketDebuggerUrl);
let id=0; const pending=new Map();
function send(method,params={}){const i=++id;return new Promise((res,rej)=>{pending.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params})); setTimeout(()=>{if(pending.has(i)){pending.delete(i);rej(new Error('t'));}},12000);});}
ws.on('message',raw=>{const msg=JSON.parse(String(raw)); if(msg.id&&pending.has(msg.id)){pending.get(msg.id).res(msg);pending.delete(msg.id);}});
await new Promise(r=>ws.on('open',r));
await send('Runtime.enable');
const expression = `(() => {
  const m = window.__FP_MAP__;
  if (!m) return {err:'no map'};
  m.invalidateSize(true);
  const tiles = [];
  m.eachLayer(l => { if (l._url) tiles.push(l._url.slice(0,80)); });
  const enabled = [...document.querySelectorAll('#data-source-list li')].filter(li => li.querySelector('.ds-toggle')?.checked).map(li => li.querySelector('.ds-name')?.textContent);
  const biome = [...document.querySelectorAll('img')].filter(i=>/biomemap/.test(i.src)).map(i=>({w:i.clientWidth,h:i.clientHeight}));
  return {
    center: m.getCenter(),
    z: m.getZoom(),
    minZ: m.getMinZoom(),
    maxBounds: m.options.maxBounds && [m.options.maxBounds.getSouthWest(), m.options.maxBounds.getNorthEast()],
    earthTiles: tiles.filter(u=>/arcgis|openstreetmap|tile\\./i.test(u)),
    allTileUrls: tiles,
    enabledSources: enabled,
    biome,
    bodyClass: document.body.className,
    logo: document.querySelector('.logo')?.textContent,
    pill: document.getElementById('kenshi-gate-pill')?.textContent,
  };
})()`;
const r=await send('Runtime.evaluate',{expression,returnByValue:true});
console.log(JSON.stringify(r.result,null,2));
ws.close();

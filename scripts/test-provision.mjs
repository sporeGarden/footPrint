import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,cp,mkdtemp,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {JSDOM} from 'jsdom';
import {createApp} from '../dist/server.js';

test('FootPrint provision integration', async t => {
  const root=await mkdtemp(join(tmpdir(),'footprint-provision-'));
  const prev=process.env.FOOTPRINT_LOCATOR;
  process.env.FOOTPRINT_LOCATOR='1';
  t.after(async()=>{
    if(prev===undefined) delete process.env.FOOTPRINT_LOCATOR;
    else process.env.FOOTPRINT_LOCATOR=prev;
    await rm(root,{recursive:true,force:true});
  });
  for(const file of ['public/atlas','public/vendor','public/membrane.html',
    'public/data/reality/admin-nations.geojson','scripts/provision_mouth.py','scripts/provision_locator.mjs',
    'scripts/right_foot.py','scripts/right_foot.json'])
    await cp(file,join(root,file),{recursive:true});
  await symlink(resolve('node_modules'),join(root,'node_modules'),'junction');
  const app=await createApp({root,enableAgentBridge:false});
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port+'/footprint/';
  const get=query=>fetch(base+'provision?'+query);
  const query='west=-180&south=-85&east=180&north=85&z=2&layers=places,neon,nws,live-weather,terrain,cad,globe';
  let first;
  await t.test('one clipped receipt, no unauthorized data',async()=>{
    const r=await get(query);
    assert.equal(r.status,200);
    first=await r.json();
    assert.equal(first.warm,false);
    assert.equal(first.validated,false);
    assert.equal(first.left_foot.neon_in_cell,81);
    assert.equal(first.left_foot.places.length,90);
    assert.equal(first.left_foot.unlocated.length,3);
    assert(first.left_foot.unlocated.every(p=>p.lon===null));
    assert.equal(first.right_foot.filter(p=>p.role==='field-site').length,81);
    assert.deepEqual(first.refused.map(p=>p.class),['cad','live-weather','nws','terrain']);
    assert(!first.executed.includes('nws'));
    assert.match(first.left_foot.globe.svg,/^<svg.*<path/);
    assert.equal(Number(r.headers.get('content-length')),first.bytes);
    assert(first.bytes<151000);
    console.log('World receipt bytes:',first.bytes);
  });
  await t.test('exact warm reuse survives a new Python process',async()=>{
    const r=await (await get(query)).json();
    assert.equal(r.warm,true);
    assert.equal(r.slice,first.slice);
    assert.deepEqual(r.executed,[]);
    assert.deepEqual(r.left_foot,first.left_foot);
    assert.equal(r.created,first.created);
  });
  await t.test('same center tile, different geometry or layer set',async()=>{
    const a=await (await get('west=-123&east=-122&south=45&north=46&z=5&layers=neon')).json();
    const b=await (await get('west=-123&east=-122&south=45&north=46&z=5&layers=places')).json();
    const c=await (await get('west=-122.9&east=-122.1&south=45&north=46&z=5&layers=places')).json();
    assert.equal(a.cell,b.cell);assert.equal(c.cell,b.cell);
    assert.equal(a.left_foot.neon_in_cell,1);
    assert.equal(a.left_foot.places.length,1);
    assert.equal(a.left_foot.places[0].also_in,'neon');
    assert.equal(a.right_foot.find(r=>r.role==='field-site').id,a.left_foot.places[0].id);
    assert.equal(b.left_foot.neon_in_cell,0);
    assert.equal(new Set([a.slice,b.slice,c.slice]).size,3);
    assert(!a.warm&&!b.warm&&!c.warm);
  });
  await t.test('antimeridian and invalid requests',async()=>{
    const j=await (await get('west=175&east=-175&south=-80&north=80&z=5')).json();
    assert.equal(j.left_foot.places.length,0);
    for(const q of ['west=NaN','south=88&north=5','z=13','z=2.1','layers=private','z=2&z=3','west=-190'])
      assert.equal((await get(q)).status,400,q);
  });
  await t.test('map stays thin, debounces changes, rejects stale results and survives quiet provider',async t=>{
    const html=await (await fetch(base)).text();
    const dom=new JSDOM(html,{url:base,runScripts:'outside-only',pretendToBeVisual:true});
    const w=dom.window, doc=w.document, el=id=>doc.getElementById(id);
    t.after(()=>{w.dispatchEvent(new w.Event('pagehide'));w.close()});
    assert.equal(doc.querySelectorAll('[id=provision]').length,1);
    assert.deepEqual([...doc.scripts].map(s=>s.getAttribute('src')),['vendor/leaflet/leaflet.js','vendor/footprint-map.js?continuum=1']);
    assert.equal(doc.querySelectorAll('canvas').length,0);
    assert.match(el('static-map').outerHTML,/world.svg/);
    Object.defineProperties(el('map'),{clientWidth:{value:1024},clientHeight:{value:600}});
    let calls=0,offline=false,hold=false,release;
    w.AbortController=globalThis.AbortController; // Use the same realm as Node fetch.
    w.fetch=async(url,options)=>{
      if(url==='atlas/places.json'||url==='atlas/world.svg')return fetch(base+url);
      if(String(url).startsWith('data/reality/'))return new Response(JSON.stringify({type:'FeatureCollection',features:[]}),{headers:{'content-type':'application/json'}});
      assert(url.startsWith('provision?'));
      calls++;
      if(offline) throw Error('offline');
      if(hold) return new Promise(done=>{release=()=>done(Response.json(first))});
      return fetch(base+url,options);
    };
    for(const name of ['leaflet/leaflet.js','footprint-map.js'])
      w.eval(await readFile('public/vendor/'+name,'utf8'));
    const until=async predicate=>{
      for(let i=0;i<80;i++){if(predicate())return;await wait(50)}
      assert.fail(el('provision-status').textContent);
    };
    assert(el('stage').classList.contains('globe'));
    assert(!el('stage').classList.contains('live'));
    assert.equal(calls,0);
    el('zoom-in').click();
    await until(()=>el('stage').classList.contains('live'));
    el('layer-neon').click();el('layer-globe').click();
    await until(()=>!el('provision-globe').hidden);
    assert.equal(calls,1);
    assert(el('provision-records').children.length>0);
    assert(el('reading').children.length>0);
    assert(el('reading').textContent.includes('Michigan Crop Water Atlas'));
    assert(!el('reading').textContent.includes('CompChem'));
    doc.querySelector('[data-read-view]').click();
    await until(()=>el('reading').textContent.includes('Experiment 002'));
    assert(el('reading-note').textContent.includes('locations'));
    assert(el('reading').querySelector('a').href.startsWith('https://protokarya.github.io/sporePrint/'));
    assert.equal(el('provision-records').children.length,0);
    assert(!el('reading').textContent.includes('Yellowstone'));
    hold=true;el('refresh-provision').click();await until(()=>release);
    hold=false;offline=true;el('layer-globe').click();
    await until(()=>el('provision-status').textContent.includes('unavailable'));
    release();await wait(30);
    assert(el('provision-globe').hidden);
    assert.equal(el('reading').children.length,0);
    assert(el('stage').classList.contains('live'));
    assert.equal(el('provision-records').children.length,0);
    assert(el('place-picker').children.length>=10);
    assert.equal(doc.querySelectorAll('canvas').length,0);
    offline=false;
    w.fetch=async(url,options)=>{
      if(url==='atlas/places.json'||url==='atlas/world.svg')return fetch(base+url);
      if(String(url).startsWith('data/reality/'))return new Response(JSON.stringify({type:'FeatureCollection',features:[]}),{headers:{'content-type':'application/json'}});
      const live=await fetch(base+url,options);
      const body=await live.json();
      delete body.slice; delete body.corpus; delete body.drawn;
      if(body.left_foot) delete body.left_foot.globe;
      return Response.json(body);
    };
    el('refresh-provision').click();
    await until(()=>el('provision-detail').textContent.includes('not issued'));
    assert(!el('provision-status').textContent.includes('unavailable'));
    assert(el('reading-note').textContent.includes('unavailable'));
    assert(el('stage').classList.contains('live'));
  });
});

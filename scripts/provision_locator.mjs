import {geoOrthographic, geoPath} from 'd3-geo';
import {readFileSync} from 'node:fs';

// Server-only locator. Never put the global geometry in a map response.
const lon = Number(process.argv[2]), lat = Number(process.argv[3]);
if (!(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)) throw Error('Bad center');
const data = readFileSync(new URL('../public/data/reality/admin-nations.geojson',import.meta.url),'utf8');
const projection = geoOrthographic().translate([128,128]).scale(120)
  .rotate([-lon,-lat]).clipAngle(90).precision(0.7);
const path = geoPath().projection(projection)(JSON.parse(data));
const outline = (path || '').replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi,
  x => String(Math.round(Number(x)*10)/10));
if (!outline || outline.length > 120000 || !/^[MLZ0-9, .-]+$/.test(outline)) throw Error('Drawing budget');
process.stdout.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">'+
  '<circle cx="128" cy="128" r="120" fill="#113958" stroke="#92c9d4"/>'+
  '<path fill="none" stroke="#a0dfc8" stroke-width=".65" d="'+outline+'"/>'+
  '<circle cx="128" cy="128" r="3.4" fill="#ffd166" stroke="#172438"/></svg>');

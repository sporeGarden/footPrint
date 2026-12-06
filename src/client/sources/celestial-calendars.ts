// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * CELESTIAL CALENDARS — lunar · solar · sidereal almanac seats.
 * Astral navigation + planning: stars & moon phases for all time.
 */
import * as L from 'leaflet';
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { almanacNow } from '../globe/celestial-calendars.js';
import { registerSource } from '../datasources.js';
import { escHtml } from '../html.js';
import { loadFeaturesFromUrls } from './geojson-fetch.js';

const LOCAL = [
  '/data/reality/celestial-calendars.geojson',
  '/footprint/data/reality/celestial-calendars.geojson',
];

const FAMILY_COLOR: Readonly<Record<string, string>> = {
  continuum: '#ffffff',
  solar: '#f5c542',
  lunar: '#c0c8d4',
  celestial: '#a8c8ff',
};

export function registerCelestialCalendarsSource(): void {
  registerSource({
    id: dataSourceId('celestial-calendars'),
    name: 'ALMANAC · lunar · solar · celestial',
    category: 'OSINT',
    color: hexColorUnchecked('#f5c542'),
    minZoom: 1,
    fetch: async () => loadFeaturesFromUrls(LOCAL),
    style: (feat) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const c = String(p['color'] ?? FAMILY_COLOR[family] ?? '#f5c542');
      const kind = String(p['kind'] ?? '');
      if (kind.includes('path') || kind.includes('belt') || kind.includes('meridian')) {
        return {
          color: c,
          weight: kind === 'astral-nav-path' ? 2.6 : 2,
          opacity: 0.85,
          dashArray: kind === 'celestial-belt' ? '6 5' : '8 6',
        };
      }
      return { color: c, weight: 1.4, opacity: 0.75 };
    },
    pointToLayer: (feat, latlng) => {
      const p = (feat.properties ?? {}) as Record<string, unknown>;
      const family = String(p['family'] ?? '');
      const kind = String(p['kind'] ?? '');
      const c = String(p['color'] ?? FAMILY_COLOR[family] ?? '#f5c542');
      const r =
        kind === 'calendar-law'
          ? 10
          : kind === 'lunar-phase'
            ? 6
            : kind.includes('observatory') || kind.includes('almanac')
              ? 7
              : 5;
      return L.circleMarker(latlng, {
        radius: r,
        color: kind === 'calendar-law' ? '#ffffff' : c,
        fillColor: c,
        fillOpacity: 0.9,
        weight: kind === 'calendar-law' ? 2.5 : 1.3,
      });
    },
    popupContent: (f) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const live = almanacNow();
      let html = `<b>${escHtml(String(p['name'] ?? 'almanac'))}</b>`;
      if (p['family']) html += `<br>family <b>${escHtml(String(p['family']))}</b>`;
      if (p['kind']) html += `<br>${escHtml(String(p['kind']))}`;
      if (p['phase']) html += `<br>phase ${escHtml(String(p['emoji'] ?? ''))} ${escHtml(String(p['phase']))}`;
      if (p['note']) html += `<br><i>${escHtml(String(p['note']))}</i>`;
      if (p['law']) html += `<br><i>${escHtml(String(p['law']))}</i>`;
      html += `<br><hr style="border-color:#2a3340;margin:6px 0">`;
      html += `<b>NOW</b> ${escHtml(live.lunar.emoji)} ${escHtml(live.lunar.name)} · d${live.lunar.monthDay}`;
      html += `<br>☉ ${escHtml(live.solar.season)} → ${escHtml(live.solar.nextMarker)}`;
      html += `<br>✶ ${escHtml(live.celestial.zodiacSeason)}`;
      html += `<br><i>${escHtml(live.law)}</i>`;
      return html;
    },
  });
}

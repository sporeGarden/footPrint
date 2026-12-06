// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Live almanac — lunar · solar · celestial calendars for "now".
 * Astral navigation + planning: stars + moon phases = time for all ages.
 */
import { julianDate, moonPhase, type MoonPhase } from '../astro.js';

const SYNODIC = 29.530588853;
const TROPICAL_YEAR = 365.24219;
/** Approx J2000 March equinox JD (teaching; drifts ~minutes/year). */
const EQUINOX_MAR_J2000 = 2451623.815972;

export type SolarAlmanac = {
  readonly tropicalYearDay: number; // 0..365-ish from Mar equinox
  readonly season: 'spring' | 'summer' | 'autumn' | 'winter';
  readonly nextMarker: string;
  readonly dayOfGregorianYear: number;
};

export type CelestialAlmanac = {
  readonly julianDay: number;
  readonly siderealHint: string;
  readonly zodiacSeason: string;
};

export type AlmanacNow = {
  readonly ts: string;
  readonly lunar: MoonPhase & { readonly synodicFrac: number; readonly monthDay: number };
  readonly solar: SolarAlmanac;
  readonly celestial: CelestialAlmanac;
  readonly law: string;
};

function gregorianDayOfYear(dt: Date): number {
  const start = Date.UTC(dt.getUTCFullYear(), 0, 0);
  const now = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
  return Math.floor((now - start) / 86400000);
}

export function solarAlmanac(dt: Date = new Date()): SolarAlmanac {
  const jd = julianDate(dt);
  let day = (jd - EQUINOX_MAR_J2000) % TROPICAL_YEAR;
  if (day < 0) day += TROPICAL_YEAR;
  let season: SolarAlmanac['season'];
  let nextMarker: string;
  if (day < 92.75) {
    season = 'spring';
    nextMarker = 'June solstice';
  } else if (day < 186.4) {
    season = 'summer';
    nextMarker = 'September equinox';
  } else if (day < 278.9) {
    season = 'autumn';
    nextMarker = 'December solstice';
  } else {
    season = 'winter';
    nextMarker = 'March equinox';
  }
  return {
    tropicalYearDay: day,
    season,
    nextMarker,
    dayOfGregorianYear: gregorianDayOfYear(dt),
  };
}

const ZODIAC = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export function celestialAlmanac(dt: Date = new Date()): CelestialAlmanac {
  const jd = julianDate(dt);
  const solar = solarAlmanac(dt);
  // Tropical zodiac season ≈ solar year / 12 from Mar equinox
  const zi = Math.min(11, Math.floor((solar.tropicalYearDay / TROPICAL_YEAR) * 12));
  return {
    julianDay: jd,
    siderealHint: 'sidereal day ≈ 23h56m · star clock for astral nav',
    zodiacSeason: ZODIAC[zi] ?? 'Aries',
  };
}

export function almanacNow(dt: Date = new Date()): AlmanacNow {
  const lunar = moonPhase(dt);
  const synodicFrac = lunar.ageDays / SYNODIC;
  return {
    ts: dt.toISOString(),
    lunar: {
      ...lunar,
      synodicFrac,
      monthDay: Math.floor(lunar.ageDays) + 1,
    },
    solar: solarAlmanac(dt),
    celestial: celestialAlmanac(dt),
    law: 'ALMANAC · lunar phases · solar tropical year · celestial sidereal — astral nav for all time',
  };
}

export function almanacHudLine(dt: Date = new Date()): string {
  const a = almanacNow(dt);
  return (
    `ALMANAC ${a.lunar.emoji} ${a.lunar.name} d${a.lunar.monthDay}` +
    ` · ☉ ${a.solar.season} → ${a.solar.nextMarker}` +
    ` · ✶ ${a.celestial.zodiacSeason}`
  );
}

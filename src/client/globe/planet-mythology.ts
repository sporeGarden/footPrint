// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Classical planet mythology — Roman names we speak, Greek (and kin) they came from.
 * OSINT: Wikipedia Classical planet / Planet § Mythology and naming.
 *
 * Sun: Helios = Titan sun-god of the classical wanderer; Apollo later solar Olympian.
 * Moon: Selene = Titan moon; Artemis/Diana later lunar Olympians.
 */
export type PlanetMyth = {
  id: string;
  body: string;
  roman: string;
  greek: string;
  /** Extra Greek / Olympian overlay when distinct from the classical planet-god */
  greekAlt?: string;
  babylonian?: string;
  domain: string;
  weekday?: string;
};

/** Seven classical wanderers + Earth + outer moderns that reused the pantheon. */
export const PLANET_MYTHOLOGY: readonly PlanetMyth[] = [
  {
    id: 'sun',
    body: 'Sun',
    roman: 'Sol',
    greek: 'Helios',
    greekAlt: 'Apollo',
    babylonian: 'Shamash',
    domain: 'sun · light · prophecy',
    weekday: 'Sunday',
  },
  {
    id: 'moon',
    body: 'Moon',
    roman: 'Luna',
    greek: 'Selene',
    greekAlt: 'Artemis',
    babylonian: 'Sin',
    domain: 'moon · night · hunt',
    weekday: 'Monday',
  },
  {
    id: 'mercury',
    body: 'Mercury',
    roman: 'Mercury',
    greek: 'Hermes',
    babylonian: 'Nabu',
    domain: 'messenger · trade · wit',
    weekday: 'Wednesday',
  },
  {
    id: 'venus',
    body: 'Venus',
    roman: 'Venus',
    greek: 'Aphrodite',
    babylonian: 'Ishtar',
    domain: 'love · beauty',
    weekday: 'Friday',
  },
  {
    id: 'earth',
    body: 'Earth',
    roman: 'Terra',
    greek: 'Gaia',
    greekAlt: 'Gaea',
    domain: 'earth · living world',
  },
  {
    id: 'mars',
    body: 'Mars',
    roman: 'Mars',
    greek: 'Ares',
    babylonian: 'Nergal',
    domain: 'war · iron · blood-red',
    weekday: 'Tuesday',
  },
  {
    id: 'jupiter',
    body: 'Jupiter',
    roman: 'Jupiter',
    greek: 'Zeus',
    babylonian: 'Marduk',
    domain: 'king of gods · thunder',
    weekday: 'Thursday',
  },
  {
    id: 'saturn',
    body: 'Saturn',
    roman: 'Saturn',
    greek: 'Cronus',
    babylonian: 'Ninurta',
    domain: 'time · harvest · Titans',
    weekday: 'Saturday',
  },
  {
    id: 'uranus',
    body: 'Uranus',
    roman: 'Uranus',
    greek: 'Ouranos',
    babylonian: 'Anu',
    domain: 'sky father',
  },
  {
    id: 'neptune',
    body: 'Neptune',
    roman: 'Neptune',
    greek: 'Poseidon',
    domain: 'sea · quake',
  },
  {
    id: 'pluto',
    body: 'Pluto',
    roman: 'Pluto',
    greek: 'Hades',
    domain: 'underworld · wealth',
  },
] as const;

const byId = new Map(PLANET_MYTHOLOGY.map((m) => [m.id, m]));

export function planetMyth(id: string): PlanetMyth | undefined {
  return byId.get(id);
}

/** Short HUD tag: Ares  /  Sol · Helios/Apollo  (Roman planet name already on pin) */
export function mythTag(id: string): string | undefined {
  const m = byId.get(id);
  if (!m) return undefined;
  const greek = m.greekAlt ? `${m.greek}/${m.greekAlt}` : m.greek;
  // Sun / Moon / Earth speak Latin+Greek (Sol, Luna, Terra ≠ English alone)
  if (m.id === 'sun' || m.id === 'moon' || m.id === 'earth') {
    return `${m.roman} · ${greek}`;
  }
  // Mercury…Pluto — English pin is already the Roman god; show Greek twin
  return greek;
}

/** Append myth into an existing body note without duplicating. */
export function withMythNote(id: string, base: string): string {
  const tag = mythTag(id);
  if (!tag) return base;
  if (base.includes(tag) || base.includes('Ares') || base.includes('Apollo')) return base;
  return `${tag} · ${base}`;
}

// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Solar moon types + palette — split from solar-moons.ts (cycle 15 redox MAX).
 */
export type MoonParent = 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';

export type SolarMoon = {
  id: string;
  name: string;
  parent: MoonParent;
  /** Mean radius km */
  radiusKm: number;
  /** Semi-major axis km (approx) */
  orbitKm: number;
  color: string;
  /** Surface walk / dive enabled */
  walkable: boolean;
  /** Body-native CRS label */
  crs: string;
  walk?: { lat: number; lon: number; zoom: number };
  /** Special aliases (Ganymede → Kenshi.Reborn) */
  alias?: string;
  note?: string;
  /** Designation e.g. Jupiter III */
  designation?: string;
};

export const JUP = '#e0a86a';
export const SAT = '#f0d090';
export const URA = '#7ec8e0';
export const NEP = '#4169e1';
export const PLU = '#c4a882';

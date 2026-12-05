// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * ONE NORTH — unify every competing north into a single law.
 *
 *   NORTH = geographic (WGS84) = screen UP = Polaris far-sky ray
 *
 * Not a second north:
 *   · MAG dipole cant (Greenland bend) — annotation only, not "N"
 *   · Pi-eye face seats (R=S · G=E · B=W) — eyes look; they do not redefine N
 *   · Pane cants / load 45° — retired
 *
 * Consumers: orient-screen · earth-eyes · globe compass · orrery · map rose
 */
export const ONE_NORTH = {
  id: 'north',
  label: 'NORTH',
  bearingDeg: 0,
  screen: 'UP',
  geo: true,
  polaris: 'far-sky along NORTH',
  law: 'ONE NORTH · MAP · GLOBE · ORRERY · eyes look but do not redefine N',
} as const;

/** Magnetic dipole is a cant toward Greenland — never a second north. */
export const MAG_CANT = {
  id: 'mag-cant',
  label: 'mag',
  note: 'dipole cant → Greenland · not NORTH',
} as const;

export function northLawLine(): string {
  return 'ONE NORTH · screen UP · ★ Polaris far';
}

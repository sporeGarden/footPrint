// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Bright constellations for the outer celestial field —
 * Orion · Dippers · Cassiopeia · Cygnus · Scorpius · Leo · Crux · more.
 * RA/Dec deg J2000.
 */
export type SkyStar = { ra: number; dec: number; mag: number; name: string };
export type Constellation = {
  id: string;
  name: string;
  zodiac?: string;
  stars: SkyStar[];
  /** indices into stars[] forming line segments */
  lines: readonly (readonly [number, number])[];
};

/** Named stars used by stick figures. */
export const CONSTELLATION_STARS: Readonly<Record<string, SkyStar>> = {
  Betelgeuse: { ra: 88.7929, dec: 7.4071, mag: 0.5, name: 'Betelgeuse' },
  Rigel: { ra: 78.6345, dec: -8.2016, mag: 0.1, name: 'Rigel' },
  Bellatrix: { ra: 81.2828, dec: 6.3497, mag: 1.6, name: 'Bellatrix' },
  Mintaka: { ra: 83.0017, dec: -0.2991, mag: 2.2, name: 'Mintaka' },
  Alnilam: { ra: 84.0534, dec: -1.2019, mag: 1.7, name: 'Alnilam' },
  Alnitak: { ra: 85.1897, dec: -1.9426, mag: 1.8, name: 'Alnitak' },
  Saiph: { ra: 86.9391, dec: -9.6696, mag: 2.1, name: 'Saiph' },
  Meissa: { ra: 83.8456, dec: 9.9342, mag: 3.5, name: 'Meissa' },
  // Big Dipper (Ursa Major)
  Dubhe: { ra: 165.932, dec: 61.751, mag: 1.8, name: 'Dubhe' },
  Merak: { ra: 165.46, dec: 56.382, mag: 2.4, name: 'Merak' },
  Phecda: { ra: 178.458, dec: 53.695, mag: 2.4, name: 'Phecda' },
  Megrez: { ra: 183.952, dec: 57.033, mag: 3.3, name: 'Megrez' },
  Alioth: { ra: 193.507, dec: 55.96, mag: 1.8, name: 'Alioth' },
  Mizar: { ra: 200.981, dec: 54.925, mag: 2.2, name: 'Mizar' },
  Alkaid: { ra: 206.885, dec: 49.313, mag: 1.9, name: 'Alkaid' },
  // Little Dipper (Ursa Minor)
  Polaris: { ra: 37.9546, dec: 89.2642, mag: 2.0, name: 'Polaris' },
  Yildun: { ra: 263.054, dec: 86.586, mag: 4.3, name: 'Yildun' },
  EpsilonUMi: { ra: 251.493, dec: 82.037, mag: 4.2, name: 'ε UMi' },
  ZetaUMi: { ra: 236.015, dec: 77.794, mag: 4.3, name: 'ζ UMi' },
  Kochab: { ra: 222.676, dec: 74.155, mag: 2.1, name: 'Kochab' },
  Pherkad: { ra: 230.182, dec: 71.834, mag: 3.0, name: 'Pherkad' },
  EtaUMi: { ra: 244.28, dec: 75.755, mag: 5.0, name: 'η UMi' },
  // Cassiopeia — W
  Caph: { ra: 2.295, dec: 59.15, mag: 2.3, name: 'Caph' },
  Schedar: { ra: 10.127, dec: 56.537, mag: 2.2, name: 'Schedar' },
  GammaCas: { ra: 14.177, dec: 60.717, mag: 2.5, name: 'γ Cas' },
  Ruchbah: { ra: 21.454, dec: 60.235, mag: 2.7, name: 'Ruchbah' },
  Segin: { ra: 28.599, dec: 63.67, mag: 3.4, name: 'Segin' },
  // Cygnus — Northern Cross
  Deneb: { ra: 310.358, dec: 45.28, mag: 1.3, name: 'Deneb' },
  Sadr: { ra: 305.557, dec: 40.257, mag: 2.2, name: 'Sadr' },
  GienahCyg: { ra: 312.955, dec: 33.97, mag: 2.5, name: 'Gienah' },
  DeltaCyg: { ra: 296.244, dec: 45.131, mag: 2.9, name: 'δ Cyg' },
  Albireo: { ra: 292.68, dec: 27.96, mag: 3.0, name: 'Albireo' },
  // Scorpius
  Antares: { ra: 247.352, dec: -26.432, mag: 1.1, name: 'Antares' },
  Dschubba: { ra: 240.083, dec: -22.622, mag: 2.3, name: 'Dschubba' },
  PiSco: { ra: 241.621, dec: -26.114, mag: 2.9, name: 'π Sco' },
  SigmaSco: { ra: 245.297, dec: -25.593, mag: 2.9, name: 'σ Sco' },
  TauSco: { ra: 248.97, dec: -28.216, mag: 2.8, name: 'τ Sco' },
  EpsilonSco: { ra: 252.541, dec: -34.293, mag: 2.3, name: 'ε Sco' },
  ZetaSco: { ra: 254.993, dec: -42.362, mag: 3.6, name: 'ζ Sco' },
  EtaSco: { ra: 259.326, dec: -43.3, mag: 3.3, name: 'η Sco' },
  ThetaSco: { ra: 262.691, dec: -37.104, mag: 1.9, name: 'θ Sco' },
  Shaula: { ra: 263.402, dec: -37.104, mag: 1.6, name: 'Shaula' },
  Lesath: { ra: 262.006, dec: -37.296, mag: 2.7, name: 'Lesath' },
  // Leo
  Regulus: { ra: 152.093, dec: 11.967, mag: 1.4, name: 'Regulus' },
  Algieba: { ra: 154.993, dec: 19.841, mag: 2.6, name: 'Algieba' },
  Adhafera: { ra: 154.173, dec: 23.417, mag: 3.5, name: 'Adhafera' },
  Rasalas: { ra: 148.19, dec: 26.007, mag: 3.9, name: 'Rasalas' },
  Zosma: { ra: 168.527, dec: 20.524, mag: 2.6, name: 'Zosma' },
  Chertan: { ra: 168.56, dec: 15.43, mag: 3.3, name: 'Chertan' },
  Denebola: { ra: 177.265, dec: 14.572, mag: 2.1, name: 'Denebola' },
  // Crux (Southern Cross)
  Acrux: { ra: 186.65, dec: -63.099, mag: 0.8, name: 'Acrux' },
  Mimosa: { ra: 191.93, dec: -59.689, mag: 1.3, name: 'Mimosa' },
  Gacrux: { ra: 187.791, dec: -57.113, mag: 1.6, name: 'Gacrux' },
  DeltaCru: { ra: 183.786, dec: -58.749, mag: 2.8, name: 'δ Cru' },
  // Aquila
  Altair: { ra: 297.696, dec: 8.868, mag: 0.8, name: 'Altair' },
  Tarazed: { ra: 296.565, dec: 10.613, mag: 2.7, name: 'Tarazed' },
  Alshain: { ra: 299.688, dec: 6.407, mag: 3.4, name: 'Alshain' },
  // Lyra
  Vega: { ra: 279.235, dec: 38.784, mag: 0.0, name: 'Vega' },
  Sheliak: { ra: 282.52, dec: 33.363, mag: 3.5, name: 'Sheliak' },
  Sulafat: { ra: 284.736, dec: 32.69, mag: 3.2, name: 'Sulafat' },
  // Taurus
  Aldebaran: { ra: 68.98, dec: 16.509, mag: 0.9, name: 'Aldebaran' },
  Elnath: { ra: 81.573, dec: 28.608, mag: 1.7, name: 'Elnath' },
  Ain: { ra: 67.154, dec: 19.181, mag: 3.5, name: 'Ain' },
  // Gemini
  Castor: { ra: 113.65, dec: 31.888, mag: 1.6, name: 'Castor' },
  Pollux: { ra: 116.329, dec: 28.026, mag: 1.1, name: 'Pollux' },
  Alhena: { ra: 99.428, dec: 16.399, mag: 1.9, name: 'Alhena' },
  Tejat: { ra: 95.74, dec: 22.514, mag: 2.9, name: 'Tejat' },
  // Andromeda (galaxy host)
  Alpheratz: { ra: 2.097, dec: 29.091, mag: 2.1, name: 'Alpheratz' },
  Mirach: { ra: 17.433, dec: 35.62, mag: 2.1, name: 'Mirach' },
  Almach: { ra: 30.975, dec: 42.33, mag: 2.1, name: 'Almach' },
};

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: 'orion',
    name: 'Orion',
    zodiac: 'Gemini/Taurus gate',
    stars: [
      CONSTELLATION_STARS.Betelgeuse!,
      CONSTELLATION_STARS.Bellatrix!,
      CONSTELLATION_STARS.Mintaka!,
      CONSTELLATION_STARS.Alnilam!,
      CONSTELLATION_STARS.Alnitak!,
      CONSTELLATION_STARS.Rigel!,
      CONSTELLATION_STARS.Saiph!,
      CONSTELLATION_STARS.Meissa!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [0, 4],
      [2, 3],
      [3, 4],
      [4, 6],
      [2, 5],
      [5, 6],
      [1, 7],
      [0, 7],
    ],
  },
  {
    id: 'ursa-major',
    name: 'Big Dipper',
    zodiac: 'points → Polaris',
    stars: [
      CONSTELLATION_STARS.Dubhe!,
      CONSTELLATION_STARS.Merak!,
      CONSTELLATION_STARS.Phecda!,
      CONSTELLATION_STARS.Megrez!,
      CONSTELLATION_STARS.Alioth!,
      CONSTELLATION_STARS.Mizar!,
      CONSTELLATION_STARS.Alkaid!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [3, 0],
    ],
  },
  {
    id: 'ursa-minor',
    name: 'Little Dipper',
    zodiac: 'Polaris · true N',
    stars: [
      CONSTELLATION_STARS.Polaris!,
      CONSTELLATION_STARS.Yildun!,
      CONSTELLATION_STARS.EpsilonUMi!,
      CONSTELLATION_STARS.ZetaUMi!,
      CONSTELLATION_STARS.Kochab!,
      CONSTELLATION_STARS.Pherkad!,
      CONSTELLATION_STARS.EtaUMi!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    zodiac: 'W · circumpolar',
    stars: [
      CONSTELLATION_STARS.Caph!,
      CONSTELLATION_STARS.Schedar!,
      CONSTELLATION_STARS.GammaCas!,
      CONSTELLATION_STARS.Ruchbah!,
      CONSTELLATION_STARS.Segin!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    zodiac: 'Northern Cross · MW spine',
    stars: [
      CONSTELLATION_STARS.Deneb!,
      CONSTELLATION_STARS.Sadr!,
      CONSTELLATION_STARS.GienahCyg!,
      CONSTELLATION_STARS.DeltaCyg!,
      CONSTELLATION_STARS.Albireo!,
    ],
    lines: [
      [0, 1],
      [1, 4],
      [1, 2],
      [1, 3],
    ],
  },
  {
    id: 'scorpius',
    name: 'Scorpius',
    zodiac: 'hook · galactic center',
    stars: [
      CONSTELLATION_STARS.Dschubba!,
      CONSTELLATION_STARS.PiSco!,
      CONSTELLATION_STARS.Antares!,
      CONSTELLATION_STARS.SigmaSco!,
      CONSTELLATION_STARS.TauSco!,
      CONSTELLATION_STARS.EpsilonSco!,
      CONSTELLATION_STARS.ZetaSco!,
      CONSTELLATION_STARS.EtaSco!,
      CONSTELLATION_STARS.ThetaSco!,
      CONSTELLATION_STARS.Shaula!,
      CONSTELLATION_STARS.Lesath!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [0, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
    ],
  },
  {
    id: 'leo',
    name: 'Leo',
    zodiac: 'sickle',
    stars: [
      CONSTELLATION_STARS.Regulus!,
      CONSTELLATION_STARS.Algieba!,
      CONSTELLATION_STARS.Adhafera!,
      CONSTELLATION_STARS.Rasalas!,
      CONSTELLATION_STARS.Zosma!,
      CONSTELLATION_STARS.Chertan!,
      CONSTELLATION_STARS.Denebola!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 5],
      [5, 6],
      [4, 6],
    ],
  },
  {
    id: 'crux',
    name: 'Southern Cross',
    zodiac: 'Crux · south find',
    stars: [
      CONSTELLATION_STARS.Acrux!,
      CONSTELLATION_STARS.Mimosa!,
      CONSTELLATION_STARS.Gacrux!,
      CONSTELLATION_STARS.DeltaCru!,
    ],
    lines: [
      [0, 2],
      [1, 3],
    ],
  },
  {
    id: 'aquila',
    name: 'Aquila',
    zodiac: 'Summer Triangle',
    stars: [
      CONSTELLATION_STARS.Altair!,
      CONSTELLATION_STARS.Tarazed!,
      CONSTELLATION_STARS.Alshain!,
    ],
    lines: [
      [1, 0],
      [0, 2],
    ],
  },
  {
    id: 'lyra',
    name: 'Lyra',
    zodiac: 'Vega · Summer Triangle',
    stars: [
      CONSTELLATION_STARS.Vega!,
      CONSTELLATION_STARS.Sheliak!,
      CONSTELLATION_STARS.Sulafat!,
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 0],
    ],
  },
  {
    id: 'taurus',
    name: 'Taurus',
    zodiac: 'Aldebaran · V',
    stars: [
      CONSTELLATION_STARS.Aldebaran!,
      CONSTELLATION_STARS.Ain!,
      CONSTELLATION_STARS.Elnath!,
    ],
    lines: [
      [0, 1],
      [0, 2],
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    zodiac: 'twins',
    stars: [
      CONSTELLATION_STARS.Castor!,
      CONSTELLATION_STARS.Pollux!,
      CONSTELLATION_STARS.Alhena!,
      CONSTELLATION_STARS.Tejat!,
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
    ],
  },
  {
    id: 'andromeda',
    name: 'Andromeda',
    zodiac: 'hosts M31',
    stars: [
      CONSTELLATION_STARS.Alpheratz!,
      CONSTELLATION_STARS.Mirach!,
      CONSTELLATION_STARS.Almach!,
    ],
    lines: [
      [0, 1],
      [1, 2],
    ],
  },
];

/** Pointer stars Dubhe–Merak → Polaris (north find). */
export const DIPPER_TO_POLARIS: readonly [SkyStar, SkyStar, SkyStar] = [
  CONSTELLATION_STARS.Merak!,
  CONSTELLATION_STARS.Dubhe!,
  CONSTELLATION_STARS.Polaris!,
];

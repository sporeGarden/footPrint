// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared layer catalog — one ID per semantic layer across mercator + globe.
 */
export const CATALOG_FOLDER_ORDER = [
  'Earth',
  'Water',
  'Ice',
  'Biomes',
  'Celestial',
  'OSINT',
  'Admin',
  'Parks',
  'Michigan',
  'Local',
  'Private',
  'Transit',
  'Other',
] as const;

export type CatalogFolder = (typeof CATALOG_FOLDER_ORDER)[number];
export type LayerSurface = 'leaflet' | 'globe';
export type ViewPackId = 'hyperlocal' | 'local' | 'world' | 'globe';

export type CatalogEntry = {
  readonly id: string;
  readonly folder: CatalogFolder;
  readonly label: string;
  readonly surfaces: readonly LayerSurface[];
  readonly packs?: readonly ViewPackId[];
};

/** Globe plate toggles (canvas) — synthetic datasources. */
export const GLOBE_PLATE_IDS = {
  land: 'globe-land',
  hydro: 'globe-hydrosphere',
  biomes: 'globe-biomes',
  plates: 'globe-plates',
} as const;

/** Leaflet / tri-web sources that feed globe arcs+pins when enabled. */
export const TRI_WEB_SOURCE_IDS = [
  'osint-tri',
  'eurasia-deeptime',
  'mercator-cad',
  'satisfactory-cad',
  'luna-celestial-mirror',
  'celestial-calendars',
  'cosmos-tri',
  'hydrothermal-earth',
  'antarctica-south-pole',
  'national-parks-world',
  'wikipedia-null-core',
  'wikipedia-deep-well',
  'live-rivers',
  'one-water-cycle',
  'yakko-nations-poi',
  'constellations-myth',
  'zodiac-far-anchors',
  'deep-time-earth',
  'human-ages',
] as const;

const ENTRIES: readonly CatalogEntry[] = [
  // Earth / globe plates
  {
    id: GLOBE_PLATE_IDS.land,
    folder: 'Earth',
    label: 'Globe land',
    surfaces: ['globe'],
    packs: ['globe'],
  },
  {
    id: GLOBE_PLATE_IDS.plates,
    folder: 'Earth',
    label: 'Globe plate seams',
    surfaces: ['globe'],
    packs: ['globe'],
  },
  {
    id: 'lithosphere-plates',
    folder: 'Earth',
    label: 'Lithosphere plates',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'deep-time-earth',
    folder: 'Earth',
    label: 'Deep time · Chicxulub · Pangaea',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'human-ages',
    folder: 'OSINT',
    label: 'Human ages · Africa → info',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'earth-was-is-now',
    folder: 'Earth',
    label: 'Earth was·is·now',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'three-modalities',
    folder: 'OSINT',
    label: 'Three Modalities · 0·1·null',
    surfaces: ['leaflet', 'globe'],
    packs: ['local', 'world', 'globe', 'hyperlocal'],
  },
  {
    id: 'real-coasts-targets',
    folder: 'Earth',
    label: 'Real coasts',
    surfaces: ['leaflet'],
    packs: ['world'],
  },

  // Water
  {
    id: GLOBE_PLATE_IDS.hydro,
    folder: 'Water',
    label: 'Globe hydrosphere',
    surfaces: ['globe'],
    packs: ['globe'],
  },
  {
    id: 'hydrosphere-globe',
    folder: 'Water',
    label: 'Hydrosphere (lakes·reefs·ice)',
    surfaces: ['leaflet'],
    packs: ['world', 'globe'],
  },
  {
    id: 'water-flow',
    folder: 'Water',
    label: 'Water flow',
    surfaces: ['leaflet'],
    packs: ['world', 'local'],
  },
  {
    id: 'depth-height',
    folder: 'Water',
    label: 'Depth · height',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'hydrothermal-earth',
    folder: 'Water',
    label: 'Hydrothermal · trench',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'yellowstone-taq',
    folder: 'Water',
    label: 'Yellowstone · Thermus → Taq',
    surfaces: ['leaflet'],
    packs: ['local', 'world'],
  },

  // Ice
  {
    id: 'antarctica-south-pole',
    folder: 'Ice',
    label: 'Antarctica · South Pole',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },

  // Biomes
  {
    id: GLOBE_PLATE_IDS.biomes,
    folder: 'Biomes',
    label: 'Globe biomes',
    surfaces: ['globe'],
    packs: ['globe'],
  },
  {
    id: 'biomes-desert-tundra',
    folder: 'Biomes',
    label: 'Deserts · tundras',
    surfaces: ['leaflet'],
    packs: ['world', 'globe'],
  },

  // OSINT
  {
    id: 'osint-tri',
    folder: 'OSINT',
    label: 'OSINT tri',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'unesco-heritage',
    folder: 'OSINT',
    label: 'UNESCO heritage',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'world-cad',
    folder: 'OSINT',
    label: 'World CAD',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'yakko-nations-poi',
    folder: 'OSINT',
    label: 'Yakko nations POI · tri',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'constellations-myth',
    folder: 'Celestial',
    label: 'Constellations · 88 IAU + myth',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'zodiac-far-anchors',
    folder: 'Celestial',
    label: 'Zodiac FAR · orrery↔starfield',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'body-knn',
    folder: 'OSINT',
    label: 'Body KNN',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'au-golden',
    folder: 'OSINT',
    label: 'AU golden',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'solar-celestial-triad',
    folder: 'OSINT',
    label: 'Solar celestial triad',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'planet-surfaces',
    folder: 'OSINT',
    label: 'Planet surfaces · Skellig dancer',
    surfaces: ['leaflet'],
    packs: ['world', 'globe'],
  },
  {
    id: 'solar-moons',
    folder: 'OSINT',
    label: 'Solar moons · Luna · Kenshi.Reborn',
    surfaces: ['leaflet'],
    packs: ['world', 'globe'],
  },
  {
    id: 'intergalactic-targets',
    folder: 'OSINT',
    label: 'GALAXY · Andromeda + furthest wiki',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'milky-way-stars',
    folder: 'OSINT',
    label: 'Milky Way · named stars (every-star stage)',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'upper-mesh-willis',
    folder: 'OSINT',
    label: 'UPPER mesh · Willis cloud layer',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'wikipedia-null-core',
    folder: 'OSINT',
    label: 'Wikipedia NULL CORE · capitals→Earth',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe', 'local'],
  },
  {
    id: 'wikipedia-deep-well',
    folder: 'OSINT',
    label: 'Wikipedia DEEP WELL · drink',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'live-rivers',
    folder: 'OSINT',
    label: 'LIVE RIVERS · cams · sat · sensors',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe', 'local'],
  },
  {
    id: 'one-water-cycle',
    folder: 'Water',
    label: 'ONE WATER · sea→cloud→geyser · SETI',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'website-atlas',
    folder: 'OSINT',
    label: 'Website atlas',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'mercator-cad',
    folder: 'OSINT',
    label: 'Mercator CAD',
    surfaces: ['leaflet', 'globe'],
    packs: ['world'],
  },
  {
    id: 'satisfactory-cad',
    folder: 'Local',
    label: 'Satisfactory CAD · roads · cars · buildings',
    surfaces: ['leaflet', 'globe'],
    packs: ['local', 'world'],
  },
  {
    id: 'luna-celestial-mirror',
    folder: 'OSINT',
    label: '☾ LUNA MIRROR · sea remote time',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'celestial-calendars',
    folder: 'OSINT',
    label: 'ALMANAC · lunar · solar · celestial',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'eurasia-deeptime',
    folder: 'OSINT',
    label: 'Eurasia deeptime',
    surfaces: ['leaflet', 'globe'],
    packs: ['world'],
  },
  {
    id: 'kenshi-atlas',
    folder: 'OSINT',
    label: 'Kenshi atlas',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'cosmos-tri',
    folder: 'OSINT',
    label: 'Cosmos tri',
    surfaces: ['leaflet', 'globe'],
    packs: ['world'],
  },
  {
    id: 'outer-bounce-tri',
    folder: 'OSINT',
    label: 'Outer bounce tri',
    surfaces: ['leaflet'],
    packs: ['world'],
  },

  // Admin
  {
    id: 'admin-nations',
    folder: 'Admin',
    label: 'Nations',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'admin-us-states',
    folder: 'Admin',
    label: 'US states',
    surfaces: ['leaflet'],
    packs: ['world'],
  },

  // Parks
  {
    id: 'national-parks-world',
    folder: 'Parks',
    label: 'World national parks',
    surfaces: ['leaflet', 'globe'],
    packs: ['world', 'globe'],
  },
  {
    id: 'us-national-parks',
    folder: 'Parks',
    label: 'US national parks',
    surfaces: ['leaflet'],
    packs: ['world'],
  },
  {
    id: 'mi-state-parks',
    folder: 'Parks',
    label: 'MI state parks',
    surfaces: ['leaflet'],
    packs: ['local', 'world'],
  },
  {
    id: 'lansing-city-parks',
    folder: 'Parks',
    label: 'Lansing city parks',
    surfaces: ['leaflet'],
    packs: ['local'],
  },

  // Michigan
  {
    id: 'mi-cad',
    folder: 'Michigan',
    label: 'Michigan CAD',
    surfaces: ['leaflet'],
    packs: ['local', 'world'],
  },

  // Local
  {
    id: 'street-ground',
    folder: 'Local',
    label: 'Street ground',
    surfaces: ['leaflet'],
    packs: ['local'],
  },
  {
    id: 'meteorology',
    folder: 'Local',
    label: 'Meteorology',
    surfaces: ['leaflet'],
    packs: ['local'],
  },
  {
    id: 'mesh-ears',
    folder: 'Local',
    label: 'Mesh ears',
    surfaces: ['leaflet'],
    packs: ['local'],
  },
  {
    id: 'lansing-privacy-triad',
    folder: 'Local',
    label: 'Lansing privacy triad',
    surfaces: ['leaflet'],
    packs: ['local', 'world'],
  },

  // Private
  {
    id: 'house-inner-tri',
    folder: 'Private',
    label: 'House inner tri',
    surfaces: ['leaflet'],
  },
  {
    id: 'house-beacon-rays',
    folder: 'Private',
    label: 'House beacon rays',
    surfaces: ['leaflet'],
  },
  {
    id: 'lan-wire-radio',
    folder: 'Private',
    label: 'LAN wire·radio',
    surfaces: ['leaflet'],
  },
  {
    id: 'brain-triad-lan',
    folder: 'Private',
    label: 'Brain triad LAN',
    surfaces: ['leaflet'],
  },
  {
    id: 'live-signal-tri',
    folder: 'Private',
    label: 'Live signal tri',
    surfaces: ['leaflet'],
  },
  {
    id: 'lan-illuminate',
    folder: 'Private',
    label: 'LAN illuminate',
    surfaces: ['leaflet'],
  },
  {
    id: 'lan1-inner-full',
    folder: 'Private',
    label: 'LAN1 inner full',
    surfaces: ['leaflet'],
  },
  {
    id: 'lan1-mountains',
    folder: 'Private',
    label: 'LAN1 mountains',
    surfaces: ['leaflet'],
  },
  {
    id: 'gate-body',
    folder: 'Private',
    label: 'Gate body',
    surfaces: ['leaflet'],
  },
];

const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

export function catalogEntry(id: string): CatalogEntry | undefined {
  return BY_ID.get(id);
}

export function catalogFolderFor(id: string): CatalogFolder | undefined {
  return BY_ID.get(id)?.folder;
}

export function catalogIdsForPack(pack: ViewPackId): string[] {
  // Hyper local inherits local desk plates + any explicit hyperlocal tags
  if (pack === 'hyperlocal') {
    return ENTRIES.filter(
      (e) => e.packs?.includes('hyperlocal') || e.packs?.includes('local'),
    ).map((e) => e.id);
  }
  return ENTRIES.filter((e) => e.packs?.includes(pack)).map((e) => e.id);
}

export function listCatalogEntries(): readonly CatalogEntry[] {
  return ENTRIES;
}

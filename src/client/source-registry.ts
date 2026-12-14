// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Manifest-driven source registration — discovers registrars at runtime
 * based on endpoint availability from the manifest registry.
 */

import { endpointKey, tryGetEndpoint, type EndpointKey } from '../core/manifest.js';
import { registerOSMSources } from './sources/osm.js';
import { registerParcelSource } from './sources/parcels.js';
import { registerFemaSource } from './sources/fema.js';
import { registerZoningSource } from './sources/zoning.js';
import { registerUSGSSource } from './sources/usgs.js';
import { registerSoilsSource } from './sources/soils.js';
import { registerMichiganSources } from './sources/michigan.js';
import { registerInfrastructureSources } from './sources/infrastructure.js';
import { registerLithosphereSource } from './sources/lithosphere.js';
import { registerWebsiteAtlasSource } from './sources/website-atlas.js';
import { registerPfasSource } from './sources/pfas.js';
import { registerCataSource } from './sources/cata.js';
import { registerGateBodySource } from './sources/gates.js';
import { registerMeshEarsSource } from './sources/mesh-ears.js';
import { registerCosmosTriSource } from './sources/cosmos-tri.js';
import { registerMichiganCadSource } from './sources/michigan-cad.js';
import { registerParksSources } from './sources/parks.js';
import { registerDepthHeightSource } from './sources/depth-height.js';
import { registerWaterFlowSource } from './sources/water-flow.js';
import { registerBodyKnnSource } from './sources/body-knn.js';
import { registerAdminBoundarySources } from './sources/admin-boundaries.js';
import { registerOsintTriSources } from './sources/osint-tri.js';
import { registerAuGoldenSource } from './sources/au-golden.js';
import { registerEarthWasIsNowSource } from './sources/earth-was-is-now.js';
import { registerThreeModalitiesSource } from './sources/three-modalities.js';
import { registerHydrothermalEarthSource } from './sources/hydrothermal-earth.js';
import { registerYellowstoneTaqSource } from './sources/yellowstone-taq.js';
import { registerSolarCelestialTriadSource } from './sources/solar-celestial-triad.js';
import { registerAntarcticaSouthPoleSource } from './sources/antarctica-south-pole.js';
import { registerRealCoastsTargetsSource } from './sources/real-coasts-targets.js';
import { registerNationalParksWorldSource } from './sources/national-parks-world.js';
import { registerWikipediaNullCoreSource } from './sources/wikipedia-null-core.js';
import { registerWikipediaDeepWellSource } from './sources/wikipedia-deep-well.js';
import { registerUnescoHeritageSource } from './sources/unesco-heritage.js';
import { registerWorldCadSource } from './sources/world-cad.js';
import { registerPrivacyTriadSources } from './sources/privacy-triad.js';
import { registerLanWireRadioSource } from './sources/lan-wire-radio.js';
import { registerBrainTriadSource } from './sources/brain-triad.js';
import { registerLiveSignalTriSource } from './sources/live-signal-tri.js';
import { registerMercatorKenshiSources } from './sources/mercator-kenshi.js';
import { registerStreetGroundSource } from './sources/street-ground.js';
import { registerMeteorologySource } from './sources/meteorology.js';
import { registerLanIlluminateSource } from './sources/lan-illuminate.js';
import { registerLan1MountainsSource } from './sources/lan1-mountains.js';
import { registerLan1InnerOuterSources } from './sources/lan1-inner-outer.js';
import { registerSharedCompassSource } from './sources/shared-compass.js';
import { registerNorthPolarisSource } from './sources/north-polaris.js';
import { registerEurasiaDeeptimeSource } from './sources/eurasia-deeptime.js';
import { registerLarvaeErSources } from './sources/larvae-er.js';
import { registerGlobePlateSources } from './sources/globe-plates.js';
import { registerHydrosphereGlobeSource } from './sources/hydrosphere-globe.js';
import { registerBiomesDesertTundraSource } from './sources/biomes-desert-tundra.js';
import { registerPlanetSurfacesSource } from './sources/planet-surfaces.js';
import { registerSolarMoonsGisSource } from './sources/solar-moons-gis.js';
import { registerIntergalacticSource } from './sources/intergalactic.js';
import { registerMilkyWayStarsSource } from './sources/milky-way-stars.js';
import { registerUpperMeshWillisSource } from './sources/upper-mesh-willis.js';
import { registerYakkoNationsPoiSource } from './sources/yakko-nations-poi.js';
import { registerConstellationsMythSource } from './sources/constellations-myth.js';
import { registerZodiacFarAnchorsSource } from './sources/zodiac-far-anchors.js';
import { registerDeepTimeEarthSource } from './sources/deep-time-earth.js';
import { registerHumanAgesSource } from './sources/human-ages.js';
import { registerLiveRiversSource } from './sources/live-rivers.js';
import { registerOneWaterCycleSource } from './sources/one-water-cycle.js';
import { registerSatisfactoryCadSource } from './sources/satisfactory-cad.js';
import { registerLunaCelestialMirrorSource } from './sources/luna-celestial-mirror.js';
import { registerCelestialCalendarsSource } from './sources/celestial-calendars.js';
import { registerAkidaFootprintSource } from './sources/akida-footprint.js';
import { registerCr3bpConnectomeSource } from './sources/cr3bp-connectome.js';
import { registerKenshiPlateSource } from './sources/kenshi-plate.js';
import { registerKenshiWorldSource } from './sources/kenshi-world.js';
import { registerKenshiCelestialTriSource } from './sources/kenshi-celestial-tri.js';
import { registerSolarMoonsSource } from './sources/solar-moons.js';
import { registerJovianSystemSource } from './sources/jovian-system.js';
import { registerSolarOrrerySource } from './sources/solar-orrery.js';
import { registerSolarSystemLocalSource } from './sources/solar-system-local.js';

interface SourceRegistrarEntry {
  readonly register: () => void;
  readonly endpointKeys: readonly EndpointKey[];
  /** When true, register even with no manifest endpoints (local/vendored data). */
  readonly always?: boolean;
}

const SOURCE_REGISTRARS: readonly SourceRegistrarEntry[] = [
  { register: registerOSMSources, endpointKeys: [endpointKey('overpass')] },
  { register: registerParcelSource, endpointKeys: [endpointKey('parcels-tiles')] },
  { register: registerFemaSource, endpointKeys: [endpointKey('nfhl')] },
  { register: registerZoningSource, endpointKeys: [endpointKey('zoning')] },
  { register: registerUSGSSource, endpointKeys: [endpointKey('epqs')] },
  { register: registerSoilsSource, endpointKeys: [endpointKey('nrcs-wms')] },
  { register: registerMichiganSources, endpointKeys: [endpointKey('mi-framework')] },
  { register: registerInfrastructureSources, endpointKeys: [endpointKey('overpass')] },
  { register: registerLithosphereSource, endpointKeys: [], always: true },
  { register: registerWebsiteAtlasSource, endpointKeys: [], always: true },
  { register: registerPfasSource, endpointKeys: [], always: true },
  { register: registerCataSource, endpointKeys: [endpointKey('overpass')], always: true },
  { register: registerGateBodySource, endpointKeys: [], always: true },
  { register: registerMeshEarsSource, endpointKeys: [], always: true },
  { register: registerCosmosTriSource, endpointKeys: [], always: true },
  { register: registerMichiganCadSource, endpointKeys: [], always: true },
  { register: registerParksSources, endpointKeys: [], always: true },
  { register: registerDepthHeightSource, endpointKeys: [], always: true },
  { register: registerWaterFlowSource, endpointKeys: [], always: true },
  { register: registerBodyKnnSource, endpointKeys: [], always: true },
  { register: registerAuGoldenSource, endpointKeys: [], always: true },
  { register: registerEarthWasIsNowSource, endpointKeys: [], always: true },
  { register: registerThreeModalitiesSource, endpointKeys: [], always: true },
  { register: registerHydrothermalEarthSource, endpointKeys: [], always: true },
  { register: registerYellowstoneTaqSource, endpointKeys: [], always: true },
  { register: registerSolarCelestialTriadSource, endpointKeys: [], always: true },
  { register: registerAntarcticaSouthPoleSource, endpointKeys: [], always: true },
  { register: registerRealCoastsTargetsSource, endpointKeys: [], always: true },
  { register: registerNationalParksWorldSource, endpointKeys: [], always: true },
  { register: registerWikipediaNullCoreSource, endpointKeys: [], always: true },
  { register: registerWikipediaDeepWellSource, endpointKeys: [], always: true },
  { register: registerAdminBoundarySources, endpointKeys: [], always: true },
  { register: registerOsintTriSources, endpointKeys: [], always: true },
  { register: registerUnescoHeritageSource, endpointKeys: [], always: true },
  { register: registerWorldCadSource, endpointKeys: [], always: true },
  { register: registerPrivacyTriadSources, endpointKeys: [], always: true },
  { register: registerLanWireRadioSource, endpointKeys: [], always: true },
  { register: registerBrainTriadSource, endpointKeys: [], always: true },
  { register: registerLiveSignalTriSource, endpointKeys: [], always: true },
  { register: registerMercatorKenshiSources, endpointKeys: [], always: true },
  { register: registerStreetGroundSource, endpointKeys: [], always: true },
  { register: registerMeteorologySource, endpointKeys: [endpointKey('open-meteo')], always: true },
  { register: registerLanIlluminateSource, endpointKeys: [], always: true },
  { register: registerLan1MountainsSource, endpointKeys: [], always: true },
  { register: registerLan1InnerOuterSources, endpointKeys: [], always: true },
  { register: registerSharedCompassSource, endpointKeys: [], always: true },
  { register: registerNorthPolarisSource, endpointKeys: [], always: true },
  { register: registerEurasiaDeeptimeSource, endpointKeys: [], always: true },
  { register: registerLarvaeErSources, endpointKeys: [], always: true },
  { register: registerGlobePlateSources, endpointKeys: [], always: true },
  { register: registerHydrosphereGlobeSource, endpointKeys: [], always: true },
  { register: registerBiomesDesertTundraSource, endpointKeys: [], always: true },
  { register: registerPlanetSurfacesSource, endpointKeys: [], always: true },
  { register: registerSolarMoonsGisSource, endpointKeys: [], always: true },
  { register: registerIntergalacticSource, endpointKeys: [], always: true },
  { register: registerMilkyWayStarsSource, endpointKeys: [], always: true },
  { register: registerUpperMeshWillisSource, endpointKeys: [], always: true },
  { register: registerYakkoNationsPoiSource, endpointKeys: [], always: true },
  { register: registerConstellationsMythSource, endpointKeys: [], always: true },
  { register: registerZodiacFarAnchorsSource, endpointKeys: [], always: true },
  { register: registerDeepTimeEarthSource, endpointKeys: [], always: true },
  { register: registerHumanAgesSource, endpointKeys: [], always: true },
  { register: registerLiveRiversSource, endpointKeys: [], always: true },
  { register: registerOneWaterCycleSource, endpointKeys: [], always: true },
  { register: registerSatisfactoryCadSource, endpointKeys: [], always: true },
  { register: registerLunaCelestialMirrorSource, endpointKeys: [], always: true },
  { register: registerCelestialCalendarsSource, endpointKeys: [], always: true },
  { register: registerAkidaFootprintSource, endpointKeys: [], always: true },
  { register: registerCr3bpConnectomeSource, endpointKeys: [], always: true },
  // Jupiter REAL-TIME orrery · Kenshi = Ganymede RING III (team Sol extend)
  { register: registerKenshiPlateSource, endpointKeys: [], always: true },
  { register: registerKenshiWorldSource, endpointKeys: [], always: true },
  { register: registerKenshiCelestialTriSource, endpointKeys: [], always: true },
  { register: registerSolarMoonsSource, endpointKeys: [], always: true },
  { register: registerJovianSystemSource, endpointKeys: [], always: true },
  { register: registerSolarOrrerySource, endpointKeys: [], always: true },
  { register: registerSolarSystemLocalSource, endpointKeys: [], always: true },
];
function endpointsAvailable(keys: readonly EndpointKey[]): boolean {
  if (keys.length === 0) return true;
  return keys.every((key) => tryGetEndpoint(key) !== undefined);
}

/** Register all data sources whose manifest endpoints are satisfied. */
export function registerAllSources(): void {
  for (const entry of SOURCE_REGISTRARS) {
    if (entry.always || endpointsAvailable(entry.endpointKeys)) {
      entry.register();
    }
  }
}

/** @alias registerAllSources */
export const registerSourcesFromManifest = registerAllSources;

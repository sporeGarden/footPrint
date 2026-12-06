// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  clearManifestRegistry,
  endpointKey,
  registerEndpoint,
  setManifestDefaultsInitializer,
} from '../core/manifest.js';
import { registerDefaultManifests } from '../core/manifest-defaults.js';

vi.mock('./sources/osm.js', () => ({ registerOSMSources: vi.fn() }));
vi.mock('./sources/parcels.js', () => ({ registerParcelSource: vi.fn() }));
vi.mock('./sources/fema.js', () => ({ registerFemaSource: vi.fn() }));
vi.mock('./sources/zoning.js', () => ({ registerZoningSource: vi.fn() }));
vi.mock('./sources/usgs.js', () => ({ registerUSGSSource: vi.fn() }));
vi.mock('./sources/soils.js', () => ({ registerSoilsSource: vi.fn() }));
vi.mock('./sources/michigan.js', () => ({ registerMichiganSources: vi.fn() }));
vi.mock('./sources/infrastructure.js', () => ({ registerInfrastructureSources: vi.fn() }));
vi.mock('./sources/lithosphere.js', () => ({ registerLithosphereSource: vi.fn() }));
vi.mock('./sources/website-atlas.js', () => ({ registerWebsiteAtlasSource: vi.fn() }));
vi.mock('./sources/pfas.js', () => ({ registerPfasSource: vi.fn() }));
vi.mock('./sources/cata.js', () => ({ registerCataSource: vi.fn() }));
vi.mock('./sources/gates.js', () => ({ registerGateBodySource: vi.fn() }));
vi.mock('./sources/mesh-ears.js', () => ({ registerMeshEarsSource: vi.fn() }));
vi.mock('./sources/cosmos-tri.js', () => ({ registerCosmosTriSource: vi.fn() }));
vi.mock('./sources/michigan-cad.js', () => ({ registerMichiganCadSource: vi.fn() }));
vi.mock('./sources/parks.js', () => ({ registerParksSources: vi.fn() }));
vi.mock('./sources/depth-height.js', () => ({ registerDepthHeightSource: vi.fn() }));
vi.mock('./sources/water-flow.js', () => ({ registerWaterFlowSource: vi.fn() }));
vi.mock('./sources/body-knn.js', () => ({ registerBodyKnnSource: vi.fn() }));
vi.mock('./sources/au-golden.js', () => ({ registerAuGoldenSource: vi.fn() }));
vi.mock('./sources/earth-was-is-now.js', () => ({ registerEarthWasIsNowSource: vi.fn() }));
vi.mock('./sources/hydrothermal-earth.js', () => ({ registerHydrothermalEarthSource: vi.fn() }));
vi.mock('./sources/yellowstone-taq.js', () => ({
  registerYellowstoneTaqSource: vi.fn(),
  bindYellowstoneTaqZoom: vi.fn(),
  diveYellowstoneTaq: vi.fn(),
}));
vi.mock('./sources/solar-celestial-triad.js', () => ({ registerSolarCelestialTriadSource: vi.fn() }));
vi.mock('./sources/antarctica-south-pole.js', () => ({ registerAntarcticaSouthPoleSource: vi.fn() }));
vi.mock('./sources/real-coasts-targets.js', () => ({ registerRealCoastsTargetsSource: vi.fn() }));
vi.mock('./sources/national-parks-world.js', () => ({ registerNationalParksWorldSource: vi.fn() }));
vi.mock('./sources/wikipedia-null-core.js', () => ({ registerWikipediaNullCoreSource: vi.fn() }));
vi.mock('./sources/wikipedia-deep-well.js', () => ({ registerWikipediaDeepWellSource: vi.fn() }));
vi.mock('./sources/admin-boundaries.js', () => ({ registerAdminBoundarySources: vi.fn() }));
vi.mock('./sources/osint-tri.js', () => ({ registerOsintTriSources: vi.fn() }));
vi.mock('./sources/unesco-heritage.js', () => ({ registerUnescoHeritageSource: vi.fn() }));
vi.mock('./sources/world-cad.js', () => ({ registerWorldCadSource: vi.fn() }));
vi.mock('./sources/privacy-triad.js', () => ({ registerPrivacyTriadSources: vi.fn() }));
vi.mock('./sources/lan-wire-radio.js', () => ({ registerLanWireRadioSource: vi.fn() }));
vi.mock('./sources/brain-triad.js', () => ({ registerBrainTriadSource: vi.fn() }));
vi.mock('./sources/live-signal-tri.js', () => ({ registerLiveSignalTriSource: vi.fn() }));
vi.mock('./sources/mercator-kenshi.js', () => ({ registerMercatorKenshiSources: vi.fn() }));
vi.mock('./sources/street-ground.js', () => ({ registerStreetGroundSource: vi.fn() }));
vi.mock('./sources/meteorology.js', () => ({ registerMeteorologySource: vi.fn() }));
vi.mock('./sources/lan-illuminate.js', () => ({ registerLanIlluminateSource: vi.fn() }));
vi.mock('./sources/lan1-mountains.js', () => ({ registerLan1MountainsSource: vi.fn() }));
vi.mock('./sources/lan1-inner-outer.js', () => ({ registerLan1InnerOuterSources: vi.fn() }));
vi.mock('./sources/shared-compass.js', () => ({ registerSharedCompassSource: vi.fn() }));
vi.mock('./sources/north-polaris.js', () => ({ registerNorthPolarisSource: vi.fn() }));
vi.mock('./sources/eurasia-deeptime.js', () => ({ registerEurasiaDeeptimeSource: vi.fn() }));
vi.mock('./sources/larvae-er.js', () => ({ registerLarvaeErSources: vi.fn() }));
vi.mock('./sources/globe-plates.js', () => ({ registerGlobePlateSources: vi.fn() }));
vi.mock('./sources/hydrosphere-globe.js', () => ({ registerHydrosphereGlobeSource: vi.fn() }));
vi.mock('./sources/biomes-desert-tundra.js', () => ({ registerBiomesDesertTundraSource: vi.fn() }));
vi.mock('./sources/planet-surfaces.js', () => ({
  registerPlanetSurfacesSource: vi.fn(),
  hookPlanetSurfaceMap: vi.fn(),
  divePlanetSurface: vi.fn(),
  diveSkelligSunDancer: vi.fn(),
}));
vi.mock('./sources/solar-moons-gis.js', () => ({
  registerSolarMoonsGisSource: vi.fn(),
  hookSolarMoonsMap: vi.fn(),
  diveMoon: vi.fn(),
  diveGanymedeKenshi: vi.fn(),
}));
vi.mock('./sources/intergalactic.js', () => ({ registerIntergalacticSource: vi.fn() }));
vi.mock('./sources/milky-way-stars.js', () => ({ registerMilkyWayStarsSource: vi.fn() }));
vi.mock('./sources/upper-mesh-willis.js', () => ({ registerUpperMeshWillisSource: vi.fn() }));
vi.mock('./sources/yakko-nations-poi.js', () => ({ registerYakkoNationsPoiSource: vi.fn() }));
vi.mock('./sources/constellations-myth.js', () => ({ registerConstellationsMythSource: vi.fn() }));
vi.mock('./sources/zodiac-far-anchors.js', () => ({ registerZodiacFarAnchorsSource: vi.fn() }));
vi.mock('./sources/deep-time-earth.js', () => ({ registerDeepTimeEarthSource: vi.fn() }));
vi.mock('./sources/human-ages.js', () => ({ registerHumanAgesSource: vi.fn() }));
vi.mock('./sources/live-rivers.js', () => ({ registerLiveRiversSource: vi.fn() }));
vi.mock('./sources/one-water-cycle.js', () => ({ registerOneWaterCycleSource: vi.fn() }));
vi.mock('./sources/satisfactory-cad.js', () => ({ registerSatisfactoryCadSource: vi.fn() }));
vi.mock('./sources/luna-celestial-mirror.js', () => ({ registerLunaCelestialMirrorSource: vi.fn() }));
vi.mock('./sources/celestial-calendars.js', () => ({ registerCelestialCalendarsSource: vi.fn() }));

import { registerOSMSources } from './sources/osm.js';
import { registerParcelSource } from './sources/parcels.js';
import { registerZoningSource } from './sources/zoning.js';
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
import { registerAuGoldenSource } from './sources/au-golden.js';
import { registerEarthWasIsNowSource } from './sources/earth-was-is-now.js';
import { registerHydrothermalEarthSource } from './sources/hydrothermal-earth.js';
import { registerYellowstoneTaqSource } from './sources/yellowstone-taq.js';
import { registerSolarCelestialTriadSource } from './sources/solar-celestial-triad.js';
import { registerAntarcticaSouthPoleSource } from './sources/antarctica-south-pole.js';
import { registerRealCoastsTargetsSource } from './sources/real-coasts-targets.js';
import { registerNationalParksWorldSource } from './sources/national-parks-world.js';
import { registerWikipediaNullCoreSource } from './sources/wikipedia-null-core.js';
import { registerWikipediaDeepWellSource } from './sources/wikipedia-deep-well.js';
import { registerAdminBoundarySources } from './sources/admin-boundaries.js';
import { registerOsintTriSources } from './sources/osint-tri.js';
import { registerUnescoHeritageSource } from './sources/unesco-heritage.js';
import { registerWorldCadSource } from './sources/world-cad.js';
import { registerPrivacyTriadSources } from './sources/privacy-triad.js';
import { registerLanWireRadioSource } from './sources/lan-wire-radio.js';
import { registerMercatorKenshiSources } from './sources/mercator-kenshi.js';
import { registerStreetGroundSource } from './sources/street-ground.js';
import { registerMeteorologySource } from './sources/meteorology.js';
import { registerLanIlluminateSource } from './sources/lan-illuminate.js';
import { registerLan1MountainsSource } from './sources/lan1-mountains.js';
import { registerLan1InnerOuterSources } from './sources/lan1-inner-outer.js';
import { registerSharedCompassSource } from './sources/shared-compass.js';
import { registerNorthPolarisSource } from './sources/north-polaris.js';
import { registerEurasiaDeeptimeSource } from './sources/eurasia-deeptime.js';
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
import { registerAllSources } from './source-registry.js';

beforeEach(() => {
  clearManifestRegistry();
  setManifestDefaultsInitializer(registerDefaultManifests);
  vi.mocked(registerOSMSources).mockClear();
  vi.mocked(registerParcelSource).mockClear();
  vi.mocked(registerZoningSource).mockClear();
  vi.mocked(registerLithosphereSource).mockClear();
  vi.mocked(registerWebsiteAtlasSource).mockClear();
  vi.mocked(registerPfasSource).mockClear();
  vi.mocked(registerCataSource).mockClear();
  vi.mocked(registerGateBodySource).mockClear();
  vi.mocked(registerMeshEarsSource).mockClear();
  vi.mocked(registerCosmosTriSource).mockClear();
  vi.mocked(registerMichiganCadSource).mockClear();
  vi.mocked(registerParksSources).mockClear();
  vi.mocked(registerDepthHeightSource).mockClear();
  vi.mocked(registerWaterFlowSource).mockClear();
  vi.mocked(registerBodyKnnSource).mockClear();
  vi.mocked(registerAuGoldenSource).mockClear();
  vi.mocked(registerEarthWasIsNowSource).mockClear();
  vi.mocked(registerHydrothermalEarthSource).mockClear();
  vi.mocked(registerYellowstoneTaqSource).mockClear();
  vi.mocked(registerSolarCelestialTriadSource).mockClear();
  vi.mocked(registerAntarcticaSouthPoleSource).mockClear();
  vi.mocked(registerRealCoastsTargetsSource).mockClear();
  vi.mocked(registerNationalParksWorldSource).mockClear();
  vi.mocked(registerWikipediaNullCoreSource).mockClear();
  vi.mocked(registerWikipediaDeepWellSource).mockClear();
  vi.mocked(registerAdminBoundarySources).mockClear();
  vi.mocked(registerOsintTriSources).mockClear();
  vi.mocked(registerUnescoHeritageSource).mockClear();
  vi.mocked(registerWorldCadSource).mockClear();
  vi.mocked(registerPrivacyTriadSources).mockClear();
  vi.mocked(registerLanWireRadioSource).mockClear();
  vi.mocked(registerMercatorKenshiSources).mockClear();
  vi.mocked(registerStreetGroundSource).mockClear();
  vi.mocked(registerMeteorologySource).mockClear();
  vi.mocked(registerLanIlluminateSource).mockClear();
  vi.mocked(registerLan1MountainsSource).mockClear();
  vi.mocked(registerLan1InnerOuterSources).mockClear();
  vi.mocked(registerSharedCompassSource).mockClear();
  vi.mocked(registerNorthPolarisSource).mockClear();
  vi.mocked(registerEurasiaDeeptimeSource).mockClear();
  vi.mocked(registerGlobePlateSources).mockClear();
  vi.mocked(registerHydrosphereGlobeSource).mockClear();
  vi.mocked(registerBiomesDesertTundraSource).mockClear();
  vi.mocked(registerPlanetSurfacesSource).mockClear();
  vi.mocked(registerSolarMoonsGisSource).mockClear();
  vi.mocked(registerIntergalacticSource).mockClear();
  vi.mocked(registerMilkyWayStarsSource).mockClear();
  vi.mocked(registerUpperMeshWillisSource).mockClear();
  vi.mocked(registerYakkoNationsPoiSource).mockClear();
  vi.mocked(registerConstellationsMythSource).mockClear();
  vi.mocked(registerZodiacFarAnchorsSource).mockClear();
  vi.mocked(registerDeepTimeEarthSource).mockClear();
  vi.mocked(registerHumanAgesSource).mockClear();
  vi.mocked(registerLiveRiversSource).mockClear();
  vi.mocked(registerOneWaterCycleSource).mockClear();
  vi.mocked(registerSatisfactoryCadSource).mockClear();
  vi.mocked(registerLunaCelestialMirrorSource).mockClear();
  vi.mocked(registerCelestialCalendarsSource).mockClear();
});

describe('registerAllSources', () => {
  it('registers all source bundles when default Michigan endpoints are available', () => {
    registerAllSources();

    expect(registerOSMSources).toHaveBeenCalledTimes(1);
    expect(registerParcelSource).toHaveBeenCalledTimes(1);
    expect(registerZoningSource).toHaveBeenCalledTimes(1);
    expect(registerLithosphereSource).toHaveBeenCalledTimes(1);
    expect(registerWebsiteAtlasSource).toHaveBeenCalledTimes(1);
    expect(registerPfasSource).toHaveBeenCalledTimes(1);
    expect(registerCataSource).toHaveBeenCalledTimes(1);
    expect(registerGateBodySource).toHaveBeenCalledTimes(1);
    expect(registerMeshEarsSource).toHaveBeenCalledTimes(1);
    expect(registerCosmosTriSource).toHaveBeenCalledTimes(1);
    expect(registerMichiganCadSource).toHaveBeenCalledTimes(1);
    expect(registerParksSources).toHaveBeenCalledTimes(1);
    expect(registerDepthHeightSource).toHaveBeenCalledTimes(1);
    expect(registerWaterFlowSource).toHaveBeenCalledTimes(1);
    expect(registerBodyKnnSource).toHaveBeenCalledTimes(1);
    expect(registerAuGoldenSource).toHaveBeenCalledTimes(1);
    expect(registerEarthWasIsNowSource).toHaveBeenCalledTimes(1);
    expect(registerHydrothermalEarthSource).toHaveBeenCalledTimes(1);
    expect(registerYellowstoneTaqSource).toHaveBeenCalledTimes(1);
    expect(registerSolarCelestialTriadSource).toHaveBeenCalledTimes(1);
    expect(registerAntarcticaSouthPoleSource).toHaveBeenCalledTimes(1);
    expect(registerRealCoastsTargetsSource).toHaveBeenCalledTimes(1);
    expect(registerNationalParksWorldSource).toHaveBeenCalledTimes(1);
    expect(registerWikipediaNullCoreSource).toHaveBeenCalledTimes(1);
    expect(registerWikipediaDeepWellSource).toHaveBeenCalledTimes(1);
    expect(registerAdminBoundarySources).toHaveBeenCalledTimes(1);
    expect(registerOsintTriSources).toHaveBeenCalledTimes(1);
    expect(registerUnescoHeritageSource).toHaveBeenCalledTimes(1);
    expect(registerWorldCadSource).toHaveBeenCalledTimes(1);
    expect(registerPrivacyTriadSources).toHaveBeenCalledTimes(1);
    expect(registerLanWireRadioSource).toHaveBeenCalledTimes(1);
    expect(registerMercatorKenshiSources).toHaveBeenCalledTimes(1);
    expect(registerStreetGroundSource).toHaveBeenCalledTimes(1);
    expect(registerMeteorologySource).toHaveBeenCalledTimes(1);
    expect(registerLanIlluminateSource).toHaveBeenCalledTimes(1);
    expect(registerLan1MountainsSource).toHaveBeenCalledTimes(1);
    expect(registerLan1InnerOuterSources).toHaveBeenCalledTimes(1);
    expect(registerSharedCompassSource).toHaveBeenCalledTimes(1);
    expect(registerNorthPolarisSource).toHaveBeenCalledTimes(1);
    expect(registerEurasiaDeeptimeSource).toHaveBeenCalledTimes(1);
    expect(registerGlobePlateSources).toHaveBeenCalledTimes(1);
    expect(registerHydrosphereGlobeSource).toHaveBeenCalledTimes(1);
    expect(registerBiomesDesertTundraSource).toHaveBeenCalledTimes(1);
    expect(registerPlanetSurfacesSource).toHaveBeenCalledTimes(1);
    expect(registerSolarMoonsGisSource).toHaveBeenCalledTimes(1);
    expect(registerIntergalacticSource).toHaveBeenCalledTimes(1);
    expect(registerMilkyWayStarsSource).toHaveBeenCalledTimes(1);
    expect(registerUpperMeshWillisSource).toHaveBeenCalledTimes(1);
    expect(registerYakkoNationsPoiSource).toHaveBeenCalledTimes(1);
    expect(registerConstellationsMythSource).toHaveBeenCalledTimes(1);
    expect(registerZodiacFarAnchorsSource).toHaveBeenCalledTimes(1);
    expect(registerDeepTimeEarthSource).toHaveBeenCalledTimes(1);
    expect(registerHumanAgesSource).toHaveBeenCalledTimes(1);
    expect(registerLiveRiversSource).toHaveBeenCalledTimes(1);
    expect(registerOneWaterCycleSource).toHaveBeenCalledTimes(1);
    expect(registerSatisfactoryCadSource).toHaveBeenCalledTimes(1);
    expect(registerLunaCelestialMirrorSource).toHaveBeenCalledTimes(1);
    expect(registerCelestialCalendarsSource).toHaveBeenCalledTimes(1);
  });

  it('skips registrars whose endpoints are missing', () => {
    clearManifestRegistry();
    setManifestDefaultsInitializer(() => {
      registerEndpoint(endpointKey('overpass'), 'https://example.com/overpass');
    });

    registerAllSources();

    expect(registerOSMSources).toHaveBeenCalledTimes(1);
    expect(registerZoningSource).not.toHaveBeenCalled();
    expect(registerParcelSource).not.toHaveBeenCalled();
  });
});

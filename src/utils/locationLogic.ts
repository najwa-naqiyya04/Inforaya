import {
  CommunityReport,
  Demonstration,
  DiscoverableLocation,
  LatLng,
  PublicFacility,
  SelectedLocationState,
} from '../types';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in kilometers using the Haversine formula,
 * rounded to one decimal place.
 */
export function calculateDistanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function formatDistanceKm(km: number): string {
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/**
 * Simulated client-side reverse geocoder: maps browser GPS coordinates to the
 * nearest recognizable general area in the catalog so exact coordinates are
 * never displayed or published.
 */
export function resolveNearestMockArea(
  coords: LatLng,
  catalog: DiscoverableLocation[]
): DiscoverableLocation {
  if (catalog.length === 0) {
    throw new Error('Location catalog cannot be empty');
  }
  let best = catalog[0];
  let bestDist = calculateDistanceKm(coords, best.coordinates);

  for (let i = 1; i < catalog.length; i += 1) {
    const dist = calculateDistanceKm(coords, catalog[i].coordinates);
    if (dist < bestDist) {
      best = catalog[i];
      bestDist = dist;
    }
  }
  return best;
}

export function searchLocations(
  catalog: DiscoverableLocation[],
  query: string
): DiscoverableLocation[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog;
  return catalog.filter((item) => {
    const haystack = [
      item.label,
      item.city,
      item.district,
      item.areaTag ?? '',
      ...item.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export interface FacilityWithDistance {
  facility: PublicFacility;
  distanceKm: number | null;
}

export interface AreaSummaryResult {
  demonstrations: Demonstration[];
  reports: CommunityReport[];
  facilities: FacilityWithDistance[];
  hasVerifiedInfo: boolean;
  isFilteredByLocation: boolean;
}

const NEARBY_EVENT_RADIUS_KM = 3.2;

/**
 * Filters and ranks demonstrations, community reports, and public facilities
 * relative to the user's chosen location.
 *
 * When a specific area is chosen and no verified/active events match nearby,
 * `hasVerifiedInfo` is false so the UI can show an honest, neutral empty state
 * instead of inventing data or claiming the area is guaranteed clear.
 */
export function getAreaSummary(
  selected: SelectedLocationState,
  demonstrations: Demonstration[],
  reports: CommunityReport[],
  facilities: PublicFacility[]
): AreaSummaryResult {
  const isFiltered =
    (selected.mode === 'manual' || selected.mode === 'geolocation') &&
    Boolean(selected.areaLabel);

  const origin = isFiltered ? selected.approxCoordinates : null;

  const facilitiesWithDistance: FacilityWithDistance[] = facilities
    .map((facility) => ({
      facility,
      distanceKm: origin ? calculateDistanceKm(origin, facility.coordinates) : null,
    }))
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return a.facility.name.localeCompare(b.facility.name);
    });

  if (!isFiltered) {
    return {
      demonstrations,
      reports,
      facilities: facilitiesWithDistance,
      hasVerifiedInfo:
        demonstrations.some((d) => d.verificationStatus === 'verified') ||
        reports.some((r) => r.verificationStatus === 'verified'),
      isFilteredByLocation: false,
    };
  }

  const areaTagLower = selected.areaTag?.toLowerCase() ?? '';
  const areaLabelLower = selected.areaLabel?.toLowerCase() ?? '';

  const matchingDemos = demonstrations.filter((demo) => {
    const dist = origin ? calculateDistanceKm(origin, demo.coordinates) : Infinity;
    const textMatch =
      (areaTagLower &&
        (demo.locationName.toLowerCase().includes(areaTagLower.split('&')[0].trim()) ||
          demo.title.toLowerCase().includes(areaTagLower.split('&')[0].trim()))) ||
      (areaLabelLower && demo.locationName.toLowerCase().includes(areaLabelLower));
    return dist <= NEARBY_EVENT_RADIUS_KM || Boolean(textMatch);
  });

  const matchingReports = reports.filter((report) => {
    if (selected.areaTag && report.areaTag === selected.areaTag) return true;
    const dist = origin ? calculateDistanceKm(origin, report.coordinates) : Infinity;
    return dist <= NEARBY_EVENT_RADIUS_KM;
  });

  const hasVerifiedInfo =
    matchingDemos.some((d) => d.verificationStatus === 'verified') ||
    matchingReports.some((r) => r.verificationStatus === 'verified');

  return {
    demonstrations: matchingDemos,
    reports: matchingReports,
    facilities: facilitiesWithDistance,
    hasVerifiedInfo,
    isFilteredByLocation: true,
  };
}

export interface AreaImpactSnapshot {
  affectedRoads: string[];
  transitImpacts: { title: string; detail: string; verified: boolean }[];
  affectedFacilities: FacilityWithDistance[];
  hasAnyReportedImpact: boolean;
}

const FACILITY_IMPACT_RADIUS_KM = 4.5;

/**
 * Synthesizes reported road conditions, public transportation disruptions,
 * and public facilities with limited/diverted access for the current area summary.
 * Never fabricates impacts or claims roads/services are guaranteed normal when empty.
 */
export function buildAreaImpactSnapshot(
  summary: AreaSummaryResult
): AreaImpactSnapshot {
  const activeDemos = summary.demonstrations.filter(
    (d) => d.verificationStatus !== 'rejected' && d.verificationStatus !== 'expired'
  );
  const activeReports = summary.reports.filter(
    (r) => r.verificationStatus !== 'rejected' && r.verificationStatus !== 'expired'
  );

  const roadSet = new Set<string>();
  activeDemos.forEach((demo) => {
    demo.affectedRoads.forEach((road) => roadSet.add(road));
  });
  activeReports
    .filter((r) => r.category === 'road_closure' || r.category === 'traffic_congestion')
    .forEach((rep) => roadSet.add(rep.locationName));

  const transitImpacts: { title: string; detail: string; verified: boolean }[] = [];
  activeDemos.forEach((demo) => {
    if (demo.transitImpact) {
      transitImpacts.push({
        title: demo.locationName,
        detail: demo.transitImpact,
        verified: demo.verificationStatus === 'verified',
      });
    }
  });
  activeReports
    .filter((r) => r.category === 'transportation_interruption')
    .forEach((rep) => {
      transitImpacts.push({
        title: rep.locationName,
        detail: rep.content,
        verified: rep.verificationStatus === 'verified',
      });
    });

  const affectedFacilities = summary.facilities.filter(({ facility, distanceKm }) => {
    if (facility.accessStatus === 'normal') return false;
    if (summary.isFilteredByLocation && distanceKm !== null) {
      return distanceKm <= FACILITY_IMPACT_RADIUS_KM;
    }
    return true;
  });

  const affectedRoads = Array.from(roadSet);
  return {
    affectedRoads,
    transitImpacts,
    affectedFacilities,
    hasAnyReportedImpact:
      affectedRoads.length > 0 ||
      transitImpacts.length > 0 ||
      affectedFacilities.length > 0,
  };
}

/**
 * Returns community reports geographically or contextually linked to a demonstration.
 */
export function getRelatedReportsForDemo(
  demo: Demonstration,
  reports: CommunityReport[]
): CommunityReport[] {
  return reports.filter((rep) => {
    if (rep.verificationStatus === 'rejected') return false;
    const dist = calculateDistanceKm(demo.coordinates, rep.coordinates);
    if (dist <= 2.4) return true;
    const demoKey = demo.locationName.toLowerCase();
    const areaLead = rep.areaTag.split('&')[0].trim().toLowerCase();
    return Boolean(areaLead && demoKey.includes(areaLead));
  });
}

/**
 * Returns public facilities sorted by proximity to a demonstration.
 */
export function getNearbyFacilitiesForDemo(
  demo: Demonstration,
  facilities: PublicFacility[],
  limit = 6
): FacilityWithDistance[] {
  return facilities
    .map((facility) => ({
      facility,
      distanceKm: calculateDistanceKm(demo.coordinates, facility.coordinates),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
    .slice(0, limit);
}

/**
 * Finds the nearest active reported situation within 3.0 km of a public facility
 * so users can understand why access may be limited or diverted.
 */
export function findNearbyDemoForFacility(
  facility: PublicFacility,
  demonstrations: Demonstration[]
): { demonstration: Demonstration; distanceKm: number } | null {
  let closest: { demonstration: Demonstration; distanceKm: number } | null = null;
  for (const demo of demonstrations) {
    if (demo.verificationStatus === 'rejected' || demo.verificationStatus === 'expired') {
      continue;
    }
    const dist = calculateDistanceKm(facility.coordinates, demo.coordinates);
    if (dist <= 3.0 && (!closest || dist < closest.distanceKm)) {
      closest = { demonstration: demo, distanceKm: dist };
    }
  }
  return closest;
}

export const ROUTE_LOCATION_COORDS: Record<string, LatLng> = {
  'Blok M (Jakarta Selatan)': { lat: -6.2441, lng: 106.8007 },
  'Kota Tua / Harmoni (Jakarta Barat)': { lat: -6.1665, lng: 106.8204 },
  'Kuningan / Rasuna Said (Jakarta Selatan)': { lat: -6.2185, lng: 106.8327 },
  'Slipi / Palmerah (Jakarta Barat)': { lat: -6.1995, lng: 106.7982 },
  'Stasiun Gambir / Tugu Tani (Jakarta Pusat)': { lat: -6.1774, lng: 106.8306 },
  'Tanah Abang (Jakarta Pusat)': { lat: -6.1865, lng: 106.8142 },
  'Bundaran HI / Sudirman (Jakarta Pusat)': { lat: -6.1948, lng: 106.823 },
};

export interface NearestRouteOriginResult {
  location: string;
  distanceKm: number;
  formattedCoords: string;
  isWithinJakartaCorridor: boolean;
}

/**
 * Formats real GPS coordinates honestly and identifies the closest Jakarta
 * route corridor from the available route origin catalog without fabricating
 * user coordinates.
 */
export function findNearestRouteOrigin(
  coords: LatLng,
  routeLocations: readonly string[]
): NearestRouteOriginResult {
  if (routeLocations.length === 0) {
    throw new Error('Route locations cannot be empty');
  }

  let bestLoc = routeLocations[0];
  let bestDist = Infinity;

  for (const loc of routeLocations) {
    const locCoords = ROUTE_LOCATION_COORDS[loc];
    if (!locCoords) continue;
    const dist = calculateDistanceKm(coords, locCoords);
    if (dist < bestDist) {
      bestDist = dist;
      bestLoc = loc;
    }
  }

  const finalDist = Number.isFinite(bestDist) ? bestDist : 0;
  return {
    location: bestLoc,
    distanceKm: finalDist,
    formattedCoords: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
    isWithinJakartaCorridor: finalDist <= 25,
  };
}


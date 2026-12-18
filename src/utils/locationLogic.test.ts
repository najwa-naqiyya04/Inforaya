import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISCOVERABLE_LOCATIONS,
  INITIAL_DEMONSTRATIONS,
  INITIAL_FACILITIES,
  INITIAL_REPORTS,
} from '../data/mockData';
import { SelectedLocationState } from '../types';
import {
  buildAreaImpactSnapshot,
  calculateDistanceKm,
  findNearbyDemoForFacility,
  formatDistanceKm,
  getAreaSummary,
  getNearbyFacilitiesForDemo,
  getRelatedReportsForDemo,
  resolveNearestMockArea,
  searchLocations,
} from './locationLogic';

test('calculateDistanceKm computes accurate Haversine distance between Jakarta landmarks', () => {
  const monas = { lat: -6.1754, lng: 106.8272 };
  const bundaranHi = { lat: -6.1948, lng: 106.823 };
  const dist = calculateDistanceKm(monas, bundaranHi);
  assert.ok(dist >= 2.0 && dist <= 2.4, `Expected ~2.2 km, got ${dist}`);
  assert.equal(calculateDistanceKm(monas, monas), 0);
});

test('formatDistanceKm formats sub-kilometer distances in meters and >=1km in Indonesian comma decimal', () => {
  assert.equal(formatDistanceKm(0.64), '650 m');
  assert.equal(formatDistanceKm(2.3), '2,3 km');
});

test('resolveNearestMockArea maps GPS coordinates to nearest recognizable general area', () => {
  const nearSenayan = resolveNearestMockArea(
    { lat: -6.2102, lng: 106.801 },
    DISCOVERABLE_LOCATIONS
  );
  assert.equal(nearSenayan.areaTag, 'Senayan & Gedung DPR/MPR');
});

test('searchLocations matches city, district, label, and keywords', () => {
  const depokMatches = searchLocations(DISCOVERABLE_LOCATIONS, 'margonda');
  assert.equal(depokMatches.length, 1);
  assert.equal(depokMatches[0].city, 'Depok');

  const dprMatches = searchLocations(DISCOVERABLE_LOCATIONS, 'dpr');
  assert.ok(dprMatches.some((l) => l.areaTag === 'Senayan & Gedung DPR/MPR'));
});

test('getAreaSummary returns verified info and distance-sorted facilities for active area', () => {
  const senayanLoc: SelectedLocationState = {
    mode: 'manual',
    areaLabel: 'Senayan & Gedung DPR/MPR',
    city: 'Jakarta Pusat / Selatan',
    areaTag: 'Senayan & Gedung DPR/MPR',
    approxCoordinates: { lat: -6.2096, lng: 106.7999 },
    permissionDenied: false,
    updatedAt: '2026-12-08T11:00:00+07:00',
  };

  const summary = getAreaSummary(
    senayanLoc,
    INITIAL_DEMONSTRATIONS,
    INITIAL_REPORTS,
    INITIAL_FACILITIES
  );

  assert.equal(summary.isFilteredByLocation, true);
  assert.equal(summary.hasVerifiedInfo, true);
  assert.ok(summary.demonstrations.length >= 1);
  assert.ok(summary.facilities.length === INITIAL_FACILITIES.length);
  assert.ok(summary.facilities[0].distanceKm !== null);
  assert.ok(
    (summary.facilities[0].distanceKm ?? 999) <= (summary.facilities[1].distanceKm ?? 999)
  );
});

test('getAreaSummary reports hasVerifiedInfo=false honestly for quiet areas without verified reports', () => {
  const depokLoc: SelectedLocationState = {
    mode: 'manual',
    areaLabel: 'Depok — Margonda',
    city: 'Depok',
    areaTag: null,
    approxCoordinates: { lat: -6.3728, lng: 106.8326 },
    permissionDenied: false,
    updatedAt: '2026-12-08T11:00:00+07:00',
  };

  const summary = getAreaSummary(
    depokLoc,
    INITIAL_DEMONSTRATIONS,
    INITIAL_REPORTS,
    INITIAL_FACILITIES
  );

  assert.equal(summary.isFilteredByLocation, true);
  assert.equal(summary.hasVerifiedInfo, false);
  assert.equal(summary.demonstrations.length, 0);
  assert.equal(summary.reports.length, 0);

  const impact = buildAreaImpactSnapshot(summary);
  assert.equal(impact.hasAnyReportedImpact, false);
  assert.equal(impact.affectedRoads.length, 0);
  assert.equal(impact.affectedFacilities.length, 0);
});

test('getAreaSummary omits distanceKm when exploring without location', () => {
  const skippedLoc: SelectedLocationState = {
    mode: 'skipped',
    areaLabel: null,
    city: null,
    areaTag: null,
    approxCoordinates: null,
    permissionDenied: false,
    updatedAt: '2026-12-08T11:00:00+07:00',
  };

  const summary = getAreaSummary(
    skippedLoc,
    INITIAL_DEMONSTRATIONS,
    INITIAL_REPORTS,
    INITIAL_FACILITIES
  );

  assert.equal(summary.isFilteredByLocation, false);
  assert.equal(summary.facilities[0].distanceKm, null);
});

test('buildAreaImpactSnapshot aggregates roads, transit impacts, and affected facilities for an active area', () => {
  const patungKudaLoc: SelectedLocationState = {
    mode: 'manual',
    areaLabel: 'Medan Merdeka & Patung Kuda',
    city: 'Jakarta Pusat',
    areaTag: 'Medan Merdeka & Patung Kuda',
    approxCoordinates: { lat: -6.1805, lng: 106.8228 },
    permissionDenied: false,
    updatedAt: '2026-12-08T11:00:00+07:00',
  };

  const summary = getAreaSummary(
    patungKudaLoc,
    INITIAL_DEMONSTRATIONS,
    INITIAL_REPORTS,
    INITIAL_FACILITIES
  );
  const impact = buildAreaImpactSnapshot(summary);

  assert.equal(impact.hasAnyReportedImpact, true);
  assert.ok(impact.affectedRoads.includes('Jl. Medan Merdeka Barat'));
  assert.ok(impact.transitImpacts.length >= 1);
  assert.ok(impact.affectedFacilities.some((f) => f.facility.id === 'fac-tj-harmoni'));
});

test('getRelatedReportsForDemo, getNearbyFacilitiesForDemo, and findNearbyDemoForFacility cross-link accurately', () => {
  const patungKuda = INITIAL_DEMONSTRATIONS[0];
  const related = getRelatedReportsForDemo(patungKuda, INITIAL_REPORTS);
  assert.ok(related.some((r) => r.id === 'rep-001'));

  const nearbyFacs = getNearbyFacilitiesForDemo(patungKuda, INITIAL_FACILITIES, 4);
  assert.equal(nearbyFacs.length, 4);
  assert.ok((nearbyFacs[0].distanceKm ?? 999) <= (nearbyFacs[1].distanceKm ?? 999));

  const rsPelni = INITIAL_FACILITIES.find((f) => f.id === 'fac-rs-pelni')!;
  const nearDemo = findNearbyDemoForFacility(rsPelni, INITIAL_DEMONSTRATIONS);
  assert.ok(nearDemo);
  assert.equal(nearDemo?.demonstration.id, 'demo-dpr-senayan');
});

test('findNearestRouteOrigin maps real GPS coordinates honestly to closest Jakarta corridor', async () => {
  const { ROUTE_LOCATIONS } = await import('../data/mockData');
  const { findNearestRouteOrigin } = await import('./locationLogic');

  const nearBundaranHi = findNearestRouteOrigin(
    { lat: -6.1951, lng: 106.8229 },
    ROUTE_LOCATIONS
  );
  assert.equal(nearBundaranHi.location, 'Bundaran HI / Sudirman (Jakarta Pusat)');
  assert.equal(nearBundaranHi.formattedCoords, '-6.1951, 106.8229');
  assert.equal(nearBundaranHi.isWithinJakartaCorridor, true);

  const farOutside = findNearestRouteOrigin(
    { lat: -6.9175, lng: 107.6191 },
    ROUTE_LOCATIONS
  );
  assert.equal(farOutside.isWithinJakartaCorridor, false);
  assert.ok(farOutside.distanceKm > 100);
});


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ACCOUNTS,
  INITIAL_ALTERNATIVE_ROUTES,
  INITIAL_FACILITIES,
  INITIAL_REPORTS,
  INITIAL_SAVED_LOCATIONS,
  INITIAL_SITUATION_BRIEFS,
} from '../data/mockData';
import {
  buildSavedLocationAlert,
  canAccessAdmin,
  filterFacilities,
  filterReports,
  filterSituationBriefs,
  findAlternativeRoutes,
  moderateReportStatus,
  toggleReportConfirmation,
} from './civicLogic';
import { formatTimeWib, toPublicAuthor } from './formatters';

test('formatTimeWib formats timestamps strictly in Asia/Jakarta WIB timezone', () => {
  assert.equal(formatTimeWib('2026-12-08T10:12:00+07:00'), '8 Des · 10.12 WIB');
  assert.equal(formatTimeWib('2026-12-08T03:15:00Z'), '8 Des · 10.15 WIB');
});

test('toPublicAuthor never exposes email, internal id, or password hash', () => {
  const pub = toPublicAuthor(INITIAL_ACCOUNTS[0]);
  assert.equal(pub.displayName, 'Nadia Kusuma');
  assert.equal(pub.username, 'nadiakusuma');
  assert.equal('email' in pub, false);
  assert.equal('id' in pub, false);
  assert.equal('passwordHashSim' in pub, false);
});

test('filterReports filters accurately by category, status, and search text', () => {
  const roadClosures = filterReports(INITIAL_REPORTS, { category: 'road_closure' });
  assert.equal(roadClosures.length, 1);
  assert.equal(roadClosures[0].id, 'rep-001');

  const pendingOnly = filterReports(INITIAL_REPORTS, { status: 'pending' });
  assert.equal(pendingOnly.length, 1);
  assert.equal(pendingOnly[0].id, 'rep-003');

  const mrtMatch = filterReports(INITIAL_REPORTS, { searchQuery: 'MRT Bundaran HI' });
  assert.equal(mrtMatch.length, 1);
  assert.equal(mrtMatch[0].id, 'rep-002');
});

test('toggleReportConfirmation adds and removes confirmation cleanly without duplicates', () => {
  const first = INITIAL_REPORTS[0];
  const added = toggleReportConfirmation(first, 'warga_baru');
  assert.equal(added.confirmedByUsernames.includes('warga_baru'), true);
  assert.equal(added.confirmedByUsernames.length, first.confirmedByUsernames.length + 1);

  const removed = toggleReportConfirmation(added, 'warga_baru');
  assert.equal(removed.confirmedByUsernames.includes('warga_baru'), false);
  assert.equal(removed.confirmedByUsernames.length, first.confirmedByUsernames.length);
});

test('filterFacilities and findAlternativeRoutes return expected Jakarta results', () => {
  const hospitals = filterFacilities(INITIAL_FACILITIES, 'hospital', '');
  assert.equal(hospitals.length, 2);

  const routes = findAlternativeRoutes(
    INITIAL_ALTERNATIVE_ROUTES,
    'Blok M (Jakarta Selatan)',
    'Kota Tua / Harmoni (Jakarta Barat)'
  );
  assert.equal(routes.length, 2);
  assert.equal(routes[0].recommended, true);

  const synthesized = findAlternativeRoutes(
    INITIAL_ALTERNATIVE_ROUTES,
    'Tanah Abang (Jakarta Pusat)',
    'Blok M (Jakarta Selatan)'
  );
  assert.equal(synthesized.length, 2);
});

test('buildSavedLocationAlert creates notification only when saved area matches with alerts enabled', () => {
  const alert = buildSavedLocationAlert(INITIAL_REPORTS[0], INITIAL_SAVED_LOCATIONS);
  assert.ok(alert);
  assert.equal(alert?.severity, 'alert');

  const disabledLocations = INITIAL_SAVED_LOCATIONS.map((l) => ({
    ...l,
    alertsEnabled: false,
  }));
  assert.equal(buildSavedLocationAlert(INITIAL_REPORTS[0], disabledLocations), null);
});

test('canAccessAdmin enforces role-based access and moderateReportStatus updates verification', () => {
  const citizen = INITIAL_ACCOUNTS.find((a) => a.role === 'citizen') ?? null;
  const admin = INITIAL_ACCOUNTS.find((a) => a.role === 'admin') ?? null;

  assert.equal(canAccessAdmin(null), false);
  assert.equal(canAccessAdmin(citizen), false);
  assert.equal(canAccessAdmin(admin), true);

  const moderated = moderateReportStatus(
    INITIAL_REPORTS,
    'rep-003',
    'verified',
    '2026-12-08T12:00:00+07:00'
  );
  const updated = moderated.find((r) => r.id === 'rep-003');
  assert.equal(updated?.verificationStatus, 'verified');

  const rejectedList = moderateReportStatus(
    INITIAL_REPORTS,
    'rep-003',
    'rejected',
    '2026-12-08T12:05:00+07:00'
  );
  const rejectedOnly = filterReports(rejectedList, { status: 'rejected' });
  assert.equal(rejectedOnly.length, 1);
  assert.equal(rejectedOnly[0].id, 'rep-003');

  const transitOnly = filterReports(INITIAL_REPORTS, {
    category: 'transportation_interruption',
  });
  assert.equal(transitOnly.length, 1);
  assert.equal(transitOnly[0].id, 'rep-002');
});

test('filterSituationBriefs sorts latest-first, filters by region/query, and hides drafts by default', () => {
  const briefsWithDraft = [
    ...INITIAL_SITUATION_BRIEFS,
    {
      ...INITIAL_SITUATION_BRIEFS[0],
      id: 'brief-draft-test',
      title: 'Draf Internal Uji Coba',
      editorialStatus: 'draft' as const,
      updatedAt: '2026-12-09T12:00:00+07:00',
    },
  ];

  const published = filterSituationBriefs(briefsWithDraft);
  assert.equal(published.length, INITIAL_SITUATION_BRIEFS.length);
  assert.equal(published[0].id, 'brief-balai-kota-layanan-warga');

  const senayanOnly = filterSituationBriefs(briefsWithDraft, {
    region: 'Jakarta Pusat / Selatan',
  });
  assert.equal(senayanOnly.length, 1);
  assert.equal(senayanOnly[0].id, 'brief-senayan-ketenagakerjaan');

  const withDrafts = filterSituationBriefs(briefsWithDraft, {
    includeNonPublished: true,
    status: 'draft',
  });
  assert.equal(withDrafts.length, 1);
  assert.equal(withDrafts[0].id, 'brief-draft-test');
});

test('moderateReportStatus persists admin reviewNote and facilities separate operationalStatus from accessStatus', () => {
  const moderated = moderateReportStatus(
    INITIAL_REPORTS,
    'rep-003',
    'verified',
    '2026-12-08T12:10:00+07:00',
    'Dikonfirmasi melalui pemantauan koridor Senayan.'
  );
  const target = moderated.find((r) => r.id === 'rep-003');
  assert.equal(target?.reviewNote, 'Dikonfirmasi melalui pemantauan koridor Senayan.');
  assert.equal(target?.reviewedAt, '2026-12-08T12:10:00+07:00');

  const rsPelni = INITIAL_FACILITIES.find((f) => f.id === 'fac-rs-pelni');
  assert.equal(rsPelni?.operationalStatus, 'operational');
  assert.equal(rsPelni?.accessStatus, 'limited');
  assert.ok(rsPelni?.sourceName);
});

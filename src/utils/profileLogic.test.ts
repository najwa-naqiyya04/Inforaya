import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ACCOUNTS, INITIAL_REPORTS, INITIAL_SAVED_LOCATIONS } from '../data/mockData';
import {
  buildPublicProfileSummary,
  computeProfileActivityStats,
  getUserRoleLabel,
  hasProfileChanges,
} from './profileLogic';

test('getUserRoleLabel maps citizen, moderator, and admin roles to Indonesian labels', () => {
  assert.equal(getUserRoleLabel('citizen'), 'Warga');
  assert.equal(getUserRoleLabel('moderator'), 'Moderator');
  assert.equal(getUserRoleLabel('admin'), 'Administrator');
});

test('computeProfileActivityStats computes exact counts from app state for Nadia Kusuma', () => {
  const nadia = INITIAL_ACCOUNTS.find((a) => a.username === 'nadiakusuma')!;
  const stats = computeProfileActivityStats(
    nadia,
    INITIAL_REPORTS,
    ['rep-001', 'rep-nonexistent'],
    INITIAL_SAVED_LOCATIONS
  );

  assert.equal(stats.reportCount, 1);
  assert.equal(stats.savedReportCount, 1);
  assert.equal(stats.savedLocationCount, 3);
});

test('computeProfileActivityStats returns zeroes when no user is signed in', () => {
  const stats = computeProfileActivityStats(
    null,
    INITIAL_REPORTS,
    ['rep-001'],
    INITIAL_SAVED_LOCATIONS
  );
  assert.deepEqual(stats, {
    reportCount: 0,
    savedReportCount: 0,
    savedLocationCount: 0,
  });
});

test('hasProfileChanges detects real edits while ignoring surrounding whitespace', () => {
  const nadia = INITIAL_ACCOUNTS[0];
  assert.equal(
    hasProfileChanges(nadia, {
      displayName: `  ${nadia.displayName}  `,
      city: nadia.city,
      bio: nadia.bio,
    }),
    false
  );
  assert.equal(
    hasProfileChanges(nadia, {
      displayName: 'Nadia K.',
      city: nadia.city,
      bio: nadia.bio,
    }),
    true
  );
});

test('buildPublicProfileSummary strictly excludes private account fields', () => {
  const nadia = INITIAL_ACCOUNTS[0];
  const pub = buildPublicProfileSummary(nadia) as unknown as Record<string, unknown>;
  assert.equal(pub.displayName, 'Nadia Kusuma');
  assert.equal(pub.username, 'nadiakusuma');
  assert.equal(pub.city, 'Jakarta Pusat');
  assert.equal('email' in pub, false);
  assert.equal('passwordHashSim' in pub, false);
  assert.equal('id' in pub, false);
});

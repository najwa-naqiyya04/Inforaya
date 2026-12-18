import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeUsername,
  validateForgotPasswordEmail,
  validateLoginForm,
  validateProfileUpdate,
  validateRegisterForm,
  validateReportInput,
} from './validation';

test('normalizeUsername trims whitespace, strips @, and lowercases', () => {
  assert.equal(normalizeUsername('  @Nadia_Kusuma  '), 'nadia_kusuma');
});

test('validateLoginForm rejects empty and malformed inputs', () => {
  const empty = validateLoginForm('', '');
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);

  const shortPwd = validateLoginForm('warga@inforaya.id', '123');
  assert.equal(shortPwd.valid, false);
  assert.ok(shortPwd.errors.password);

  const ok = validateLoginForm('warga@inforaya.id', 'rahasia123');
  assert.equal(ok.valid, true);
});

test('validateRegisterForm checks uniqueness and password match', () => {
  const dup = validateRegisterForm(
    {
      displayName: 'Budi Santoso',
      username: 'nadiakusuma',
      email: 'nadia.demo@inforaya.id',
      password: 'password123',
      confirmPassword: 'password999',
    },
    ['nadiakusuma'],
    ['nadia.demo@inforaya.id']
  );
  assert.equal(dup.valid, false);
  assert.ok(dup.errors.username);
  assert.ok(dup.errors.email);
  assert.ok(dup.errors.confirmPassword);

  const valid = validateRegisterForm(
    {
      displayName: 'Budi Santoso',
      username: 'budi_jkt',
      email: 'budi@contoh.id',
      password: 'password123',
      confirmPassword: 'password123',
    },
    ['nadiakusuma'],
    ['nadia.demo@inforaya.id']
  );
  assert.equal(valid.valid, true);
});

test('validateReportInput enforces minimum detail length and bounds', () => {
  const tooShort = validateReportInput({
    locationName: 'HI',
    areaTag: '',
    content: 'Macet.',
  });
  assert.equal(tooShort.valid, false);
  assert.ok(tooShort.errors.locationName);
  assert.ok(tooShort.errors.areaTag);
  assert.ok(tooShort.errors.content);

  const valid = validateReportInput({
    locationName: 'Simpang Bundaran HI arah Thamrin',
    areaTag: 'Bundaran HI & Thamrin',
    content: 'Arus kendaraan dari Thamrin menuju Monas dialihkan sementara melalui Budi Kemuliaan.',
  });
  assert.equal(valid.valid, true);
});

test('validateForgotPasswordEmail and validateProfileUpdate validate properly', () => {
  assert.equal(validateForgotPasswordEmail('bukan-email').valid, false);
  assert.equal(validateForgotPasswordEmail('warga@inforaya.id').valid, true);

  assert.equal(
    validateProfileUpdate({ displayName: 'A', bio: 'x'.repeat(200), city: '' }).valid,
    false
  );
  assert.equal(
    validateProfileUpdate({ displayName: 'Nadia Kusuma', bio: 'Komuter Jakarta', city: 'Jakarta' })
      .valid,
    true
  );
});

test('imageEvidence helpers detect dirty drafts, format datetime-local, and validate files', async () => {
  const {
    isReportDraftDirty,
    formatDatetimeLocalValue,
    validateImageFile,
    MAX_EVIDENCE_FILE_BYTES,
  } = await import('./imageEvidence');

  assert.equal(
    isReportDraftDirty({ locationName: '', content: '   ', evidenceNote: '', imageUrl: null }),
    false
  );
  assert.equal(
    isReportDraftDirty({ locationName: 'Thamrin', content: '', evidenceNote: '', imageUrl: null }),
    true
  );
  assert.equal(
    isReportDraftDirty({
      locationName: '',
      content: '',
      evidenceNote: '',
      imageUrl: 'data:image/jpeg;base64,abc',
    }),
    true
  );

  const dt = new Date(2026, 11, 8, 9, 5);
  assert.equal(formatDatetimeLocalValue(dt), '2026-12-08T09:05');

  assert.equal(validateImageFile({ type: 'application/pdf', size: 1024 }).ok, false);
  assert.equal(
    validateImageFile({ type: 'image/jpeg', size: MAX_EVIDENCE_FILE_BYTES + 1 }).ok,
    false
  );
  assert.equal(validateImageFile({ type: 'image/png', size: 512_000 }).ok, true);
});


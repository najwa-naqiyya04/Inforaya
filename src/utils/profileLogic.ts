import { CommunityReport, SavedLocation, UserAccount, UserRole } from '../types';

export interface ProfileDraft {
  displayName: string;
  city: string;
  bio: string;
}

export interface ProfileActivityStats {
  reportCount: number;
  savedReportCount: number;
  savedLocationCount: number;
}

export interface PublicProfileSummary {
  displayName: string;
  username: string;
  city: string;
  bio: string;
  initials: string;
  avatarColor: string;
}

export function getUserRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Administrator';
  if (role === 'moderator') return 'Moderator';
  return 'Warga';
}

export function computeProfileActivityStats(
  user: Pick<UserAccount, 'username'> | null,
  reports: Pick<CommunityReport, 'id' | 'author'>[],
  savedReportIds: string[],
  savedLocations: Pick<SavedLocation, 'id'>[]
): ProfileActivityStats {
  if (!user) {
    return {
      reportCount: 0,
      savedReportCount: 0,
      savedLocationCount: 0,
    };
  }

  const reportCount = reports.filter((r) => r.author.username === user.username).length;
  const existingReportIds = new Set(reports.map((r) => r.id));
  const savedReportCount = savedReportIds.filter((id) => existingReportIds.has(id)).length;
  const savedLocationCount = savedLocations.length;

  return {
    reportCount,
    savedReportCount,
    savedLocationCount,
  };
}

export function hasProfileChanges(
  user: Pick<UserAccount, 'displayName' | 'city' | 'bio'> | null,
  draft: ProfileDraft
): boolean {
  if (!user) return false;
  return (
    draft.displayName.trim() !== user.displayName.trim() ||
    draft.city.trim() !== user.city.trim() ||
    draft.bio.trim() !== user.bio.trim()
  );
}

/**
 * Projects only public-safe profile fields, guaranteeing private email,
 * password hash, and internal ID are excluded.
 */
export function buildPublicProfileSummary(user: UserAccount): PublicProfileSummary {
  return {
    displayName: user.displayName,
    username: user.username,
    city: user.city,
    bio: user.bio,
    initials: user.initials,
    avatarColor: user.avatarColor,
  };
}

export interface ProfileCompleteness {
  percent: number;
  completed: string[];
  missing: string[];
}

/** Kelengkapan profil: foto, bio, domisili, dan email terverifikasi masing-masing 25%. */
export function computeProfileCompleteness(
  user: Pick<UserAccount, 'photoURL' | 'bio' | 'city' | 'emailVerified'> | null
): ProfileCompleteness {
  const checks: Array<[string, boolean]> = [
    ['Foto profil', Boolean(user?.photoURL)],
    ['Bio singkat', Boolean(user?.bio?.trim())],
    ['Domisili', Boolean(user?.city?.trim())],
    ['Email terverifikasi', Boolean(user?.emailVerified)],
  ];
  const completed = checks.filter(([, ok]) => ok).map(([label]) => label);
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
  return { percent: Math.round((completed.length / checks.length) * 100), completed, missing };
}

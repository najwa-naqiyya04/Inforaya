import { CommunityReport, LatLng, ReportCategory, ReportComment, UserAccount } from '../types';

/**
 * Logika murni untuk mengubah / menghapus laporan warga dan komentarnya.
 * Dipisahkan dari AppContext agar mudah diuji tanpa Firebase.
 */

export const MAX_COMMENT_LENGTH = 500;
export const MIN_COMMENT_LENGTH = 3;

type OwnerIdentity = Pick<UserAccount, 'id' | 'username'> | null | undefined;

/** Pembuat laporan. Laporan lama tanpa authorUid dicocokkan lewat username. */
export function isReportOwner(
  user: OwnerIdentity,
  report: Pick<CommunityReport, 'authorUid' | 'author'>
): boolean {
  if (!user) return false;
  if (report.authorUid) return report.authorUid === user.id;
  return report.author.username === user.username;
}

/** Laporan yang sudah ditolak moderator tidak dapat diedit lagi oleh pembuatnya. */
export function canEditReport(
  user: OwnerIdentity,
  report: Pick<CommunityReport, 'authorUid' | 'author' | 'verificationStatus'>
): boolean {
  return isReportOwner(user, report) && report.verificationStatus !== 'rejected';
}

export function canDeleteReport(
  user: (OwnerIdentity & Pick<UserAccount, 'role' | 'status'>) | null | undefined,
  report: Pick<CommunityReport, 'authorUid' | 'author'>
): boolean {
  if (!user) return false;
  if (user.role === 'admin' && user.status === 'active') return true;
  return isReportOwner(user, report);
}

export function isCommentOwner(
  user: Pick<UserAccount, 'username'> | null | undefined,
  comment: Pick<ReportComment, 'author'>
): boolean {
  return Boolean(user) && comment.author.username === user!.username;
}

export function canEditComment(
  user: Pick<UserAccount, 'username'> | null | undefined,
  comment: Pick<ReportComment, 'author'>
): boolean {
  return isCommentOwner(user, comment);
}

/** Pemilik komentar atau admin aktif boleh menghapus komentar. */
export function canDeleteComment(
  user: Pick<UserAccount, 'username' | 'role' | 'status'> | null | undefined,
  comment: Pick<ReportComment, 'author'>
): boolean {
  if (!user) return false;
  if (user.role === 'admin' && user.status === 'active') return true;
  return isCommentOwner(user, comment);
}

export function validateCommentText(text: string): { valid: boolean; message: string } {
  const trimmed = text.trim();
  if (trimmed.length < MIN_COMMENT_LENGTH) {
    return { valid: false, message: `Tuliskan komentar minimal ${MIN_COMMENT_LENGTH} karakter.` };
  }
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    return { valid: false, message: `Komentar maksimal ${MAX_COMMENT_LENGTH} karakter.` };
  }
  return { valid: true, message: '' };
}

export function applyCommentEdit(
  comments: ReportComment[],
  commentId: string,
  content: string,
  now: string
): ReportComment[] {
  return comments.map((c) =>
    c.id === commentId ? { ...c, content: content.trim(), editedAt: now } : c
  );
}

export function removeCommentById(comments: ReportComment[], commentId: string): ReportComment[] {
  return comments.filter((c) => c.id !== commentId);
}

// ── Edit laporan ────────────────────────────────────────────────────────────

export interface ReportEditInput {
  category: ReportCategory;
  locationName: string;
  areaTag: string;
  content: string;
  /** ISO waktu kejadian. Bila kosong/tidak valid, waktu lama dipertahankan. */
  reportedAt?: string;
  evidenceNote?: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface ReportEditPatch {
  /** Field yang ditulis/diubah. */
  set: Record<string, unknown>;
  /** Field yang harus dihapus dari dokumen (dipetakan ke deleteField() di Firestore). */
  remove: string[];
}

/** Input waktu di form hanya presisi menit, jadi perbandingan juga per menit. */
function sameMinute(a: string, b: string): boolean {
  const ta = new Date(a).getTime();
  const tb = new Date(b).getTime();
  return !Number.isNaN(ta) && !Number.isNaN(tb) && Math.floor(ta / 60000) === Math.floor(tb / 60000);
}

/** Apakah isian form berbeda dari laporan yang tersimpan? */
export function hasReportChanges(existing: CommunityReport, input: ReportEditInput): boolean {
  if (input.category !== existing.category) return true;
  if (input.locationName.trim() !== existing.locationName) return true;
  if (input.areaTag !== existing.areaTag) return true;
  if (input.content.trim() !== existing.content) return true;
  if ((input.evidenceNote?.trim() ?? '') !== (existing.evidenceNote?.trim() ?? '')) return true;
  if ((input.imageUrl ?? '') !== (existing.imageUrl ?? '')) return true;
  if (input.imageUrl && (input.imageCaption?.trim() ?? '') !== (existing.imageCaption?.trim() ?? '')) {
    return true;
  }
  if (input.reportedAt && !sameMinute(input.reportedAt, existing.createdAt)) return true;
  return false;
}

/**
 * Menyusun perubahan untuk disimpan. Aturan penting:
 * - Setelah diedit, status selalu kembali "pending" (moderator meninjau ulang isi yang baru)
 *   dan catatan tinjauan lama dihapus karena sudah tidak relevan.
 * - Koordinat hanya diganti bila kawasan berubah (parameter `coordinates` diisi pemanggil).
 */
export function buildReportEditPatch(
  existing: CommunityReport,
  input: ReportEditInput,
  now: string,
  coordinates?: LatLng
): ReportEditPatch {
  const set: Record<string, unknown> = {
    category: input.category,
    locationName: input.locationName.trim(),
    areaTag: input.areaTag,
    content: input.content.trim(),
    updatedAt: now,
    editedAt: now,
    verificationStatus: 'pending',
  };
  const remove: string[] = [];

  if (coordinates && input.areaTag !== existing.areaTag) {
    set.coordinates = coordinates;
  }

  // Waktu kejadian hanya diganti bila benar-benar berbeda (detik asli dipertahankan)
  if (input.reportedAt && !sameMinute(input.reportedAt, existing.createdAt)) {
    const t = new Date(input.reportedAt);
    if (!Number.isNaN(t.getTime())) set.createdAt = t.toISOString();
  }

  const note = input.evidenceNote?.trim();
  if (note) set.evidenceNote = note;
  else remove.push('evidenceNote');

  if (input.imageUrl) {
    set.imageUrl = input.imageUrl;
    const caption = input.imageCaption?.trim();
    if (caption) set.imageCaption = caption;
    else remove.push('imageCaption');
  } else {
    remove.push('imageUrl', 'imageCaption');
  }

  if (existing.verificationStatus !== 'pending') {
    remove.push('reviewNote', 'reviewedAt');
  }

  return { set, remove };
}
import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Flag,
  MapPin,
  MessageSquare,
  Pencil,
  Send,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { CommunityReport } from '../../types';
import { formatTimeWib, REPORT_CATEGORY_LABELS } from '../../utils/formatters';
import { canDeleteReport, canEditReport } from '../../utils/reportLogic';
import { ConfirmDialog, EditorialImage, UserAvatar, VerificationLabel } from '../common/CommonUi';
import { ReportCommentItem } from './ReportCommentItem';
import { ReportSubmissionModal } from './ReportSubmissionModal';

const ABUSE_REASONS = [
  'Informasi tidak sesuai kondisi lapangan / hoaks',
  'Mengandung provokasi atau ujaran kebencian',
  'Memuat data pribadi warga tanpa izin',
  'Duplikasi atau spam',
];

export function ReportCard({ report }: { report: CommunityReport }) {
  const {
    currentUser,
    state,
    toggleConfirm,
    addComment,
    toggleSaveReport,
    flagReport,
    deleteReport,
    showToast,
  } = useApp();
  const { navigate } = useRouter();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [showFlagBox, setShowFlagBox] = useState(false);
  const [selectedReason, setSelectedReason] = useState(ABUSE_REASONS[0]);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const canEdit = canEditReport(currentUser, report);
  const canDelete = canDeleteReport(currentUser, report);

  const hasConfirmed = currentUser
    ? report.confirmedByUsernames.includes(currentUser.username)
    : false;
  const isSaved = state.savedReportIds.includes(report.id);

  const openReportDetail = () => {
    navigate('/laporan-detail', { context: { focusReportId: report.id } });
  };

  const requireAuthOr = (fn: () => void) => {
    if (!currentUser) {
      showToast('Masuk ke akun Kabar Raya untuk berpartisipasi pada laporan warga.');
      navigate('/masuk', { redirectAfterAuth: '/komunitas' });
      return;
    }
    fn();
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/masuk', { redirectAfterAuth: '/komunitas' });
      return;
    }
    if (commentText.trim().length < 3) {
      setCommentError('Tuliskan komentar minimal 3 karakter.');
      return;
    }
    const res = addComment(report.id, commentText);
    if (res.ok) {
      setCommentText('');
      setCommentError(null);
      setShowComments(true);
    } else {
      setCommentError(res.message);
    }
  };

  const handleShare = async () => {
    const snippet = `[Kabar Raya · ${REPORT_CATEGORY_LABELS[report.category]}] ${report.locationName}: ${report.content.slice(0, 120)}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(snippet);
      }
      showToast('Ringkasan laporan disalin untuk dibagikan.');
    } catch {
      showToast('Ringkasan laporan siap dibagikan.');
    }
  };

  const handleDeleteReport = () => {
    setConfirmDeleteOpen(false);
    const res = deleteReport(report.id);
    if (!res.ok) showToast(res.message);
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuthOr(() => {
      flagReport(report.id, selectedReason);
      setShowFlagBox(false);
    });
  };

  return (
    <article className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <UserAvatar username={report.author.username} initials={report.author.initials} color={report.author.avatarColor} />

        <div className="min-w-0 flex-1">
          {/* Header Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm font-bold text-[#171717]">{report.author.displayName}</span>
              <span className="text-xs text-[#595959]">@{report.author.username}</span>
              <span className="font-mono text-xs text-[#595959] tabular-nums">
                · {formatTimeWib(report.createdAt)}
              </span>
              {report.editedAt && (
                <span className="text-[11px] italic text-[#777777]">(diedit)</span>
              )}
            </div>
            <VerificationLabel status={report.verificationStatus} compact />
          </div>

          {/* Category & Location Context Strip */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs">
            <span className="font-mono font-semibold uppercase tracking-wide text-[#E60012]">
              {REPORT_CATEGORY_LABELS[report.category]}
            </span>
            <span className="text-[#777777]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={openReportDetail}
              className="inline-flex items-center gap-1 font-bold text-[#171717] hover:text-[#E60012] transition-colors text-left"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#595959]" aria-hidden="true" />
              <span>{report.locationName}</span>
            </button>
            <span className="text-[#595959]">({report.areaTag})</span>
          </div>

          {/* Report Body */}
          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#171717]">
            {report.content}
          </p>

          {/* Review Outcome Preview (when present) */}
          {report.reviewNote && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/60 px-3 py-2 text-xs text-[#404040]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#595959]" aria-hidden="true" />
              <p>
                <span className="font-semibold text-[#171717]">Catatan Tinjauan: </span>
                {report.reviewNote}
              </p>
            </div>
          )}

          {/* Optional Image Attachment */}
          {report.imageUrl && (
            <div className="mt-3.5">
              <EditorialImage
                src={report.imageUrl}
                alt={report.imageCaption ?? `Dokumentasi ${report.locationName}`}
                className="rounded-md border border-[#E2E2E2]"
                imgClassName="max-h-72"
              />
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E2E2] pt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => requireAuthOr(() => toggleConfirm(report.id))}
                aria-pressed={hasConfirmed}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  hasConfirmed
                    ? 'border-[#157A3D] bg-[#157A3D]/10 text-[#157A3D]'
                    : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                  {hasConfirmed ? 'Terkonfirmasi' : 'Konfirmasi'} (
                  {report.confirmedByUsernames.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowComments((v) => !v)}
                aria-expanded={showComments}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showComments
                    ? 'border-[#171717] bg-[#171717] text-white'
                    : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">Komentar ({report.comments.length})</span>
              </button>

              <button
                type="button"
                onClick={openReportDetail}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Detail Laporan</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  aria-label={`Edit laporan ${report.locationName}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E2E2] px-2.5 py-1.5 text-xs font-semibold text-[#171717] transition-colors hover:border-[#171717] whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  aria-label={`Hapus laporan ${report.locationName}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E2E2] px-2.5 py-1.5 text-xs font-semibold text-[#D92D20] transition-colors hover:border-[#D92D20] hover:bg-[#FCE8EA] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#595959] hover:bg-[#F3F3F3] hover:text-[#171717] transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bagikan</span>
              </button>

              <button
                type="button"
                onClick={() => requireAuthOr(() => toggleSaveReport(report.id))}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Hapus laporan dari tersimpan' : 'Simpan laporan ini'}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isSaved
                    ? 'bg-[#171717] text-white'
                    : 'text-[#595959] hover:bg-[#F3F3F3] hover:text-[#171717]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#E60012] text-[#E60012]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSaved ? 'Tersimpan' : 'Simpan'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFlagBox((v) => !v)}
                aria-label={`Laporkan penyalahgunaan pada laporan ${report.locationName}`}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#595959] hover:bg-[#F3F3F3] hover:text-[#D92D20] transition-colors whitespace-nowrap shrink-0"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adukan</span>
              </button>
            </div>
          </div>

          {/* Abuse Reporting Form */}
          {showFlagBox && (
            <form
              onSubmit={handleFlagSubmit}
              className="mt-3 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-4"
            >
              <p className="text-xs font-bold text-[#171717]">
                Laporkan ke Tim Moderasi Kabar Raya
              </p>
              <label htmlFor={`flag-reason-${report.id}`} className="sr-only">
                Alasan pelaporan
              </label>
              <select
                id={`flag-reason-${report.id}`}
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="mt-2 w-full rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#171717]"
              >
                {ABUSE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFlagBox(false)}
                  className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#171717]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#E60012] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B8000E]"
                >
                  Kirim Pengaduan
                </button>
              </div>
            </form>
          )}

          {/* Expandable Comments Section */}
          {showComments && (
            <div className="mt-4 border-t border-[#E2E2E2] pt-4">
              {report.comments.length === 0 ? (
                <p className="text-xs text-[#595959]">
                  Belum ada komentar. Tambahkan pembaruan kondisi sekitar secara sopan dan faktual.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {report.comments.map((cmt) => (
                    <ReportCommentItem key={cmt.id} reportId={report.id} comment={cmt} variant="card" />
                  ))}
                </ul>
              )}

              {currentUser ? (
                <>
                  <form onSubmit={handleCommentSubmit} className="mt-3 flex gap-2">
                    <label htmlFor={`comment-${report.id}`} className="sr-only">
                      Tulis komentar untuk laporan ini
                    </label>
                    <input
                      id={`comment-${report.id}`}
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Tulis pembaruan atau konfirmasi lapangan..."
                      className="flex-1 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Kirim komentar"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kirim</span>
                    </button>
                  </form>
                  {commentError && (
                    <p className="mt-1 text-xs font-semibold text-[#D92D20]">{commentError}</p>
                  )}
                </>
              ) : (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs">
                  <span className="text-[#595959]">Masuk akun untuk menulis komentar lapangan.</span>
                  <button
                    type="button"
                    onClick={() => navigate('/masuk', { redirectAfterAuth: '/komunitas' })}
                    className="font-semibold text-[#E60012] hover:underline"
                  >
                    Masuk Akun →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {isEditing && (
        <ReportSubmissionModal open report={report} onClose={() => setIsEditing(false)} />
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Hapus Laporan Ini?"
        description="Laporan beserta komentar dan konfirmasi warga akan dihapus permanen dan tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus Laporan"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteReport}
      />
    </article>
  );
}
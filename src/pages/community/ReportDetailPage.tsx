import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  FileCheck2,
  Flag,
  MapPin,
  MessageSquare,
  Send,
  Pencil,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import {
  ConfirmDialog,
  DemoNotice,
  EditorialImage,
  UserAvatar,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { ReportCommentItem } from '../../components/community/ReportCommentItem';
import { ReportSubmissionModal } from '../../components/community/ReportSubmissionModal';
import { canDeleteReport, canEditReport } from '../../utils/reportLogic';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import {
  formatDateId,
  formatTimeWib,
  REPORT_CATEGORY_LABELS,
} from '../../utils/formatters';

const ABUSE_REASONS = [
  'Informasi tidak sesuai kondisi lapangan / hoaks',
  'Mengandung provokasi atau ujaran kebencian',
  'Memuat data pribadi warga tanpa izin',
  'Duplikasi atau spam',
];

export function ReportDetailPage() {
  const {
    state,
    currentUser,
    toggleConfirm,
    addComment,
    toggleSaveReport,
    flagReport,
    deleteReport,
    showToast,
  } = useApp();
  const { navigate, routeContext } = useRouter();

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [showFlagBox, setShowFlagBox] = useState(false);
  const [selectedReason, setSelectedReason] = useState(ABUSE_REASONS[0]);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const report = useMemo(() => {
    const queryId = new URLSearchParams(window.location.search).get('id');
    const targetId = routeContext?.focusReportId ?? queryId;
    if (targetId) {
      const exact = state.reports.find((r) => r.id === targetId);
      if (exact) return exact;
    }
    return state.reports[0] ?? null;
  }, [state.reports, routeContext?.focusReportId]);

  if (!report) {
    return (
      <main className="bg-[#F3F3F3] py-12 pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-8 text-center">
            <h1 className="text-xl font-extrabold text-[#171717]">Laporan Tidak Ditemukan</h1>
            <p className="mt-2 text-sm text-[#595959]">
              Laporan yang Anda cari mungkin telah dihapus oleh pengelola moderasi.
            </p>
            <button
              type="button"
              onClick={() => navigate('/komunitas')}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Laporan Warga</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const hasConfirmed = currentUser
    ? report.confirmedByUsernames.includes(currentUser.username)
    : false;
  const isSaved = state.savedReportIds.includes(report.id);
  const fallbackReviewMessage =
    report.verificationStatus === 'verified'
      ? 'Laporan ini telah diperiksa dan dinyatakan terverifikasi oleh tim moderasi.'
      : report.verificationStatus === 'pending'
        ? 'Laporan sedang dalam antrean peninjauan tim moderasi dan belum diverifikasi.'
        : report.verificationStatus === 'rejected'
          ? 'Laporan tidak lolos verifikasi karena informasi belum dapat dikonfirmasi.'
          : 'Laporan ditandai kedaluwarsa karena kondisi lapangan telah berubah.';

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/masuk', { redirectAfterAuth: '/laporan-detail' });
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
    } else {
      setCommentError(res.message);
    }
  };

  const canEdit = canEditReport(currentUser, report);
  const canDelete = canDeleteReport(currentUser, report);

  const handleDeleteReport = () => {
    setConfirmDeleteOpen(false);
    const res = deleteReport(report.id);
    if (res.ok) {
      navigate('/komunitas');
    } else {
      showToast(res.message);
    }
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/masuk', { redirectAfterAuth: '/laporan-detail' });
      return;
    }
    flagReport(report.id, selectedReason);
    setShowFlagBox(false);
  };

  return (
    <main className="bg-[#F3F3F3] py-8 pb-24 sm:py-10">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/komunitas')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Daftar Laporan Warga</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/peta', { context: { focusArea: report.areaTag } })}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
          >
            <MapPin className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
            <span>Lihat Area di Peta Situasi</span>
          </button>

          {(canEdit || canDelete) && (
            <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#171717] bg-[#171717] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E60012] hover:border-[#E60012]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Laporan</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D92D20] bg-white px-3.5 py-2 text-xs font-semibold text-[#D92D20] transition-colors hover:bg-[#D92D20] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus Laporan</span>
                </button>
              )}
            </div>
          )}
        </div>

        <DemoNotice text="Detail laporan warga pada prototipe ini merupakan data simulasi. Perhatikan status verifikasi dan hasil tinjauan pengelola sebelum mengambil keputusan perjalanan." />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* MAIN REPORT DETAIL COLUMN */}
          <div className="space-y-6 lg:col-span-8">
            <article className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 sm:p-8">
              {/* Author & Status Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E2E2] pb-5">
                <div className="flex items-start gap-3.5">
                  <UserAvatar username={report.author.username} initials={report.author.initials} color={report.author.avatarColor} />
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-bold text-[#171717]">
                        {report.author.displayName}
                      </span>
                      <span className="text-xs text-[#595959]">@{report.author.username}</span>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-[#595959] tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                      <span>
                        Dikirim {formatDateId(report.createdAt)} · {formatTimeWib(report.createdAt)}
                        {report.editedAt && (
                          <span className="font-sans italic text-[#777777]"> · diedit</span>
                        )}
                      </span>
                    </p>
                  </div>
                </div>

                <VerificationLabel status={report.verificationStatus} />
              </div>

              {/* Category & Location Summary */}
              <div className="mt-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#E60012]">
                  {REPORT_CATEGORY_LABELS[report.category]}
                </p>
                <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#171717] sm:text-2xl">
                  {report.locationName}
                </h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#595959]">
                  <MapPin className="h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                  <span>Kawasan: {report.areaTag}</span>
                </p>
              </div>

              {/* Full Report Description */}
              <div className="mt-5">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  Deskripsi Laporan
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#171717]">{report.content}</p>
              </div>

              {/* Supporting Evidence Section */}
              <div className="mt-6 rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/60 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#595959]" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                    Bukti Pendukung &amp; Catatan Pengamatan
                  </h2>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#404040]">
                  {report.evidenceNote?.trim()
                    ? report.evidenceNote
                    : 'Pelapor tidak menyertakan catatan bukti tambahan di luar deskripsi utama.'}
                </p>

                {report.imageUrl && (
                  <div className="mt-4">
                    <EditorialImage
                      src={report.imageUrl}
                      alt={report.imageCaption ?? `Dokumentasi ${report.locationName}`}
                      caption={report.imageCaption}
                      imgClassName="max-h-80 rounded-md border border-[#E2E2E2]"
                    />
                  </div>
                )}
              </div>

              {/* Admin Review Outcome */}
              <div className="mt-6 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#595959]" aria-hidden="true" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                      Status &amp; Hasil Tinjauan Pengelola
                    </h2>
                  </div>
                  <VerificationLabel status={report.verificationStatus} compact />
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[#404040]">
                  {report.reviewNote?.trim() ? report.reviewNote : fallbackReviewMessage}
                </p>

                {report.reviewedAt && (
                  <p className="mt-2 font-mono text-xs text-[#595959] tabular-nums">
                    Terakhir ditinjau: {formatDateId(report.reviewedAt)} ·{' '}
                    {formatTimeWib(report.reviewedAt)}
                  </p>
                )}
              </div>

              {/* Community Actions Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E2E2] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        navigate('/masuk', { redirectAfterAuth: '/laporan-detail' });
                        return;
                      }
                      toggleConfirm(report.id);
                    }}
                    aria-pressed={hasConfirmed}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      hasConfirmed
                        ? 'border-[#157A3D] bg-[#157A3D]/10 text-[#157A3D]'
                        : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {hasConfirmed ? 'Terkonfirmasi' : 'Konfirmasi Laporan'} (
                      {report.confirmedByUsernames.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        navigate('/masuk', { redirectAfterAuth: '/laporan-detail' });
                        return;
                      }
                      toggleSaveReport(report.id);
                    }}
                    aria-pressed={isSaved}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isSaved
                        ? 'border-[#171717] bg-[#171717] text-white'
                        : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#E60012] text-[#E60012]' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isSaved ? 'Tersimpan' : 'Simpan'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowFlagBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-[#595959] hover:bg-[#F3F3F3] hover:text-[#D92D20] transition-colors"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Laporkan Ketidaksesuaian</span>
                </button>
              </div>

              {showFlagBox && (
                <form
                  onSubmit={handleFlagSubmit}
                  className="mt-4 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-4"
                >
                  <p className="text-xs font-bold text-[#171717]">
                    Laporkan ke Tim Moderasi Kabar Raya
                  </p>
                  <label htmlFor="detail-flag-reason" className="sr-only">
                    Alasan pengaduan
                  </label>
                  <select
                    id="detail-flag-reason"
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
            </article>

            {/* Comments & Field Updates Section */}
            <section
              aria-label="Komentar dan pembaruan warga"
              className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 sm:p-8"
            >
              <div className="flex items-center gap-2 border-b border-[#E2E2E2] pb-4">
                <MessageSquare className="h-4 w-4 text-[#595959]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#171717]">
                  Komentar &amp; Pembaruan Lapangan ({report.comments.length})
                </h2>
              </div>

              {report.comments.length === 0 ? (
                <p className="mt-4 text-sm text-[#595959]">
                  Belum ada komentar warga pada laporan ini. Tambahkan pembaruan terbaru secara
                  sopan dan faktual.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E2E2E2]">
                  {report.comments.map((cmt) => (
                    <ReportCommentItem key={cmt.id} reportId={report.id} comment={cmt} variant="detail" />
                  ))}
                </ul>
              )}

              {currentUser ? (
                <form onSubmit={handleCommentSubmit} className="mt-5 border-t border-[#E2E2E2] pt-4">
                  <label htmlFor="detail-comment-input" className="block text-xs font-semibold text-[#171717]">
                    Tambahkan Pembaruan (@{currentUser.username})
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="detail-comment-input"
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Tulis kondisi terkini di titik lokasi ini..."
                      className="flex-1 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kirim</span>
                    </button>
                  </div>
                  {commentError && (
                    <p className="mt-1.5 text-xs font-semibold text-[#D92D20]">{commentError}</p>
                  )}
                </form>
              ) : (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-3.5">
                  <p className="text-xs text-[#404040]">
                    Masuk ke akun Kabar Raya untuk mengonfirmasi laporan atau menambahkan pembaruan.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/masuk', { redirectAfterAuth: '/laporan-detail' })}
                    className="rounded-md bg-[#E60012] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                  >
                    Masuk Akun
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT CONTEXT COLUMN */}
          <aside className="space-y-5 lg:col-span-4">
            <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="border-b border-[#E2E2E2] px-5 py-3.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Lokasi Perkiraan Laporan
                </h2>
              </div>
              <div className="p-3">
                <JakartaLeafletMap
                  demonstrations={state.demonstrations.filter((d) => !d.archived)}
                  reports={[report]}
                  selectedId={report.id}
                  focusCoordinates={report.coordinates}
                  heightClass="h-[240px]"
                  compact
                />
              </div>
              <div className="border-t border-[#E2E2E2] px-5 py-3 text-xs text-[#595959]">
                Titik lokasi menampilkan area umum pelaporan, bukan koordinat GPS pribadi warga.
              </div>
            </section>

            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                Ringkasan Verifikasi
              </h2>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2E2E2] pb-2">
                  <dt className="text-[#595959]">Status</dt>
                  <dd>
                    <VerificationLabel status={report.verificationStatus} compact />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#E2E2E2] pb-2">
                  <dt className="text-[#595959]">Konfirmasi Warga</dt>
                  <dd className="font-mono font-semibold text-[#171717] tabular-nums">
                    {report.confirmedByUsernames.length} warga
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#595959]">Pembaruan Terakhir</dt>
                  <dd className="font-mono text-[#171717] tabular-nums">
                    {formatTimeWib(report.updatedAt)}
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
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
    </main>
  );
}
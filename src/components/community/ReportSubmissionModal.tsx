import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  PenSquare,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { JAKARTA_AREAS } from '../../data/mockData';
import { CommunityReport, ReportCategory } from '../../types';
import { REPORT_CATEGORY_LABELS } from '../../utils/formatters';
import {
  captureVideoFrameToDataUrl,
  formatDatetimeLocalValue,
  isReportDraftDirty,
  processImageFileToDataUrl,
} from '../../utils/imageEvidence';
import { hasReportChanges, ReportEditInput } from '../../utils/reportLogic';
import { validateReportInput } from '../../utils/validation';
import { UserAvatar } from '../common/CommonUi';

interface ReportSubmissionModalProps {
  open: boolean;
  onClose: () => void;
  /** Bila diisi, form berjalan dalam mode EDIT untuk laporan ini (bukan membuat laporan baru). */
  report?: CommunityReport | null;
}

export function ReportSubmissionModal({ open, onClose, report = null }: ReportSubmissionModalProps) {
  const { currentUser, createReport, updateReport } = useApp();
  const isEditMode = report !== null;
  const { navigate } = useRouter();

  const [category, setCategory] = useState<ReportCategory>(report?.category ?? 'traffic_congestion');
  const [areaTag, setAreaTag] = useState<string>(report?.areaTag ?? JAKARTA_AREAS[0]);
  const [locationName, setLocationName] = useState(report?.locationName ?? '');
  const [reportedAtLocal, setReportedAtLocal] = useState(() =>
    formatDatetimeLocalValue(report ? new Date(report.createdAt) : new Date())
  );
  const [content, setContent] = useState(report?.content ?? '');
  const [evidenceNote, setEvidenceNote] = useState(report?.evidenceNote ?? '');
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Photo evidence state (File Upload + Direct Camera Capture)
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(report?.imageUrl ?? null);
  const [photoSourceLabel, setPhotoSourceLabel] = useState<string>(
    report?.imageUrl ? 'Foto pada laporan sebelumnya' : ''
  );
  const [photoCaption, setPhotoCaption] = useState(report?.imageCaption ?? '');
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'processing' | 'ready' | 'error'>(
    report?.imageUrl ? 'ready' : 'idle'
  );
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Camera state
  const [showCameraConsent, setShowCameraConsent] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'requesting' | 'active' | 'error'>(
    'idle'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Modal lifecycle & validation
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [submittedReportId, setSubmittedReportId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('idle');
  }, []);

  const resetForm = useCallback(() => {
    stopCameraStream();
    setCategory('traffic_congestion');
    setAreaTag(JAKARTA_AREAS[0]);
    setLocationName('');
    setReportedAtLocal(formatDatetimeLocalValue(new Date()));
    setContent('');
    setEvidenceNote('');
    setPhotoDataUrl(null);
    setPhotoSourceLabel('');
    setPhotoCaption('');
    setPhotoStatus('idle');
    setPhotoError(null);
    setShowCameraConsent(false);
    setCameraError(null);
    setErrors({});
    setSubmitError(null);
    setShowDiscardConfirm(false);
    setSubmittedReportId(null);
  }, [stopCameraStream]);

  // Attach active MediaStream to `<video>` when rendered
  useEffect(() => {
    if (cameraState === 'active' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Ignore autoplay rejection; playsInline + muted handles mobile browsers
      });
    }
  }, [cameraState]);

  // Ensure camera tracks always stop on unmount or modal close
  useEffect(() => {
    if (!open) {
      stopCameraStream();
    } else if (!isEditMode) {
      setReportedAtLocal(formatDatetimeLocalValue(new Date()));
    }
    return () => {
      stopCameraStream();
    };
  }, [open, isEditMode, stopCameraStream]);

  const buildEditInput = (): ReportEditInput => {
    const parsed = new Date(reportedAtLocal);
    return {
      category,
      areaTag,
      locationName,
      content,
      reportedAt: Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString(),
      evidenceNote: evidenceNote.trim() || undefined,
      imageUrl: photoDataUrl || undefined,
      imageCaption: photoDataUrl ? photoCaption.trim() || undefined : undefined,
    };
  };

  const isDirty =
    !submittedReportId &&
    (report
      ? hasReportChanges(report, buildEditInput())
      : isReportDraftDirty({
          locationName,
          content,
          evidenceNote,
          imageUrl: photoDataUrl,
        }));

  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    stopCameraStream();
    resetForm();
    onClose();
  }, [isDirty, stopCameraStream, resetForm, onClose]);

  const handleConfirmDiscard = () => {
    stopCameraStream();
    resetForm();
    onClose();
  };

  // Escape key closes modal (respecting unsaved changes guard)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleRequestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleRequestClose]);

  const handleTriggerFileUpload = () => {
    stopCameraStream();
    setShowCameraConsent(false);
    setCameraError(null);
    setPhotoError(null);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file works cleanly
    e.target.value = '';
    if (!file) return;

    setPhotoStatus('processing');
    setPhotoError(null);

    try {
      const dataUrl = await processImageFileToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      setPhotoSourceLabel(`Berkas perangkat: ${file.name}`);
      if (!photoCaption.trim()) {
        setPhotoCaption(`Bukti foto dari perangkat (${areaTag})`);
      }
      setPhotoStatus('ready');
    } catch (err) {
      setPhotoStatus('error');
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat foto dari perangkat. Coba berkas gambar lain.'
      );
    }
  };

  const handleStartCamera = async () => {
    setPhotoError(null);
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState('error');
      setShowCameraConsent(false);
      setCameraError(
        'Kamera langsung tidak tersedia pada peramban ini. Gunakan opsi "Unggah dari Perangkat" atau kirim laporan tanpa foto.'
      );
      return;
    }

    setCameraState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setShowCameraConsent(false);
      setCameraState('active');
    } catch (err) {
      setCameraState('error');
      setShowCameraConsent(false);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraError(
          'Izin kamera ditolak. Anda tetap dapat mengunggah foto dari perangkat atau mengirim laporan tanpa foto.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraError(
          'Perangkat kamera tidak ditemukan. Gunakan opsi "Unggah dari Perangkat" atau kirim tanpa foto.'
        );
      } else {
        setCameraError(
          'Kamera tidak dapat diakses saat ini. Anda dapat mengunggah foto dari perangkat atau melanjutkan tanpa foto.'
        );
      }
    }
  };

  const handleCaptureCameraPhoto = () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'active') return;

    setPhotoStatus('processing');
    setPhotoError(null);

    try {
      const capturedUrl = captureVideoFrameToDataUrl(video);
      stopCameraStream();
      setPhotoDataUrl(capturedUrl);
      setPhotoSourceLabel('Diambil langsung dari kamera perangkat');
      if (!photoCaption.trim()) {
        setPhotoCaption(`Dokumentasi kamera lapangan (${areaTag})`);
      }
      setPhotoStatus('ready');
    } catch {
      setPhotoStatus('error');
      setPhotoError('Gagal menangkap gambar dari kamera. Silakan coba lagi.');
    }
  };

  const handleRemovePhoto = () => {
    setPhotoDataUrl(null);
    setPhotoSourceLabel('');
    setPhotoCaption('');
    setPhotoStatus('idle');
    setPhotoError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (photoStatus === 'processing') return;

    const validation = validateReportInput({
      locationName,
      areaTag,
      content,
    });
    const nextErrors = { ...validation.errors };
    if (!reportedAtLocal.trim()) {
      nextErrors.reportedAt = 'Tanggal dan waktu kejadian wajib diisi.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitError(null);

    if (report) {
      if (!hasReportChanges(report, buildEditInput())) {
        onClose();
        return;
      }
      const edited = updateReport(report.id, {
        ...buildEditInput(),
        imageCaption: photoDataUrl
          ? photoCaption.trim() || `Bukti foto warga — ${locationName.trim()}`
          : undefined,
      });
      if (edited.ok) {
        stopCameraStream();
        setSubmittedReportId(report.id);
        setShowDiscardConfirm(false);
      } else {
        setSubmitError(edited.message);
      }
      return;
    }

    const isoReportedAt = new Date(reportedAtLocal).toISOString();
    const res = createReport({
      category,
      areaTag,
      locationName,
      content,
      reportedAt: isoReportedAt,
      evidenceNote: evidenceNote.trim() || undefined,
      imageUrl: photoDataUrl || undefined,
      imageCaption: photoDataUrl
        ? photoCaption.trim() || `Bukti foto warga — ${locationName.trim()}`
        : undefined,
    });

    if (res.ok && res.createdId) {
      stopCameraStream();
      setSubmittedReportId(res.createdId);
      setShowDiscardConfirm(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#171717]/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={handleRequestClose}
    >
      <div
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-md border border-[#171717]/20 bg-[#FFFFFF] shadow-2xl sm:max-h-[90vh] sm:max-w-2xl sm:rounded-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E2E2] bg-[#FFFFFF] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <PenSquare className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="report-modal-title"
                className="truncate text-sm sm:text-base font-extrabold text-[#171717]"
              >
                {isEditMode ? 'Edit Laporan Warga' : 'Tulis Laporan Warga Baru'}
              </h2>
              <p className="truncate text-[11px] text-[#595959]">
                {isEditMode
                  ? 'Perubahan akan ditinjau ulang oleh moderator.'
                  : 'Setiap laporan diterbitkan dengan status Menunggu Verifikasi.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label={isEditMode ? 'Tutup jendela edit laporan' : 'Tutup jendela tulis laporan'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Accidental Data-Loss Guard Banner */}
        {showDiscardConfirm && (
          <div
            role="alertdialog"
            aria-label="Konfirmasi tutup draf laporan"
            className="flex flex-col gap-2.5 border-b border-[#E60012]/30 bg-[#FCE8EA] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="flex items-start gap-2 text-xs text-[#171717]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
              <p className="font-semibold">
                {isEditMode
                  ? 'Perubahan Anda belum disimpan. Yakin ingin menutup dan membuang perubahan ini?'
                  : 'Draf laporan Anda belum dikirim. Yakin ingin menutup dan menghapus isian ini?'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="rounded-md border border-[#171717]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#171717] hover:border-[#171717]"
              >
                Lanjut Mengedit
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="rounded-md bg-[#E60012] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B8000E]"
              >
                {isEditMode ? 'Ya, Buang Perubahan' : 'Ya, Buang Draf'}
              </button>
            </div>
          </div>
        )}

        {/* Modal Body */}
        {!currentUser ? (
          <div className="overflow-y-auto p-5 sm:p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#E60012]">
              Akun Diperlukan untuk Melapor
            </p>
            <h3 className="mt-1.5 text-lg font-extrabold text-[#171717]">
              Masuk untuk Mengirim Laporan Kondisi Lapangan
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#595959]">
              Semua orang dapat membaca laporan warga secara terbuka. Untuk mengirim laporan baru
              beserta bukti foto, silakan masuk atau gunakan akun demo warga satu klik agar riwayat
              pelaporan tetap akuntabel.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/masuk', { redirectAfterAuth: '/komunitas' });
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Masuk Akun</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/daftar');
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#171717] hover:border-[#171717] transition-colors"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Daftar Akun</span>
              </button>
            </div>
          </div>
        ) : submittedReportId ? (
          <div className="overflow-y-auto p-6 sm:p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#157A3D]/10 text-[#157A3D]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold text-[#171717]">
              {isEditMode ? 'Perubahan Laporan Tersimpan' : 'Laporan Berhasil Dikirim'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-[#595959]">
              {isEditMode ? 'Laporan Anda berstatus ' : 'Laporan Anda telah masuk ke daftar Laporan Warga dengan status '}
              <strong className="font-semibold text-[#9A6700]">Menunggu Verifikasi</strong> hingga
              ditinjau moderator.
            </p>

            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  const targetId = submittedReportId;
                  resetForm();
                  onClose();
                  navigate('/laporan-detail', { context: { focusReportId: targetId } });
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#171717] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#E60012] transition-colors"
              >
                <span>Lihat Detail Laporan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {!isEditMode && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                >
                  Tulis Laporan Lain
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#595959] hover:text-[#171717] transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              {report && report.verificationStatus !== 'pending' && (
                <div
                  role="note"
                  className="flex items-start gap-2 rounded-md border border-[#9A6700]/30 bg-[#FFF7E0] px-3.5 py-3 text-xs text-[#171717]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6700]" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Laporan ini sudah ditinjau moderator. Setelah Anda menyimpan perubahan, statusnya
                    kembali menjadi <strong className="font-semibold">Menunggu Verifikasi</strong> dan
                    catatan tinjauan lama dihapus.
                  </p>
                </div>
              )}
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-[#D92D20]/30 bg-[#FCE8EA] px-3.5 py-3 text-xs font-semibold text-[#B42318]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{submitError}</p>
                </div>
              )}
              {/* Author bar */}
              <div className="flex items-center gap-3 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5">
                <UserAvatar
                  username={currentUser.username}
                  initials={currentUser.initials}
                  color={currentUser.avatarColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#171717]">
                    {isEditMode ? 'Mengedit sebagai ' : 'Melapor sebagai '}{currentUser.displayName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-[#595959]">
                    @{currentUser.username} · Email pribadi tidak ditampilkan ke publik
                  </p>
                </div>
              </div>

              {/* Category + Area */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-rep-cat"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Kategori Laporan
                  </label>
                  <select
                    id="modal-rep-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ReportCategory)}
                    className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs sm:text-sm font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  >
                    {(Object.keys(REPORT_CATEGORY_LABELS) as ReportCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {REPORT_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-rep-area"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Kawasan Jakarta
                  </label>
                  <select
                    id="modal-rep-area"
                    value={areaTag}
                    onChange={(e) => setAreaTag(e.target.value)}
                    className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs sm:text-sm font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  >
                    {JAKARTA_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Specific Location + Date/Time */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-rep-loc"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Lokasi Spesifik / Ruas Jalan
                  </label>
                  <input
                    ref={firstInputRef}
                    id="modal-rep-loc"
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Contoh: Simpang Jl. Kebon Sirih arah Thamrin"
                    className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2 text-xs sm:text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  {errors.locationName && (
                    <p className="mt-1 text-xs font-semibold text-[#D92D20]">
                      {errors.locationName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="modal-rep-datetime"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Tanggal &amp; Waktu Kejadian
                  </label>
                  <div className="relative mt-1.5">
                    <Clock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                      aria-hidden="true"
                    />
                    <input
                      id="modal-rep-datetime"
                      type="datetime-local"
                      value={reportedAtLocal}
                      onChange={(e) => setReportedAtLocal(e.target.value)}
                      className="w-full min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] py-2 pl-9 pr-3 text-xs sm:text-sm font-mono text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  {errors.reportedAt && (
                    <p className="mt-1 text-xs font-semibold text-[#D92D20]">
                      {errors.reportedAt}
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="modal-rep-content"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Deskripsi Kondisi Lapangan
                  </label>
                  <span className="font-mono text-[11px] text-[#595959] tabular-nums">
                    {content.length}/500
                  </span>
                </div>
                <textarea
                  id="modal-rep-content"
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Jelaskan kondisi jalan, kepadatan lalu lintas, jalur alternatif yang terbuka, atau akses fasilitas publik secara objektif..."
                  className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                />
                {errors.content && (
                  <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.content}</p>
                )}
              </div>

              {/* Optional Observation Note */}
              <div>
                <label
                  htmlFor="modal-rep-note"
                  className="block text-xs font-semibold text-[#171717]"
                >
                  Catatan Observasi Tambahan (Opsional)
                </label>
                <input
                  id="modal-rep-note"
                  type="text"
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                  placeholder="Contoh: Petugas Dishub mengatur pengalihan di sisi barat simpang"
                  className="mt-1.5 w-full min-h-[40px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2 text-xs sm:text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              {/* Supporting Photo Evidence — Upload from Device OR Direct Camera */}
              <div className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/60 p-3.5 sm:p-4 space-y-3">
                <div>
                  <p className="text-xs font-bold text-[#171717]">
                    Bukti Foto Pendukung (Opsional)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#595959]">
                    Lampirkan foto kondisi lapangan untuk membantu verifikasi. Akses berkas atau
                    kamera hanya diminta setelah Anda memilih salah satu tombol di bawah.
                  </p>
                </div>

                {/* Hidden standard file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="sr-only"
                  aria-label="Pilih berkas foto dari perangkat"
                />

                {/* Two clear photo actions */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleTriggerFileUpload}
                    disabled={photoStatus === 'processing'}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[#171717]/20 bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] disabled:opacity-60 transition-colors"
                  >
                    <Upload className="h-4 w-4 text-[#E60012]" aria-hidden="true" />
                    <span>Unggah dari Perangkat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCameraError(null);
                      if (cameraState === 'active') {
                        stopCameraStream();
                      } else {
                        setShowCameraConsent((prev) => !prev);
                      }
                    }}
                    disabled={photoStatus === 'processing' || cameraState === 'requesting'}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      cameraState === 'active' || showCameraConsent
                        ? 'border-[#171717] bg-[#171717] text-white'
                        : 'border-[#171717]/20 bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                    }`}
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {cameraState === 'active'
                        ? 'Tutup Kamera'
                        : cameraState === 'requesting'
                          ? 'Menghubungkan Kamera...'
                          : 'Ambil Foto'}
                    </span>
                  </button>
                </div>

                {/* Camera Permission Explanation Step (shown before calling getUserMedia) */}
                {showCameraConsent && cameraState !== 'active' && (
                  <div
                    role="region"
                    aria-label="Penjelasan izin akses kamera"
                    className="rounded-md border border-[#171717]/20 bg-[#FFFFFF] p-3 text-xs space-y-2.5"
                  >
                    <p className="font-bold text-[#171717]">
                      Izinkan akses kamera untuk mengambil foto lapangan?
                    </p>
                    <p className="leading-relaxed text-[#595959]">
                      Kamera hanya aktif sementara untuk mengambil satu foto bukti laporan dan
                      otomatis dimatikan setelah gambar diambil atau jendela ini ditutup.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleStartCamera}
                        disabled={cameraState === 'requesting'}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#E60012] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                      >
                        {cameraState === 'requesting' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Aktifkan Kamera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCameraConsent(false)}
                        className="inline-flex min-h-[36px] items-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-1.5 text-xs font-semibold text-[#171717]"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Camera Viewfinder */}
                {cameraState === 'active' && (
                  <div className="overflow-hidden rounded-md border border-[#171717] bg-[#171717]">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="max-h-[240px] w-full object-cover"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#171717] p-3">
                      <span className="font-mono text-[11px] text-neutral-300">
                        Pratinjau kamera aktif
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={stopCameraStream}
                          className="rounded-md border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleCaptureCameraPhoto}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#E60012] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B8000E]"
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ambil Gambar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Processing indicator */}
                {photoStatus === 'processing' && (
                  <div className="flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2.5 text-xs font-medium text-[#171717]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E60012]" aria-hidden="true" />
                    <span>Memproses berkas foto...</span>
                  </div>
                )}

                {/* Error states */}
                {(photoError || cameraError) && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-[#D92D20]/30 bg-[#FCE8EA]/70 p-3 text-xs text-[#171717]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D20]"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{photoError || cameraError}</p>
                  </div>
                )}

                {/* Attached Photo Preview */}
                {photoDataUrl && photoStatus === 'ready' && (
                  <div className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#157A3D]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Foto bukti siap dilampirkan</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleTriggerFileUpload}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#171717] hover:text-[#E60012]"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>Ganti</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D92D20] hover:underline"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3 space-y-2.5">
                      <img
                        src={photoDataUrl}
                        alt="Pratinjau foto bukti laporan warga"
                        className="max-h-[220px] w-full rounded-sm border border-[#E2E2E2] object-cover"
                      />
                      <p className="truncate font-mono text-[11px] text-[#595959]">
                        {photoSourceLabel}
                      </p>
                      <input
                        type="text"
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="Keterangan singkat foto (opsional)"
                        aria-label="Keterangan foto bukti"
                        className="w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Modal Footer */}
            <div className="flex flex-col-reverse gap-2 border-t border-[#E2E2E2] bg-[#FFFFFF] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={handleRequestClose}
                className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#595959] hover:border-[#171717] hover:text-[#171717] transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={photoStatus === 'processing' || (isEditMode && !isDirty)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B8000E] disabled:opacity-60 transition-colors"
              >
                {isEditMode ? (
                  <Save className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isEditMode ? 'Simpan Perubahan' : 'Kirim Laporan'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
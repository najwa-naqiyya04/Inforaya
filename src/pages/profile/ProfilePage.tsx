import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  ImagePlus,
  Info,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Move,
  PenSquare,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ConfirmDialog, UserAvatar } from '../../components/common/CommonUi';
import { AvatarEditorModal, AvatarEditorSource } from '../../components/profile/AvatarEditorModal';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatDateId } from '../../utils/formatters';
import {
  buildPublicProfileSummary,
  computeProfileActivityStats,
  computeProfileCompleteness,
  getUserRoleLabel,
  hasProfileChanges,
} from '../../utils/profileLogic';
import { validateProfileUpdate } from '../../utils/validation';

const MAX_BIO_LENGTH = 180;

type SaveFeedback =
  | { type: 'idle' }
  | { type: 'success'; message: string }
  | { type: 'error'; message: string };

const CARD = 'rounded-2xl border border-[#E2E2E2] bg-white shadow-[0_1px_2px_rgba(23,23,23,0.04)]';

const inputClass = (hasError: boolean) =>
  `mt-1.5 w-full min-h-[44px] rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#777777] transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-[#D92D20] focus:ring-[#D92D20]/20'
      : 'border-[#D4D4D4] hover:border-[#9A9A9A] focus:border-[#171717] focus:ring-[#171717]/10'
  }`;

export function ProfilePage() {
  const {
    state,
    currentUser,
    isAdmin,
    updateProfile,
    updateProfilePhoto,
    removeProfilePhoto,
    logout,
  } = useApp();
  const { navigate } = useRouter();

  const [editName, setEditName] = useState(currentUser?.displayName ?? '');
  const [editCity, setEditCity] = useState(currentUser?.city ?? '');
  const [editBio, setEditBio] = useState(currentUser?.bio ?? '');
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback>({ type: 'idle' });
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  // Foto profil
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [editorSource, setEditorSource] = useState<AvatarEditorSource | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [confirmRemovePhotoOpen, setConfirmRemovePhotoOpen] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const syncedUsernameRef = useRef<string | null>(currentUser?.username ?? null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoMenuRef = useRef<HTMLDivElement | null>(null);

  // Sinkronkan formulir hanya saat akun yang masuk berganti, agar isian yang gagal disimpan tidak terhapus
  useEffect(() => {
    const nextUsername = currentUser?.username ?? null;
    if (nextUsername !== syncedUsernameRef.current) {
      syncedUsernameRef.current = nextUsername;
      setEditName(currentUser?.displayName ?? '');
      setEditCity(currentUser?.city ?? '');
      setEditBio(currentUser?.bio ?? '');
      setProfileErrors({});
      setSaveFeedback({ type: 'idle' });
    }
  }, [currentUser]);

  // Tutup menu foto saat klik di luar / tekan Esc
  useEffect(() => {
    if (!photoMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (photoMenuRef.current && !photoMenuRef.current.contains(e.target as Node)) {
        setPhotoMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPhotoMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [photoMenuOpen]);

  const activityStats = useMemo(
    () =>
      computeProfileActivityStats(
        currentUser,
        state.reports,
        state.savedReportIds,
        state.savedLocations
      ),
    [currentUser, state.reports, state.savedReportIds, state.savedLocations]
  );

  const publicProfile = useMemo(
    () => (currentUser ? buildPublicProfileSummary(currentUser) : null),
    [currentUser]
  );

  const completeness = useMemo(() => computeProfileCompleteness(currentUser), [currentUser]);

  const isDirty = useMemo(
    () =>
      hasProfileChanges(currentUser, {
        displayName: editName,
        city: editCity,
        bio: editBio,
      }),
    [currentUser, editName, editCity, editBio]
  );

  const clearFieldError = (field: 'displayName' | 'city' | 'bio') => {
    if (profileErrors[field]) {
      setProfileErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (saveFeedback.type !== 'idle') setSaveFeedback({ type: 'idle' });
  };

  const handleResetDraft = () => {
    if (!currentUser) return;
    setEditName(currentUser.displayName);
    setEditCity(currentUser.city);
    setEditBio(currentUser.bio);
    setProfileErrors({});
    setSaveFeedback({ type: 'idle' });
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const validation = validateProfileUpdate({
      displayName: editName,
      city: editCity,
      bio: editBio,
    });

    if (!validation.valid) {
      setProfileErrors(validation.errors);
      setSaveFeedback({
        type: 'error',
        message: 'Periksa kembali kolom yang ditandai sebelum menyimpan perubahan.',
      });
      return;
    }

    setProfileErrors({});
    setIsSaving(true);
    try {
      const result = updateProfile({ displayName: editName, city: editCity, bio: editBio });
      if (!result.ok) {
        setSaveFeedback({
          type: 'error',
          message: result.message || 'Gagal menyimpan perubahan. Isian Anda tetap dipertahankan.',
        });
      } else {
        setEditName(editName.trim());
        setEditCity(editCity.trim());
        setEditBio(editBio.trim());
        setSaveFeedback({ type: 'success', message: 'Perubahan profil berhasil disimpan.' });
      }
    } catch {
      setSaveFeedback({
        type: 'error',
        message: 'Terjadi kendala saat menyimpan. Isian Anda tetap tersimpan di formulir.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoutConfirm = () => {
    setConfirmLogoutOpen(false);
    logout();
    navigate('/beranda');
  };

  // ── Foto profil: buat / ubah / hapus ─────────────────────────────────────
  const openEditor = (source: AvatarEditorSource) => {
    setPhotoMenuOpen(false);
    setPhotoError(null);
    setEditorKey((k) => k + 1);
    setEditorSource(source);
  };

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) openEditor({ kind: 'file', file });
  };

  const handleRemovePhoto = async () => {
    setConfirmRemovePhotoOpen(false);
    setIsRemovingPhoto(true);
    setPhotoError(null);
    const result = await removeProfilePhoto();
    if (!result.ok) setPhotoError(result.message);
    setIsRemovingPhoto(false);
  };

  const renderBreadcrumb = () => (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium">
      <button
        type="button"
        onClick={() => navigate('/beranda')}
        className="text-[#595959] transition-colors hover:text-[#171717] hover:underline"
      >
        Beranda
      </button>
      <span aria-hidden="true" className="text-[#9A9A9A]">
        /
      </span>
      <span aria-current="page" className="font-semibold text-[#171717]">
        Profil
      </span>
    </nav>
  );

  // ── Belum masuk ──────────────────────────────────────────────────────────
  if (!currentUser || !publicProfile) {
    return (
      <main className="bg-[#F7F7F7] py-8 pb-20 text-[#171717] sm:py-12">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          {renderBreadcrumb()}
          <div className={`${CARD} mx-auto mt-6 max-w-xl p-8 text-center sm:p-10`}>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F3F3F3]">
              <Lock className="h-7 w-7 text-[#595959]" aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Masuk untuk Melihat Profil
            </h1>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#595959]">
              Kelola foto dan informasi akun, pantau laporan yang pernah Anda kirim, serta atur
              preferensi akun Anda.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate('/masuk', { redirectAfterAuth: '/profil' })}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#171717] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#E60012]"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => navigate('/daftar')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4D4D4] bg-white px-5 text-sm font-semibold text-[#171717] transition-colors hover:border-[#171717]"
              >
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                Daftar Akun Baru
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const roleLabel = getUserRoleLabel(currentUser.role);
  const hasPhoto = Boolean(currentUser.photoURL);
  const roleBadgeClass =
    currentUser.role === 'admin'
      ? 'bg-[#FCE8EA] text-[#B8000E]'
      : currentUser.role === 'moderator'
        ? 'bg-[#171717] text-white'
        : 'bg-[#F0F0F0] text-[#404040]';

  const stats: Array<{ label: string; value: number; icon: React.ReactNode; onClick: () => void }> = [
    {
      label: 'Laporan',
      value: activityStats.reportCount,
      icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
      onClick: () => navigate('/komunitas', { context: { communityTab: 'my_reports' } }),
    },
    {
      label: 'Tersimpan',
      value: activityStats.savedReportCount,
      icon: <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />,
      onClick: () => navigate('/komunitas', { context: { communityTab: 'saved' } }),
    },
    {
      label: 'Lokasi',
      value: activityStats.savedLocationCount,
      icon: <MapPin className="h-3.5 w-3.5" aria-hidden="true" />,
      onClick: () => navigate('/notifikasi'),
    },
  ];

  return (
    <main className="bg-[#F7F7F7] py-6 pb-20 text-[#171717] sm:py-10">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        {/* Header halaman */}
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {renderBreadcrumb()}
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              Profil Saya
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#595959]">
              Kelola foto, informasi publik, dan detail akun Anda.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4D4D4] bg-white px-4 text-sm font-semibold text-[#171717] transition-colors hover:border-[#171717]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
                Panel Moderasi
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/komunitas', { context: { openReportComposer: true } })}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E60012] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#B8000E]"
            >
              <PenSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              Tulis Laporan Baru
            </button>
          </div>
        </header>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* ═════════ Kolom kiri: kartu identitas ═════════ */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <section aria-label="Ringkasan profil" className={`${CARD} overflow-visible`}>
              {/* Sampul */}
              <div
                aria-hidden="true"
                className="h-24 rounded-t-2xl"
                style={{
                  background:
                    'linear-gradient(135deg, #171717 0%, #2E2E2E 55%, #7A0A12 100%)',
                }}
              />

              <div className="px-6 pb-6">
                {/* Avatar + tombol ubah foto */}
                <div className="-mt-14 flex justify-center">
                  <div className="relative" ref={photoMenuRef}>
                    <div className="rounded-full bg-white p-1 shadow-[0_2px_8px_rgba(23,23,23,0.18)]">
                      <div className="relative">
                        <UserAvatar
                          username={currentUser.username}
                          initials={publicProfile.initials}
                          color={publicProfile.avatarColor}
                          size="2xl"
                          shape="circle"
                        />
                        {isRemovingPhoto && (
                          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
                            <Loader2 className="h-6 w-6 animate-spin text-[#171717]" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPhotoMenuOpen((o) => !o)}
                      aria-label="Ubah foto profil"
                      aria-haspopup="menu"
                      aria-expanded={photoMenuOpen}
                      disabled={isRemovingPhoto}
                      className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#171717] text-white shadow-md transition-colors hover:bg-[#E60012] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E60012] focus-visible:ring-offset-2 disabled:opacity-60"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {photoMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Opsi foto profil"
                        className="absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 overflow-hidden rounded-xl border border-[#E2E2E2] bg-white py-1.5 shadow-xl"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setPhotoMenuOpen(false);
                            fileInputRef.current?.click();
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-[#171717] transition-colors hover:bg-[#F3F3F3]"
                        >
                          <ImagePlus className="h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                          Unggah dari perangkat
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openEditor({ kind: 'camera' })}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-[#171717] transition-colors hover:bg-[#F3F3F3]"
                        >
                          <Camera className="h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                          Ambil foto dengan kamera
                        </button>
                        {hasPhoto && (
                          <>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => openEditor({ kind: 'url', url: currentUser.photoURL! })}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-[#171717] transition-colors hover:bg-[#F3F3F3]"
                            >
                              <Move className="h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                              Atur posisi foto
                            </button>
                            <div className="my-1.5 border-t border-[#EDEDED]" />
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setPhotoMenuOpen(false);
                                setConfirmRemovePhotoOpen(true);
                              }}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-[#D92D20] transition-colors hover:bg-[#FCE8EA]"
                            >
                              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              Hapus foto
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {photoError && (
                  <p role="alert" className="mt-3 text-center text-xs font-semibold text-[#D92D20]">
                    {photoError}
                  </p>
                )}

                {/* Identitas */}
                <div className="mt-4 text-center">
                  <h2 className="break-words text-xl font-extrabold leading-snug tracking-tight">
                    {publicProfile.displayName}
                  </h2>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#595959]">
                    @{publicProfile.username}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${roleBadgeClass}`}
                    >
                      {roleLabel}
                    </span>
                    {currentUser.emailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#157A3D]/10 px-2.5 py-1 text-[11px] font-bold text-[#157A3D]">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Terverifikasi
                      </span>
                    )}
                  </div>

                  <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-sm text-[#404040]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#777777]" aria-hidden="true" />
                    {publicProfile.city}
                  </p>

                  {publicProfile.bio ? (
                    <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-[#404040]">
                      {publicProfile.bio}
                    </p>
                  ) : (
                    <p className="mx-auto mt-3 max-w-xs text-sm italic text-[#777777]">
                      Belum ada bio singkat.
                    </p>
                  )}
                </div>

                {/* Statistik */}
                <div className="mt-6 grid grid-cols-3 divide-x divide-[#EDEDED] rounded-xl border border-[#EDEDED] bg-[#FAFAFA]">
                  {stats.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={s.onClick}
                      className="group flex flex-col items-center gap-0.5 px-2 py-3.5 transition-colors first:rounded-l-xl last:rounded-r-xl hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E60012]"
                    >
                      <span className="font-mono text-xl font-extrabold tabular-nums transition-colors group-hover:text-[#E60012]">
                        {s.value}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#595959]">
                        {s.icon}
                        {s.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Kelengkapan profil */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#171717]">Kelengkapan profil</span>
                    <span className="font-mono font-bold tabular-nums text-[#171717]">
                      {completeness.percent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Kelengkapan profil"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={completeness.percent}
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EDEDED]"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        completeness.percent === 100 ? 'bg-[#157A3D]' : 'bg-[#E60012]'
                      }`}
                      style={{ width: `${completeness.percent}%` }}
                    />
                  </div>
                  {completeness.missing.length > 0 ? (
                    <p className="mt-2 text-xs leading-relaxed text-[#595959]">
                      Lengkapi: {completeness.missing.join(', ').toLowerCase()}.
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-[#157A3D]">Profil Anda sudah lengkap.</p>
                  )}
                </div>
              </div>
            </section>
          </aside>

          {/* ═════════ Kolom kanan ═════════ */}
          <div className="space-y-6 lg:col-span-8">
            {/* Informasi profil (form) */}
            <section aria-labelledby="profile-info-heading" className={CARD}>
              <div className="border-b border-[#EDEDED] px-5 py-4 sm:px-6">
                <h2 id="profile-info-heading" className="text-base font-extrabold">
                  Informasi Profil
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#595959] sm:text-[13px]">
                  Nama, domisili, dan bio akan tampil pada laporan dan komentar Anda.
                </p>
              </div>

              <form onSubmit={handleProfileSave} noValidate>
                <div className="space-y-5 px-5 py-5 sm:px-6 sm:py-6">
                  {saveFeedback.type === 'success' && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-start gap-2.5 rounded-lg border border-[#157A3D]/30 bg-[#157A3D]/[0.07] px-4 py-3 text-xs font-medium text-[#157A3D] sm:text-sm"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{saveFeedback.message}</span>
                    </div>
                  )}
                  {saveFeedback.type === 'error' && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-[#D92D20]/30 bg-[#FCE8EA] px-4 py-3 text-xs font-medium text-[#B42318] sm:text-sm"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{saveFeedback.message}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-display-name"
                        className="block text-xs font-semibold text-[#171717] sm:text-sm"
                      >
                        Nama tampilan
                      </label>
                      <input
                        id="profile-display-name"
                        name="displayName"
                        type="text"
                        autoComplete="name"
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          clearFieldError('displayName');
                        }}
                        aria-invalid={Boolean(profileErrors.displayName)}
                        aria-describedby={profileErrors.displayName ? 'profile-name-error' : undefined}
                        placeholder="Nama yang ditampilkan"
                        className={inputClass(Boolean(profileErrors.displayName))}
                      />
                      {profileErrors.displayName && (
                        <p id="profile-name-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#D92D20]">
                          {profileErrors.displayName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="profile-username"
                        className="block text-xs font-semibold text-[#171717] sm:text-sm"
                      >
                        Username
                      </label>
                      <div className="relative">
                        <input
                          id="profile-username"
                          type="text"
                          value={`@${currentUser.username}`}
                          readOnly
                          disabled
                          aria-describedby="profile-username-hint"
                          className="mt-1.5 w-full min-h-[44px] cursor-not-allowed rounded-lg border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 pr-10 font-mono text-sm text-[#595959]"
                        />
                        <Lock
                          className="pointer-events-none absolute right-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-[#9A9A9A]"
                          aria-hidden="true"
                        />
                      </div>
                      <p id="profile-username-hint" className="mt-1.5 text-xs text-[#777777]">
                        Username tidak dapat diubah.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-city"
                      className="block text-xs font-semibold text-[#171717] sm:text-sm"
                    >
                      Domisili / wilayah aktivitas
                    </label>
                    <div className="relative">
                      <MapPin
                        className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-[#9A9A9A]"
                        aria-hidden="true"
                      />
                      <input
                        id="profile-city"
                        name="city"
                        type="text"
                        autoComplete="address-level2"
                        value={editCity}
                        onChange={(e) => {
                          setEditCity(e.target.value);
                          clearFieldError('city');
                        }}
                        aria-invalid={Boolean(profileErrors.city)}
                        aria-describedby={profileErrors.city ? 'profile-city-error' : undefined}
                        placeholder="Contoh: Jakarta Pusat"
                        className={`${inputClass(Boolean(profileErrors.city))} pl-10`}
                      />
                    </div>
                    {profileErrors.city && (
                      <p id="profile-city-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#D92D20]">
                        {profileErrors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="profile-bio"
                        className="block text-xs font-semibold text-[#171717] sm:text-sm"
                      >
                        Bio singkat
                      </label>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          editBio.trim().length > MAX_BIO_LENGTH
                            ? 'font-semibold text-[#D92D20]'
                            : 'text-[#595959]'
                        }`}
                      >
                        {editBio.trim().length}/{MAX_BIO_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="profile-bio"
                      name="bio"
                      rows={3}
                      value={editBio}
                      onChange={(e) => {
                        setEditBio(e.target.value);
                        clearFieldError('bio');
                      }}
                      aria-invalid={Boolean(profileErrors.bio)}
                      aria-describedby={profileErrors.bio ? 'profile-bio-error' : undefined}
                      placeholder="Ceritakan singkat tentang wilayah atau minat Anda..."
                      className={`${inputClass(Boolean(profileErrors.bio))} resize-y leading-relaxed`}
                    />
                    {profileErrors.bio && (
                      <p id="profile-bio-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#D92D20]">
                        {profileErrors.bio}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bilah aksi */}
                <div className="flex flex-col gap-3 rounded-b-2xl border-t border-[#EDEDED] bg-[#FAFAFA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p
                    className={`inline-flex items-center gap-1.5 text-xs ${
                      isDirty ? 'font-semibold text-[#9A6700]' : 'text-[#777777]'
                    }`}
                    aria-live="polite"
                  >
                    {isDirty ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                        Ada perubahan yang belum disimpan
                      </>
                    ) : (
                      'Tidak ada perubahan'
                    )}
                  </p>

                  <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
                    {isDirty && !isSaving && (
                      <button
                        type="button"
                        onClick={handleResetDraft}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#D4D4D4] bg-white px-4 text-sm font-semibold text-[#595959] transition-colors hover:border-[#171717] hover:text-[#171717]"
                      >
                        Batalkan
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSaving || !isDirty}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#171717] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#E60012] disabled:cursor-not-allowed disabled:bg-[#171717]/40 disabled:hover:bg-[#171717]/40"
                    >
                      {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </div>
              </form>
            </section>

            {/* Detail akun (privat) */}
            <section aria-labelledby="private-account-heading" className={CARD}>
              <div className="flex items-start justify-between gap-3 border-b border-[#EDEDED] px-5 py-4 sm:px-6">
                <div>
                  <h2 id="private-account-heading" className="text-base font-extrabold">
                    Detail Akun
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#595959] sm:text-[13px]">
                    Hanya terlihat oleh Anda dan tidak ditampilkan pada laporan warga.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F0F0F0] px-2.5 py-1 text-[11px] font-bold text-[#404040]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Privat
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-x-6 gap-y-5 px-5 py-5 sm:grid-cols-2 sm:px-6 sm:py-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3F3F3] text-[#595959]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-[#595959]">Email</dt>
                    <dd className="mt-0.5 break-all text-sm font-semibold">{currentUser.email}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3F3F3] text-[#595959]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-xs font-medium text-[#595959]">Peran akun</dt>
                    <dd className="mt-0.5 text-sm font-semibold">{roleLabel}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3F3F3] text-[#595959]">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-xs font-medium text-[#595959]">Status email</dt>
                    <dd className="mt-0.5 text-sm font-semibold">
                      {currentUser.emailVerified ? (
                        <span className="inline-flex items-center gap-1.5 text-[#157A3D]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Terverifikasi
                        </span>
                      ) : (
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1.5 text-[#9A6700]">
                            <Clock className="h-4 w-4" aria-hidden="true" />
                            Belum diverifikasi
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate('/verifikasi-email')}
                            className="inline-flex items-center gap-0.5 text-[#E60012] underline underline-offset-2 hover:text-[#B8000E]"
                          >
                            Verifikasi sekarang
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3F3F3] text-[#595959]">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-xs font-medium text-[#595959]">Bergabung sejak</dt>
                    <dd className="mt-0.5 text-sm font-semibold">{formatDateId(currentUser.joinedAt)}</dd>
                  </div>
                </div>
              </dl>
            </section>

            {/* Sesi */}
            <section aria-labelledby="session-heading" className={CARD}>
              <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCE8EA] text-[#E60012]">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="session-heading" className="text-base font-extrabold">
                      Keluar dari Akun
                    </h2>
                    <p className="mt-0.5 text-xs text-[#595959] sm:text-[13px]">
                      Sesi Anda di peramban ini akan diakhiri. Anda dapat masuk kembali kapan saja.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmLogoutOpen(true)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-[#E60012] bg-white px-5 text-sm font-semibold text-[#E60012] transition-colors hover:bg-[#E60012] hover:text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Keluar
                </button>
              </div>
            </section>

            <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-[#777777]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Foto profil Anda tampil di laporan dan komentar yang Anda kirim. Anda dapat mengganti atau
              menghapusnya kapan saja.
            </p>
          </div>
        </div>
      </div>

      {/* Input file tersembunyi untuk "Unggah dari perangkat" */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        onChange={handleFileChosen}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      {editorSource && (
        <AvatarEditorModal
          key={editorKey}
          initial={editorSource}
          onClose={() => setEditorSource(null)}
          onSave={updateProfilePhoto}
        />
      )}

      <ConfirmDialog
        open={confirmRemovePhotoOpen}
        title="Hapus Foto Profil?"
        description="Foto profil Anda akan dihapus dan diganti dengan inisial nama. Anda dapat mengunggah foto baru kapan saja."
        confirmLabel="Ya, Hapus Foto"
        cancelLabel="Batal"
        onCancel={() => setConfirmRemovePhotoOpen(false)}
        onConfirm={handleRemovePhoto}
      />

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Keluar dari Akun?"
        description="Sesi Anda di peramban ini akan diakhiri. Anda dapat masuk kembali kapan saja."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        tone="primary"
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </main>
  );
}
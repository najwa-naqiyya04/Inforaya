import React, { useState } from 'react';
import {
  Archive,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  FileWarning,
  LayoutDashboard,
  MapPin,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BriefStatusLabel,
  ConfirmDialog,
  DemoNotice,
  OperationalStatusLabel,
  PageHeader,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { EDITORIAL_IMAGES, JAKARTA_AREAS } from '../../data/mockData';
import {
  BriefEditorialStatus,
  FacilityAccessStatus,
  FacilityCategory,
  FacilityOperationalStatus,
  SituationBrief,
  UserRole,
  VerificationStatus,
} from '../../types';
import {
  FACILITY_ACCESS_META,
  FACILITY_CATEGORY_LABELS,
  FACILITY_OPERATIONAL_META,
  formatDateId,
  formatTimeWib,
  REPORT_CATEGORY_LABELS,
} from '../../utils/formatters';

type AdminTab = 'overview' | 'reports' | 'briefs' | 'demonstrations' | 'facilities' | 'users';

type PendingDeleteAction =
  | { type: 'report'; id: string; label: string }
  | { type: 'brief'; id: string; label: string }
  | { type: 'demo'; id: string; label: string }
  | { type: 'facility'; id: string; label: string }
  | null;

export function AdminPage() {
  const {
    state,
    currentUser,
    isAdmin,
    moderateReport,
    deleteReport,
    updateUserRoleAndStatus,
    upsertDemonstration,
    toggleArchiveDemonstration,
    deleteDemonstration,
    upsertBrief,
    deleteBrief,
    upsertFacility,
    deleteFacility,
  } = useApp();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteAction>(null);

  // Per-report review note draft map
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Situation Brief editor state
  const [editingBriefId, setEditingBriefId] = useState<string | null>(null);
  const [briefTitle, setBriefTitle] = useState('');
  const [briefRegion, setBriefRegion] = useState('Jakarta Pusat');
  const [briefStatus, setBriefStatus] = useState<BriefEditorialStatus>('published');
  const [briefFeatured, setBriefFeatured] = useState(false);
  const [briefOverview, setBriefOverview] = useState('');
  const [briefBackground, setBriefBackground] = useState('');
  const [briefAspirationsText, setBriefAspirationsText] = useState('');
  const [briefDevelopmentsText, setBriefDevelopmentsText] = useState('');
  const [briefImpact, setBriefImpact] = useState('');
  const [briefSourcesText, setBriefSourcesText] = useState('');
  const [briefRelatedActions, setBriefRelatedActions] = useState<string[]>([]);
  const [briefError, setBriefError] = useState<string | null>(null);

  // New Demonstration form state
  const [demoTitle, setDemoTitle] = useState('');
  const [demoLoc, setDemoLoc] = useState('');
  const [demoDistrict, setDemoDistrict] = useState('Jakarta Pusat');
  const [demoCondition, setDemoCondition] = useState('');
  const [demoSource, setDemoSource] = useState('Buletin Lalu Lintas DKI (Simulasi)');
  const [demoBriefId, setDemoBriefId] = useState<string>('');
  const [demoError, setDemoError] = useState<string | null>(null);

  // New Facility form state
  const [facName, setFacName] = useState('');
  const [facCat, setFacCat] = useState<FacilityCategory>('hospital');
  const [facAddress, setFacAddress] = useState('');
  const [facOperational, setFacOperational] = useState<FacilityOperationalStatus>('operational');
  const [facAccess, setFacAccess] = useState<FacilityAccessStatus>('normal');
  const [facSource, setFacSource] = useState('Pembaruan Pengelola Kabar Raya (Simulasi)');
  const [facNote, setFacNote] = useState('');
  const [facError, setFacError] = useState<string | null>(null);

  // Strict Role-Based Access Guard
  if (!currentUser || !isAdmin) {
    return (
      <main className="bg-[#F3F3F3] py-10 sm:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-7 sm:p-10">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E2E2] pb-4">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                Khusus Administrator Kabar Raya
              </span>
              <ShieldAlert className="h-4 w-4 text-[#D92D20]" aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#171717]">
              Akses Terbatas — Panel Administrasi
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#595959]">
              {currentUser
                ? `Akun aktif (@${currentUser.username}) memiliki peran "${currentUser.role}" dan tidak memiliki izin moderasi sistem.`
                : 'Anda belum masuk dengan akun Administrator.'}{' '}
              Halaman ini hanya tersedia bagi pengelola terotorisasi.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/masuk', { redirectAfterAuth: '/admin' })}
                className="rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
              >
                Masuk dengan Akun Admin Demo
              </button>
              <button
                type="button"
                onClick={() => navigate('/beranda')}
                className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#171717] hover:border-[#171717] transition-colors"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const pendingReports = state.reports.filter((r) => r.verificationStatus === 'pending').length;
  const flaggedReports = state.reports.filter((r) => r.flaggedCount > 0).length;
  const publishedBriefCount = state.briefs.filter((b) => b.editorialStatus === 'published').length;
  const activeDemoCount = state.demonstrations.filter((d) => !d.archived).length;

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'report') {
      deleteReport(pendingDelete.id);
    } else if (pendingDelete.type === 'brief') {
      deleteBrief(pendingDelete.id);
      if (editingBriefId === pendingDelete.id) resetBriefForm();
    } else if (pendingDelete.type === 'demo') {
      deleteDemonstration(pendingDelete.id);
    } else if (pendingDelete.type === 'facility') {
      deleteFacility(pendingDelete.id);
    }
    setPendingDelete(null);
  };

  const resetBriefForm = () => {
    setEditingBriefId(null);
    setBriefTitle('');
    setBriefRegion('Jakarta Pusat');
    setBriefStatus('published');
    setBriefFeatured(false);
    setBriefOverview('');
    setBriefBackground('');
    setBriefAspirationsText('');
    setBriefDevelopmentsText('');
    setBriefImpact('');
    setBriefSourcesText('');
    setBriefRelatedActions([]);
    setBriefError(null);
  };

  const loadBriefForEdit = (brief: SituationBrief) => {
    setEditingBriefId(brief.id);
    setBriefTitle(brief.title);
    setBriefRegion(brief.region);
    setBriefStatus(brief.editorialStatus);
    setBriefFeatured(Boolean(brief.featured));
    setBriefOverview(brief.overview);
    setBriefBackground(brief.background);
    setBriefAspirationsText(brief.publicAspirations.join('\n'));
    setBriefDevelopmentsText(
      brief.latestDevelopments.map((d) => `${d.dateLabel} | ${d.summary}`).join('\n')
    );
    setBriefImpact(brief.publicImpact);
    setBriefSourcesText(
      brief.sources
        .map((s) => [s.name, s.type, s.dateLabel, s.note ?? ''].filter(Boolean).join(' | '))
        .join('\n')
    );
    setBriefRelatedActions(brief.relatedActionIds);
    setBriefError(null);
  };

  const handleSaveBrief = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      briefTitle.trim().length < 6 ||
      briefOverview.trim().length < 15 ||
      briefBackground.trim().length < 15 ||
      briefImpact.trim().length < 10
    ) {
      setBriefError(
        'Lengkapi judul (min. 6 karakter), ringkasan, latar belakang, dan dampak publik.'
      );
      return;
    }

    const aspirations = briefAspirationsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const developments = briefDevelopmentsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [datePart, ...rest] = line.split('|');
        if (rest.length === 0) {
          return { dateLabel: 'Pembaruan Terbaru', summary: datePart.trim() };
        }
        return { dateLabel: datePart.trim(), summary: rest.join('|').trim() };
      });

    const sources = briefSourcesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        return {
          name: parts[0] || 'Rujukan Redaksi Kabar Raya (Simulasi)',
          type: parts[1] || 'Kurasi Editorial',
          dateLabel: parts[2] || '8 Des 2026',
          note: parts[3] || undefined,
        };
      });

    const existing = editingBriefId ? state.briefs.find((b) => b.id === editingBriefId) : undefined;
    const nowIso = new Date().toISOString();
    const slug = briefTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    upsertBrief({
      id: editingBriefId ?? undefined,
      slug: existing?.slug ?? (slug || `ringkasan-${Date.now()}`),
      title: briefTitle.trim(),
      region: briefRegion.trim() || 'Jakarta Pusat',
      overview: briefOverview.trim(),
      background: briefBackground.trim(),
      publicAspirations:
        aspirations.length > 0
          ? aspirations
          : ['Penyampaian aspirasi publik secara tertib di ruang terbuka (simulasi).'],
      latestDevelopments:
        developments.length > 0
          ? developments
          : [{ dateLabel: '8 Des 2026 · Simulasi', summary: briefOverview.trim() }],
      publicImpact: briefImpact.trim(),
      relatedActionIds: briefRelatedActions,
      sources:
        sources.length > 0
          ? sources
          : [
              {
                name: 'Kurasi Editorial Kabar Raya (Simulasi)',
                type: 'Ringkasan Internal',
                dateLabel: '8 Des 2026',
              },
            ],
      publishedAt: existing?.publishedAt ?? nowIso,
      updatedAt: nowIso,
      editorialStatus: briefStatus,
      featured: briefFeatured,
      coverImage: existing?.coverImage ?? EDITORIAL_IMAGES.heroJakarta,
      coverCaption: existing?.coverCaption ?? 'Dokumentasi ilustratif kawasan terkait (simulasi).',
    });

    resetBriefForm();
  };

  const handleCreateDemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      demoTitle.trim().length < 5 ||
      demoLoc.trim().length < 4 ||
      demoCondition.trim().length < 10
    ) {
      setDemoError('Lengkapi judul, lokasi, dan ringkasan kondisi (minimal 10 karakter).');
      return;
    }
    upsertDemonstration({
      title: demoTitle.trim(),
      locationName: demoLoc.trim(),
      district: demoDistrict,
      coordinates: {
        lat: -6.188 + (Math.random() - 0.5) * 0.02,
        lng: 106.822 + (Math.random() - 0.5) * 0.02,
      },
      impactRadiusMeters: 500,
      dateLabel: 'Selasa, 8 Desember 2026 (Simulasi)',
      timeWindow: '11.00 – 16.00 WIB',
      reportedCondition: demoCondition.trim(),
      affectedRoads: [demoLoc.trim()],
      sourceName: demoSource.trim() || 'Kurasi Admin (Simulasi)',
      sourceType: 'Lembaga Resmi',
      verificationStatus: 'verified',
      lastUpdatedAt: new Date().toISOString(),
      severity: 'medium',
      notes: 'Entri simulasi ditambahkan melalui Panel Admin Kabar Raya.',
      relatedBriefId: demoBriefId || undefined,
      archived: false,
    });
    setDemoTitle('');
    setDemoLoc('');
    setDemoCondition('');
    setDemoBriefId('');
    setDemoError(null);
  };

  const handleCreateFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (facName.trim().length < 4 || facAddress.trim().length < 6) {
      setFacError('Nama fasilitas dan alamat lengkap wajib diisi.');
      return;
    }
    upsertFacility({
      name: facName.trim(),
      category: facCat,
      address: facAddress.trim(),
      district: 'Jakarta Pusat',
      coordinates: {
        lat: -6.195 + (Math.random() - 0.5) * 0.02,
        lng: 106.825 + (Math.random() - 0.5) * 0.02,
      },
      operationalStatus: facOperational,
      accessStatus: facAccess,
      accessNote: facNote.trim() || 'Akses layanan terpantau melalui data simulasi admin.',
      operatingHours: '07.00 – 21.00 WIB',
      alternativeEntrance: 'Pintu masuk utama / jalur samping',
      sourceName: facSource.trim() || 'Pembaruan Pengelola Kabar Raya (Simulasi)',
      lastUpdatedAt: new Date().toISOString(),
      nearAreaTag: JAKARTA_AREAS[2],
    });
    setFacName('');
    setFacAddress('');
    setFacNote('');
    setFacError(null);
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'reports', label: `Moderasi Laporan (${state.reports.length})`, icon: FileWarning },
    { id: 'briefs', label: `Ringkasan Situasi (${state.briefs.length})`, icon: BookOpen },
    { id: 'demonstrations', label: `Info Aksi (${state.demonstrations.length})`, icon: MapPin },
    { id: 'facilities', label: `Fasilitas (${state.facilities.length})`, icon: Building2 },
    { id: 'users', label: `Pengguna (${state.accounts.length})`, icon: Users },
  ];

  const kpiCards = [
    {
      label: 'Laporan Warga',
      value: state.reports.length,
      note: `${pendingReports} menunggu verifikasi · ${flaggedReports} diadukan`,
      onClick: () => setTab('reports'),
    },
    {
      label: 'Ringkasan Situasi',
      value: state.briefs.length,
      note: `${publishedBriefCount} terbit · ${state.briefs.length - publishedBriefCount} draf/arsip`,
      onClick: () => setTab('briefs'),
    },
    {
      label: 'Titik Aksi Publik',
      value: activeDemoCount,
      note: `${state.demonstrations.length - activeDemoCount} diarsipkan`,
      onClick: () => setTab('demonstrations'),
    },
    {
      label: 'Fasilitas Publik',
      value: state.facilities.length,
      note: `${state.facilities.filter((f) => f.operationalStatus === 'operational').length} beroperasi normal`,
      onClick: () => setTab('facilities'),
    },
  ];

  return (
    <main className="bg-[#F3F3F3] py-8 pb-24 sm:py-10">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[{ label: 'Beranda', to: '/beranda' }, { label: 'Panel Admin' }]}
          backTo="/beranda"
          backLabel="Kembali ke Aplikasi"
          eyebrow={`Moderasi & Kurasi · @${currentUser.username}`}
          title="Panel Administrasi Kabar Raya"
          description="Kelola moderasi laporan warga beserta catatan tinjauan, terbitkan ringkasan situasi, perbarui titik aksi, dan atur status operasional serta akses fasilitas publik."
          actions={
            <button
              type="button"
              onClick={() => navigate('/ringkasan')}
              className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
            >
              Lihat Ringkasan Situasi
            </button>
          }
        />

        <DemoNotice text="Panel Admin Simulasi — seluruh perubahan moderasi, ringkasan situasi, titik aksi, dan fasilitas langsung diperbarui pada sesi browser lokal Anda." />

        {/* Admin Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Menu administrasi Kabar Raya"
          className="flex flex-wrap gap-1 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-2"
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#E60012] text-[#171717]'
                    : 'border-transparent text-[#595959] hover:text-[#171717]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? 'text-[#E60012]' : 'text-[#777777]'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpiCards.map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.onClick}
                  className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 text-left hover:border-[#171717] transition-colors"
                >
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-mono text-3xl font-extrabold text-[#171717] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-xs text-[#595959]">{stat.note}</p>
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="border-b border-[#E2E2E2] px-6 py-4">
                <h2 className="text-base font-bold text-[#171717]">Antrean Moderasi Prioritas</h2>
                <p className="mt-0.5 text-xs text-[#595959]">
                  Laporan yang masih berstatus Menunggu Verifikasi atau menerima pengaduan warga.
                </p>
              </div>
              <div className="divide-y divide-[#E2E2E2] px-6">
                {state.reports
                  .filter((r) => r.verificationStatus === 'pending' || r.flaggedCount > 0)
                  .map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-[#171717]">
                          @{rep.author.username} · {rep.locationName}
                          {rep.flaggedCount > 0 && (
                            <span className="ml-2 text-[#D92D20]">
                              ({rep.flaggedCount} pengaduan)
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-sm text-[#404040]">{rep.content}</p>
                      </div>
                      <div className="flex flex-wrap shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            moderateReport(
                              rep.id,
                              'verified',
                              'Diverifikasi melalui antrean prioritas oleh pengelola.'
                            )
                          }
                          className="rounded-md bg-[#157A3D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#116432] transition-colors"
                        >
                          Verifikasi
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            moderateReport(
                              rep.id,
                              'rejected',
                              'Ditolak karena belum memenuhi kecukupan bukti lapangan.'
                            )
                          }
                          className="rounded-md border border-[#D92D20]/40 bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#D92D20] hover:bg-[#D92D20] hover:text-white transition-colors"
                        >
                          Tolak
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            moderateReport(
                              rep.id,
                              'expired',
                              'Ditandai kedaluwarsa karena kondisi lapangan telah berubah.'
                            )
                          }
                          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                        >
                          Kedaluwarsa
                        </button>
                      </div>
                    </div>
                  ))}
                {state.reports.filter(
                  (r) => r.verificationStatus === 'pending' || r.flaggedCount > 0
                ).length === 0 && (
                  <p className="py-8 text-center text-xs text-[#595959]">
                    Seluruh laporan telah dimoderasi. Tidak ada antrean tertunda.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: REPORT MODERATION */}
        {tab === 'reports' && (
          <section className="space-y-4">
            {state.reports.map((rep) => {
              const draftNote = reviewNotes[rep.id] ?? rep.reviewNote ?? '';
              return (
                <article
                  key={rep.id}
                  className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-bold text-[#171717]">{rep.author.displayName}</span>
                      <span className="ml-1.5 font-mono text-[11px] text-[#595959]">
                        @{rep.author.username} · {REPORT_CATEGORY_LABELS[rep.category]} ·{' '}
                        {formatTimeWib(rep.createdAt)}
                      </span>
                    </div>
                    <VerificationLabel status={rep.verificationStatus} />
                  </div>

                  <p className="mt-1.5 font-mono text-xs font-semibold text-[#E60012]">
                    {rep.locationName} ({rep.areaTag})
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#171717]">{rep.content}</p>
                  {rep.evidenceNote && (
                    <p className="mt-2 text-xs text-[#595959]">
                      <strong className="font-semibold text-[#171717]">Bukti pelapor:</strong>{' '}
                      {rep.evidenceNote}
                    </p>
                  )}

                  {rep.flaggedCount > 0 && (
                    <p className="mt-2.5 rounded-md border border-[#D92D20]/30 bg-[#FEF3F2] px-3.5 py-2 text-xs font-semibold text-[#D92D20]">
                      Pengaduan warga ({rep.flaggedCount}): {rep.flagReasons.join('; ')}
                    </p>
                  )}

                  {/* Review Outcome Note Input */}
                  <div className="mt-4">
                    <label
                      htmlFor={`review-note-${rep.id}`}
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Catatan Hasil Tinjauan (Tampil di Detail Laporan)
                    </label>
                    <input
                      id={`review-note-${rep.id}`}
                      type="text"
                      value={draftNote}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder="Mis. Terkonfirmasi silang dengan laporan petugas dan warga sekitar."
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E2E2] pt-3.5">
                    {(['verified', 'pending', 'rejected', 'expired'] as VerificationStatus[]).map(
                      (status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => moderateReport(rep.id, status, draftNote)}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                            rep.verificationStatus === status
                              ? 'bg-[#171717] text-white'
                              : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                          }`}
                        >
                          {status === 'verified'
                            ? 'Set Terverifikasi'
                            : status === 'pending'
                              ? 'Set Menunggu'
                              : status === 'rejected'
                                ? 'Set Ditolak'
                                : 'Set Kedaluwarsa'}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        navigate('/laporan-detail', { context: { focusReportId: rep.id } })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                    >
                      <span>Detail</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'report',
                          id: rep.id,
                          label: `laporan dari @${rep.author.username} di ${rep.locationName}`,
                        })
                      }
                      className="ml-auto inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-[#D92D20] hover:bg-[#FEF3F2] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* TAB 3: SITUATION BRIEFS MANAGEMENT */}
        {tab === 'briefs' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] px-5 py-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  {editingBriefId ? 'Sunting Ringkasan Situasi' : 'Buat Ringkasan Situasi Baru'}
                </h2>
                {editingBriefId && (
                  <button
                    type="button"
                    onClick={resetBriefForm}
                    className="text-xs font-semibold text-[#595959] hover:text-[#171717]"
                  >
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveBrief} className="space-y-3.5 p-5">
                <div>
                  <label htmlFor="adm-brief-title" className="block text-xs font-semibold text-[#171717]">
                    Judul Ringkasan Situasi
                  </label>
                  <input
                    id="adm-brief-title"
                    type="text"
                    value={briefTitle}
                    onChange={(e) => setBriefTitle(e.target.value)}
                    placeholder="Mis. Konteks Aksi & Rekayasa Lalu Lintas Koridor Merdeka"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="adm-brief-region" className="block text-xs font-semibold text-[#171717]">
                      Wilayah
                    </label>
                    <input
                      id="adm-brief-region"
                      type="text"
                      value={briefRegion}
                      onChange={(e) => setBriefRegion(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-brief-status" className="block text-xs font-semibold text-[#171717]">
                      Status Redaksi
                    </label>
                    <select
                      id="adm-brief-status"
                      value={briefStatus}
                      onChange={(e) => setBriefStatus(e.target.value as BriefEditorialStatus)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-semibold text-[#171717]"
                    >
                      <option value="published">Terbit</option>
                      <option value="draft">Draf</option>
                      <option value="archived">Diarsipkan</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[#171717]">
                  <input
                    type="checkbox"
                    checked={briefFeatured}
                    onChange={(e) => setBriefFeatured(e.target.checked)}
                    className="rounded border-[#E2E2E2]"
                  />
                  <span>Tampilkan sebagai Ringkasan Utama di halaman Ringkasan Situasi</span>
                </label>

                <div>
                  <label htmlFor="adm-brief-overview" className="block text-xs font-semibold text-[#171717]">
                    Ringkasan Singkat (Overview)
                  </label>
                  <textarea
                    id="adm-brief-overview"
                    rows={2}
                    value={briefOverview}
                    onChange={(e) => setBriefOverview(e.target.value)}
                    placeholder="Inti situasi secara netral dalam 1–2 kalimat..."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="adm-brief-bg" className="block text-xs font-semibold text-[#171717]">
                    Latar Belakang (Background)
                  </label>
                  <textarea
                    id="adm-brief-bg"
                    rows={3}
                    value={briefBackground}
                    onChange={(e) => setBriefBackground(e.target.value)}
                    placeholder="Konteks kebijakan atau peristiwa pemicu secara faktual..."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="adm-brief-asp" className="block text-xs font-semibold text-[#171717]">
                    Aspirasi Publik (1 poin per baris)
                  </label>
                  <textarea
                    id="adm-brief-asp"
                    rows={2}
                    value={briefAspirationsText}
                    onChange={(e) => setBriefAspirationsText(e.target.value)}
                    placeholder="Poin aspirasi pertama&#10;Poin aspirasi kedua"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="adm-brief-dev" className="block text-xs font-semibold text-[#171717]">
                    Perkembangan Terbaru (Format: Tanggal | Ringkasan per baris)
                  </label>
                  <textarea
                    id="adm-brief-dev"
                    rows={2}
                    value={briefDevelopmentsText}
                    onChange={(e) => setBriefDevelopmentsText(e.target.value)}
                    placeholder="8 Des 2026 · 09.30 WIB | Rekayasa arus mulai diberlakukan."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="adm-brief-impact" className="block text-xs font-semibold text-[#171717]">
                    Dampak Publik &amp; Mobilitas
                  </label>
                  <textarea
                    id="adm-brief-impact"
                    rows={2}
                    value={briefImpact}
                    onChange={(e) => setBriefImpact(e.target.value)}
                    placeholder="Dampak terhadap akses jalan, angkutan umum, dan fasilitas..."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="adm-brief-src" className="block text-xs font-semibold text-[#171717]">
                    Sumber &amp; Referensi (Nama | Jenis | Tanggal | Catatan per baris)
                  </label>
                  <textarea
                    id="adm-brief-src"
                    rows={2}
                    value={briefSourcesText}
                    onChange={(e) => setBriefSourcesText(e.target.value)}
                    placeholder="Dishub DKI Jakarta (Simulasi) | Lembaga Resmi | 8 Des 2026 | Skema pengalihan"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#171717]">Tautkan Aksi Publik Terkait</p>
                  <div className="mt-1.5 space-y-1.5 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-3">
                    {state.demonstrations.map((demo) => {
                      const checked = briefRelatedActions.includes(demo.id);
                      return (
                        <label key={demo.id} className="flex items-start gap-2 text-xs text-[#171717]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setBriefRelatedActions((prev) => [...prev, demo.id]);
                              } else {
                                setBriefRelatedActions((prev) =>
                                  prev.filter((id) => id !== demo.id)
                                );
                              }
                            }}
                            className="mt-0.5 rounded border-[#E2E2E2]"
                          />
                          <span>
                            {demo.locationName} ({demo.district})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {briefError && <p className="text-xs font-semibold text-[#D92D20]">{briefError}</p>}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {editingBriefId ? 'Simpan Perubahan Ringkasan' : 'Terbitkan Ringkasan Situasi'}
                  </span>
                </button>
              </form>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {state.briefs.map((brief) => (
                <article
                  key={brief.id}
                  className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#E60012]">
                      {brief.region} · Terbit {formatDateId(brief.publishedAt)}
                    </span>
                    <BriefStatusLabel status={brief.editorialStatus} />
                  </div>

                  <h3 className="mt-1.5 text-base font-bold text-[#171717]">{brief.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#595959]">{brief.overview}</p>
                  <p className="mt-2 font-mono text-[11px] text-[#595959] tabular-nums">
                    {brief.sources.length} sumber · {brief.relatedActionIds.length} aksi tertaut ·
                    Diperbarui {formatTimeWib(brief.updatedAt)}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E2E2] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => loadBriefForEdit(brief)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sunting</span>
                    </button>

                    {(['published', 'draft', 'archived'] as BriefEditorialStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          upsertBrief({
                            ...brief,
                            editorialStatus: st,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                          brief.editorialStatus === st
                            ? 'bg-[#171717] text-white'
                            : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                        }`}
                      >
                        {st === 'published' ? 'Terbitkan' : st === 'draft' ? 'Draf' : 'Arsipkan'}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        navigate('/ringkasan-detail', { context: { focusBriefId: brief.id } })
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#E60012] hover:underline px-2 py-1.5"
                    >
                      <span>Buka</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'brief',
                          id: brief.id,
                          label: `ringkasan "${brief.title}"`,
                        })
                      }
                      className="ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-semibold text-[#D92D20] hover:bg-[#FEF3F2] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </div>
        )}

        {/* TAB 4: DEMONSTRATION MANAGEMENT */}
        {tab === 'demonstrations' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:col-span-5">
              <div className="border-b border-[#E2E2E2] px-5 py-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Tambah Informasi Aksi Baru
                </h2>
              </div>
              <form onSubmit={handleCreateDemo} className="space-y-3.5 p-5">
                <div>
                  <label
                    htmlFor="adm-demo-title"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Judul Informasi
                  </label>
                  <input
                    id="adm-demo-title"
                    type="text"
                    value={demoTitle}
                    onChange={(e) => setDemoTitle(e.target.value)}
                    placeholder="Mis. Penyampaian Aspirasi di Kawasan Gambir"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="adm-demo-loc"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Lokasi / Ruas Jalan
                  </label>
                  <input
                    id="adm-demo-loc"
                    type="text"
                    value={demoLoc}
                    onChange={(e) => setDemoLoc(e.target.value)}
                    placeholder="Mis. Jl. Medan Merdeka Timur"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="adm-demo-dist"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Wilayah
                    </label>
                    <input
                      id="adm-demo-dist"
                      type="text"
                      value={demoDistrict}
                      onChange={(e) => setDemoDistrict(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="adm-demo-src"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Sumber Informasi
                    </label>
                    <input
                      id="adm-demo-src"
                      type="text"
                      value={demoSource}
                      onChange={(e) => setDemoSource(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="adm-demo-brief"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Tautkan Ringkasan Situasi (Opsional)
                  </label>
                  <select
                    id="adm-demo-brief"
                    value={demoBriefId}
                    onChange={(e) => setDemoBriefId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-medium text-[#171717]"
                  >
                    <option value="">Belum ditautkan</option>
                    {state.briefs.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="adm-demo-cond"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Kondisi Dilaporkan
                  </label>
                  <textarea
                    id="adm-demo-cond"
                    rows={3}
                    value={demoCondition}
                    onChange={(e) => setDemoCondition(e.target.value)}
                    placeholder="Ringkas dampak lalu lintas dan pengalihan arus..."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                {demoError && <p className="text-xs font-semibold text-[#D92D20]">{demoError}</p>}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambahkan ke Peta Situasi</span>
                </button>
              </form>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {state.demonstrations.map((demo) => (
                <div
                  key={demo.id}
                  className={`rounded-md border border-[#E2E2E2] p-5 ${
                    demo.archived ? 'bg-[#F3F3F3]/70' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#E60012]">
                        {demo.district}
                      </span>
                      {demo.archived && (
                        <span className="font-mono text-xs font-semibold text-[#595959]">
                          · Diarsipkan
                        </span>
                      )}
                    </div>
                    <VerificationLabel status={demo.verificationStatus} compact />
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-[#171717]">{demo.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#595959]">
                    {demo.reportedCondition}
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#E2E2E2] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        upsertDemonstration({
                          ...demo,
                          verificationStatus:
                            demo.verificationStatus === 'verified' ? 'pending' : 'verified',
                          lastUpdatedAt: new Date().toISOString(),
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                    >
                      {demo.verificationStatus === 'verified' ? (
                        <Clock className="h-3.5 w-3.5 text-[#9A6700]" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#157A3D]" aria-hidden="true" />
                      )}
                      <span>
                        {demo.verificationStatus === 'verified'
                          ? 'Set Menunggu'
                          : 'Verifikasi Titik'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleArchiveDemonstration(demo.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#595959] hover:border-[#171717] hover:text-[#171717] transition-colors"
                    >
                      {demo.archived ? (
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{demo.archived ? 'Pulihkan' : 'Arsipkan'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'demo',
                          id: demo.id,
                          label: demo.title,
                        })
                      }
                      className="ml-auto inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-semibold text-[#D92D20] hover:bg-[#FEF3F2] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* TAB 5: PUBLIC FACILITIES MANAGEMENT */}
        {tab === 'facilities' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:col-span-5">
              <div className="border-b border-[#E2E2E2] px-5 py-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Tambah Fasilitas Publik Baru
                </h2>
              </div>
              <form onSubmit={handleCreateFacility} className="space-y-3.5 p-5">
                <div>
                  <label
                    htmlFor="adm-fac-name"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Nama Fasilitas
                  </label>
                  <input
                    id="adm-fac-name"
                    type="text"
                    value={facName}
                    onChange={(e) => setFacName(e.target.value)}
                    placeholder="Mis. RS Budi Kemuliaan"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adm-fac-cat"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Kategori
                  </label>
                  <select
                    id="adm-fac-cat"
                    value={facCat}
                    onChange={(e) => setFacCat(e.target.value as FacilityCategory)}
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs font-semibold text-[#171717]"
                  >
                    {(Object.keys(FACILITY_CATEGORY_LABELS) as FacilityCategory[]).map((c) => (
                      <option key={c} value={c}>
                        {FACILITY_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="adm-fac-op"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Status Operasional
                    </label>
                    <select
                      id="adm-fac-op"
                      value={facOperational}
                      onChange={(e) =>
                        setFacOperational(e.target.value as FacilityOperationalStatus)
                      }
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-semibold text-[#171717]"
                    >
                      {(
                        Object.keys(FACILITY_OPERATIONAL_META) as FacilityOperationalStatus[]
                      ).map((st) => (
                        <option key={st} value={st}>
                          {FACILITY_OPERATIONAL_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="adm-fac-access"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Status Akses Fisik
                    </label>
                    <select
                      id="adm-fac-access"
                      value={facAccess}
                      onChange={(e) => setFacAccess(e.target.value as FacilityAccessStatus)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-semibold text-[#171717]"
                    >
                      <option value="normal">Akses Normal</option>
                      <option value="limited">Akses Terbatas</option>
                      <option value="diverted">Rute Dialihkan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="adm-fac-addr"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Alamat Lengkap
                  </label>
                  <input
                    id="adm-fac-addr"
                    type="text"
                    value={facAddress}
                    onChange={(e) => setFacAddress(e.target.value)}
                    placeholder="Jl. Budi Kemuliaan No. 25, Jakarta Pusat"
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adm-fac-src"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Sumber Data
                  </label>
                  <input
                    id="adm-fac-src"
                    type="text"
                    value={facSource}
                    onChange={(e) => setFacSource(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adm-fac-note"
                    className="block text-xs font-semibold text-[#171717]"
                  >
                    Catatan Keterjangkauan
                  </label>
                  <textarea
                    id="adm-fac-note"
                    rows={2}
                    value={facNote}
                    onChange={(e) => setFacNote(e.target.value)}
                    placeholder="Informasi pintu masuk dan kondisi sekitar..."
                    className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                {facError && <p className="text-xs font-semibold text-[#D92D20]">{facError}</p>}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Simpan Fasilitas Publik</span>
                </button>
              </form>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {state.facilities.map((fac) => (
                <div
                  key={fac.id}
                  className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] font-semibold text-[#595959]">
                      {FACILITY_CATEGORY_LABELS[fac.category]} · {fac.district}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <OperationalStatusLabel status={fac.operationalStatus} />
                      <span
                        className={`font-semibold ${FACILITY_ACCESS_META[fac.accessStatus].textClass}`}
                      >
                        {FACILITY_ACCESS_META[fac.accessStatus].label}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-[#171717]">{fac.name}</h3>
                  <p className="mt-0.5 text-xs text-[#595959]">
                    {fac.address} · Sumber: {fac.sourceName}
                  </p>

                  {/* Separate Operational vs Physical Access Controls */}
                  <div className="mt-3.5 space-y-2.5 border-t border-[#E2E2E2] pt-3 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="w-24 shrink-0 font-semibold text-[#595959]">Operasional:</span>
                      {(
                        ['operational', 'limited', 'closed', 'unknown'] as FacilityOperationalStatus[]
                      ).map((op) => (
                        <button
                          key={op}
                          type="button"
                          onClick={() =>
                            upsertFacility({
                              ...fac,
                              operationalStatus: op,
                              lastUpdatedAt: new Date().toISOString(),
                            })
                          }
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            fac.operationalStatus === op
                              ? 'bg-[#171717] text-white'
                              : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                          }`}
                        >
                          {FACILITY_OPERATIONAL_META[op].label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="w-24 shrink-0 font-semibold text-[#595959]">Akses Fisik:</span>
                      {(['normal', 'limited', 'diverted'] as FacilityAccessStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            upsertFacility({
                              ...fac,
                              accessStatus: st,
                              lastUpdatedAt: new Date().toISOString(),
                            })
                          }
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            fac.accessStatus === st
                              ? 'bg-[#171717] text-white'
                              : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                          }`}
                        >
                          {FACILITY_ACCESS_META[st].label}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            type: 'facility',
                            id: fac.id,
                            label: fac.name,
                          })
                        }
                        className="ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold text-[#D92D20] hover:bg-[#FEF3F2] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* TAB 6: USER MANAGEMENT */}
        {tab === 'users' && (
          <section className="overflow-x-auto rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
            <table className="min-w-full divide-y divide-[#E2E2E2] text-left text-xs">
              <thead className="bg-[#F3F3F3] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                <tr>
                  <th className="px-5 py-3.5">Pengguna</th>
                  <th className="px-5 py-3.5">Username</th>
                  <th className="px-5 py-3.5">Peran</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2E2]">
                {state.accounts.map((acc) => {
                  const isSelf = acc.id === currentUser.id;
                  return (
                    <tr key={acc.id} className="hover:bg-[#F3F3F3]/60">
                      <td className="px-5 py-4 font-bold text-[#171717]">
                        {acc.displayName}
                        {isSelf && (
                          <span className="ml-1.5 font-mono text-[11px] font-semibold text-[#E60012]">
                            (Anda)
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-[#595959]">@{acc.username}</td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`Ubah peran ${acc.displayName}`}
                          disabled={isSelf}
                          value={acc.role}
                          onChange={(e) =>
                            updateUserRoleAndStatus(acc.id, { role: e.target.value as UserRole })
                          }
                          className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-2.5 py-1.5 text-xs font-semibold text-[#171717] disabled:opacity-50"
                        >
                          <option value="citizen">Warga</option>
                          <option value="moderator">Moderator</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`font-semibold ${
                            acc.status === 'active' ? 'text-[#157A3D]' : 'text-[#D92D20]'
                          }`}
                        >
                          {acc.status === 'active' ? 'Aktif' : 'Dinonaktifkan'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            updateUserRoleAndStatus(acc.id, {
                              status: acc.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-1.5 font-semibold text-[#171717] hover:border-[#171717] disabled:opacity-40 transition-colors"
                        >
                          {acc.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Konfirmasi Penghapusan Data"
        description={
          pendingDelete
            ? `Apakah Anda yakin ingin menghapus ${pendingDelete.label}? Tindakan ini akan langsung memperbarui tampilan data simulasi.`
            : ''
        }
        confirmLabel="Ya, Hapus Data"
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
}

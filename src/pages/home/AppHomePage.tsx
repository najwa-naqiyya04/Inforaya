import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Clock,
  FileText,
  Info,
  Map as MapIcon,
  MapPin,
  MessageSquareText,
  Route as RouteIcon,
  SlidersHorizontal,
  ThumbsUp,
  TrainFront,
  Trash2,
} from 'lucide-react';
import {
  OperationalStatusLabel,
  SectionKicker,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { LocationOnboarding } from '../../components/location/LocationOnboarding';
import { LocationPickerModal } from '../../components/location/LocationPickerModal';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { filterSituationBriefs } from '../../utils/civicLogic';
import {
  FACILITY_ACCESS_META,
  formatDateId,
  formatTimeWib,
  REPORT_CATEGORY_LABELS,
} from '../../utils/formatters';
import {
  buildAreaImpactSnapshot,
  formatDistanceKm,
  getAreaSummary,
} from '../../utils/locationLogic';

export function AppHomePage() {
  const { navigate } = useRouter();
  const { state, currentUser, clearLocationSelection } = useApp();

  const [pickerOpen, setPickerOpen] = useState(false);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const locPref = state.locationPreference;
  const showOnboarding = locPref.mode === 'unset' && !isAutostart;

  const activeDemos = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  const summary = useMemo(
    () =>
      getAreaSummary(
        locPref,
        activeDemos,
        state.reports,
        state.facilities
      ),
    [locPref, activeDemos, state.reports, state.facilities]
  );

  const impact = useMemo(() => buildAreaImpactSnapshot(summary), [summary]);
  const publishedBriefs = useMemo(() => filterSituationBriefs(state.briefs), [state.briefs]);

  const latestUpdateIso =
    locPref.updatedAt ??
    activeDemos[0]?.lastUpdatedAt ??
    '2026-12-08T11:05:00+07:00';

  const activeAreaTitle = summary.isFilteredByLocation
    ? locPref.areaLabel ?? 'Wilayah Pilihan'
    : 'Semua Wilayah · DKI Jakarta';

  const quickEntries = [
    {
      title: 'Peta Situasi',
      desc: 'Titik aksi, ruas jalan & rute',
      to: '/peta' as const,
      icon: MapIcon,
    },
    {
      title: 'Ringkasan Situasi',
      desc: 'Konteks terkurasi & sumber',
      to: '/ringkasan' as const,
      icon: BookOpen,
    },
    {
      title: 'Laporan Warga',
      desc: currentUser ? 'Pantau & kirim laporan' : 'Baca laporan lapangan',
      to: '/komunitas' as const,
      icon: MessageSquareText,
    },
    {
      title: 'Rute & Fasilitas',
      desc: 'Jalur alternatif & layanan publik',
      to: '/rute' as const,
      icon: RouteIcon,
    },
  ];

  return (
    <main className="min-h-screen bg-[#F3F3F3] py-6 pb-24 sm:py-8">
      <div className="mx-auto max-w-[1280px] space-y-7 px-4 sm:px-6 lg:px-8">
        {showOnboarding ? (
          <>
            <LocationOnboarding />

            <section aria-label="Akses langsung layanan" className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] pb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#595959]">
                  Atau Langsung Buka Layanan
                </h2>
                <span className="font-mono text-[11px] font-medium text-[#777777]">
                  Akses Terbuka
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {quickEntries.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.title}
                      type="button"
                      onClick={() => navigate(act.to)}
                      className="group flex flex-col items-start gap-2.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:gap-3.5 text-left transition-colors hover:border-[#171717]"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F3F3F3] text-[#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight text-[#171717] group-hover:text-[#E60012] transition-colors">
                          {act.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-snug text-[#595959]">{act.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* 1. CLEAN LOCATION MASTHEAD */}
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 sm:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#E60012]">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {locPref.mode === 'geolocation'
                          ? 'Lokasi Terdeteksi (Simulasi)'
                          : locPref.mode === 'manual'
                            ? 'Wilayah Pilihan'
                            : 'Ikhtisar Wilayah'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#595959] tabular-nums">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatTimeWib(latestUpdateIso)}
                    </span>
                  </div>

                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#171717] sm:text-3xl">
                    {activeAreaTitle}
                  </h1>

                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#595959]">
                    {locPref.city && (
                      <span className="font-semibold text-[#171717]">{locPref.city} ·</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Info className="h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                      Data simulasi prototipe — bukan pemantauan waktu nyata.
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/peta')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#E60012] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap"
                  >
                    <MapIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Buka Peta Situasi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors whitespace-nowrap"
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span>Ubah Wilayah</span>
                  </button>

                  {summary.isFilteredByLocation && (
                    <button
                      type="button"
                      onClick={clearLocationSelection}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#595959] hover:border-[#D92D20] hover:text-[#D92D20] transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Concise Numeric Overview Strip */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E2E2E2] pt-5 sm:grid-cols-4">
                <div>
                  <p className="text-xs font-medium text-[#595959]">Aksi Terpantau</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#171717] tabular-nums">
                    {summary.demonstrations.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#595959]">Ringkasan Situasi</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#171717] tabular-nums">
                    {publishedBriefs.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#595959]">Ruas Dilaporkan</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#171717] tabular-nums">
                    {impact.affectedRoads.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#595959]">Laporan Warga</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#171717] tabular-nums">
                    {summary.reports.length}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. RECENT CIVIC ACTIONS & RELEVANT SITUATION BRIEFS */}
            <section aria-labelledby="actions-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left 7 cols: Active Civic Actions */}
              <div className="space-y-4 lg:col-span-7">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <SectionKicker tone="red">Situasi Terkini</SectionKicker>
                    <h2
                      id="actions-heading"
                      className="mt-1 text-xl font-extrabold tracking-tight text-[#171717]"
                    >
                      Aksi Publik &amp; Kondisi Sekitar
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/peta')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] hover:text-[#E60012]"
                  >
                    <span>Lihat di Peta</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {summary.isFilteredByLocation &&
                summary.demonstrations.length === 0 &&
                summary.reports.length === 0 ? (
                  <div
                    data-testid="empty-area-state"
                    className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6"
                  >
                    <h3 className="text-base font-extrabold text-[#171717]">
                      Belum ada laporan terverifikasi untuk wilayah ini saat ini.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#595959]">
                      Ketiadaan laporan bukan berarti tidak ada kegiatan atau gangguan di lapangan.
                      Pantau peta wilayah sekitar atau kirim laporan jika Anda melihat perubahan
                      kondisi.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => navigate('/peta')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
                      >
                        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lihat Peta Jakarta</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717]"
                      >
                        <span>Pilih Wilayah Lain</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/komunitas', { context: { openReportComposer: true } })
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E60012] px-4 py-2 text-xs font-bold text-[#E60012] hover:bg-[#E60012] hover:text-white transition-colors"
                      >
                        <span>Kirim Laporan Warga</span>
                      </button>
                    </div>
                  </div>
                ) : summary.demonstrations.length > 0 ? (
                  <div className="divide-y divide-[#E2E2E2] rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
                    {summary.demonstrations.map((demo) => (
                      <article key={demo.id} className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#595959] tabular-nums">
                            {demo.district} · {demo.timeWindow}
                          </span>
                          <VerificationLabel status={demo.verificationStatus} compact />
                        </div>

                        <h3 className="mt-2 text-base font-extrabold text-[#171717]">
                          {demo.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#595959] line-clamp-2">
                          {demo.reportedCondition}
                        </p>
                        <p className="mt-2 text-xs text-[#777777] tabular-nums">
                          Sumber: <span className="font-semibold text-[#404040]">{demo.sourceName}</span>{' '}
                          · Diperbarui {formatTimeWib(demo.lastUpdatedAt)}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate('/situasi', { context: { focusSituationId: demo.id } })
                            }
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Detail Aksi</span>
                          </button>
                          {demo.relatedBriefId && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate('/ringkasan-detail', {
                                  context: { focusBriefId: demo.relatedBriefId },
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors"
                            >
                              <BookOpen className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
                              <span>Baca Ringkasan</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              navigate('/peta', { context: { focusDemoId: demo.id } })
                            }
                            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-[#595959] hover:text-[#171717] transition-colors"
                          >
                            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Peta</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 text-sm text-[#595959]">
                    Belum ada titik aksi terverifikasi tercatat dekat area ini. Periksa Ringkasan
                    Situasi di samping atau buka peta lengkap.
                  </div>
                )}
              </div>

              {/* Right 5 cols: Relevant Situation Brief Previews */}
              <aside className="space-y-4 lg:col-span-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <SectionKicker tone="muted">Konteks Terkurasi</SectionKicker>
                    <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#171717]">
                      Ringkasan Situasi
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/ringkasan')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#E60012] hover:text-[#171717]"
                  >
                    <span>Semua Ringkasan</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="divide-y divide-[#E2E2E2] rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
                  {publishedBriefs.slice(0, 3).map((brief) => (
                    <button
                      key={brief.id}
                      type="button"
                      onClick={() =>
                        navigate('/ringkasan-detail', {
                          context: { focusBriefId: brief.id },
                        })
                      }
                      className="group block w-full p-5 text-left transition-colors hover:bg-[#F3F3F3]/60"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#595959]">
                        <span className="font-semibold text-[#171717]">{brief.region}</span>
                        <span className="tabular-nums">{formatDateId(brief.updatedAt)}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold leading-snug text-[#171717] group-hover:text-[#E60012] transition-colors">
                        {brief.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#595959] line-clamp-2">
                        {brief.overview}
                      </p>
                      <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#171717] group-hover:text-[#E60012]">
                        <span>Baca konteks &amp; sumber</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              </aside>
            </section>

            {/* 3. PUBLIC ACCESS UPDATES & COMMUNITY REPORTS */}
            <section
              aria-labelledby="access-updates-heading"
              data-testid="potential-impact-section"
              className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
              {/* Left 7 cols: Affected Roads, Transit & Public Facilities */}
              <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E2E2] px-5 py-4">
                  <div>
                    <SectionKicker tone="muted">Akses Publik &amp; Mobilitas</SectionKicker>
                    <h2
                      id="access-updates-heading"
                      className="mt-0.5 text-lg font-extrabold text-[#171717]"
                    >
                      Dampak Jalan, Transit &amp; Fasilitas
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/rute')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#171717] hover:border-[#171717]"
                    >
                      <RouteIcon className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
                      <span>Rute Alternatif</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/fasilitas')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#171717] hover:border-[#171717]"
                    >
                      <Building2 className="h-3.5 w-3.5 text-[#157A3D]" aria-hidden="true" />
                      <span>Fasilitas Publik</span>
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#E2E2E2] p-5 space-y-5">
                  {/* Affected Roads */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-[#171717]">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-[#D92D20]" aria-hidden="true" />
                        <span>Ruas Jalan Dilaporkan Terdampak</span>
                      </span>
                      <span className="font-mono text-[#595959] tabular-nums">
                        {impact.affectedRoads.length} ruas
                      </span>
                    </div>
                    {impact.affectedRoads.length > 0 ? (
                      <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs text-[#404040]">
                        {impact.affectedRoads.slice(0, 6).map((road) => (
                          <li key={road} className="flex items-start gap-2">
                            <span className="text-[#777777]">—</span>
                            <span>{road}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#595959]">
                        Belum ada penutupan ruas jalan spesifik yang dilaporkan untuk wilayah ini.
                      </p>
                    )}
                  </div>

                  {/* Public Transit */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#171717]">
                      <span className="inline-flex items-center gap-1.5">
                        <TrainFront className="h-4 w-4 text-[#171717]" aria-hidden="true" />
                        <span>Catatan Transportasi Umum</span>
                      </span>
                      <span className="font-mono text-[#595959] tabular-nums">
                        {impact.transitImpacts.length} catatan
                      </span>
                    </div>
                    {impact.transitImpacts.length > 0 ? (
                      <ul className="mt-2.5 space-y-2.5 text-xs">
                        {impact.transitImpacts.slice(0, 2).map((item, idx) => (
                          <li key={`${item.title}-${idx}`} className="space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#171717]">{item.title}</span>
                              <span
                                className={`shrink-0 font-semibold ${
                                  item.verified ? 'text-[#157A3D]' : 'text-[#9A6700]'
                                }`}
                              >
                                {item.verified ? 'Terverifikasi' : 'Laporan Warga'}
                              </span>
                            </div>
                            <p className="leading-relaxed text-[#595959]">{item.detail}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#595959]">
                        Belum ada catatan gangguan MRT/KRL/TransJakarta khusus untuk wilayah ini.
                      </p>
                    )}
                  </div>

                  {/* Highlighted Facilities (Separated Operational vs Physical Access) */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#171717]">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-[#157A3D]" aria-hidden="true" />
                        <span>Status Fasilitas Sekitar</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('/fasilitas')}
                        className="text-xs font-semibold text-[#E60012] hover:text-[#171717]"
                      >
                        Direktori Lengkap →
                      </button>
                    </div>
                    <ul className="mt-3 divide-y divide-[#E2E2E2]">
                      {summary.facilities.slice(0, 3).map(({ facility, distanceKm }) => (
                        <li
                          key={facility.id}
                          className="flex flex-col gap-1.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                navigate('/fasilitas', {
                                  context: { facilityQuery: facility.name },
                                })
                              }
                              className="text-left text-xs sm:text-sm font-bold text-[#171717] hover:text-[#E60012] transition-colors"
                            >
                              {facility.name}
                            </button>
                            <p className="text-[11px] text-[#595959]">
                              {distanceKm !== null ? `${formatDistanceKm(distanceKm)} · ` : ''}
                              {facility.district}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
                            <OperationalStatusLabel status={facility.operationalStatus} />
                            <span
                              className={`font-semibold ${FACILITY_ACCESS_META[facility.accessStatus].textClass}`}
                            >
                              {FACILITY_ACCESS_META[facility.accessStatus].label}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Right 5 cols: Recent Community Reports */}
              <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2E2E2] px-5 py-4">
                  <div>
                    <SectionKicker tone="muted">Partisipasi Warga</SectionKicker>
                    <h2 className="mt-0.5 text-lg font-extrabold text-[#171717]">
                      Laporan Warga Terbaru
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/komunitas', { context: { openReportComposer: true } })
                    }
                    className="rounded-md bg-[#E60012] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap"
                  >
                    + Kirim Laporan
                  </button>
                </div>

                {summary.reports.length === 0 ? (
                  <p className="p-5 text-xs leading-relaxed text-[#595959]">
                    Belum ada laporan warga terbaru untuk wilayah ini.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E2E2E2] px-5">
                    {summary.reports.slice(0, 4).map((rep) => (
                      <button
                        key={rep.id}
                        type="button"
                        onClick={() =>
                          navigate('/laporan-detail', {
                            context: { focusReportId: rep.id },
                          })
                        }
                        className="group block w-full py-4 text-left transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#595959]">
                            {REPORT_CATEGORY_LABELS[rep.category]}
                          </span>
                          <VerificationLabel status={rep.verificationStatus} compact />
                        </div>
                        <p className="mt-1 text-sm font-bold text-[#171717] group-hover:text-[#E60012] transition-colors">
                          {rep.locationName}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#595959]">
                          {rep.content}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#777777]">
                          <span className="tabular-nums">{formatTimeWib(rep.createdAt)}</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#157A3D] tabular-nums">
                            <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                            {rep.confirmedByUsernames.length} konfirmasi
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="border-t border-[#E2E2E2] px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => navigate('/komunitas')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] hover:text-[#E60012]"
                  >
                    <span>Lihat Semua Laporan Warga</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* 4. SITUATION MAP PREVIEW */}
            <section
              aria-labelledby="map-preview-heading"
              className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <SectionKicker tone="muted">Peta Interaktif</SectionKicker>
                  <h2
                    id="map-preview-heading"
                    className="mt-0.5 text-xl font-extrabold tracking-tight text-[#171717]"
                  >
                    Pratinjau Peta Situasi Jakarta
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/peta')}
                  className="inline-flex items-center gap-2 rounded-md bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
                >
                  <span>Buka Peta Situasi Penuh</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <JakartaLeafletMap
                demonstrations={activeDemos}
                reports={state.reports}
                facilities={state.facilities}
                focusCoordinates={locPref.approxCoordinates}
                heightClass="h-[320px] sm:h-[360px]"
                legendMode="default"
                onSelectDemonstration={(demo) =>
                  navigate('/peta', { context: { focusDemoId: demo.id } })
                }
                onSelectFacility={(fac) =>
                  navigate('/fasilitas', { context: { facilityQuery: fac.name } })
                }
                onSelectReport={(rep) =>
                  navigate('/laporan-detail', { context: { focusReportId: rep.id } })
                }
              />
            </section>
          </>
        )}
      </div>

      <LocationPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </main>
  );
}

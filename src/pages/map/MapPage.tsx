import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  FileText,
  List,
  MapPin,
  MessageSquareText,
  Route,
  Search,
  X,
} from 'lucide-react';
import {
  OperationalStatusLabel,
  PageHeader,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { INITIAL_ALTERNATIVE_ROUTES } from '../../data/mockData';
import { CommunityReport, Demonstration, PublicFacility, VerificationStatus } from '../../types';
import {
  FACILITY_ACCESS_META,
  FACILITY_CATEGORY_LABELS,
  formatTimeWib,
  REPORT_CATEGORY_LABELS,
} from '../../utils/formatters';

type SelectedEntity =
  | { type: 'demo'; item: Demonstration }
  | { type: 'report'; item: CommunityReport }
  | { type: 'facility'; item: PublicFacility }
  | null;

type PanelTab = 'detail' | 'list';

export function MapPage() {
  const { state, currentUser, addSavedLocation } = useApp();
  const { navigate, routeContext, clearRouteContext } = useRouter();

  const activeDemos = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  const [showDemos, setShowDemos] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showRoutes, setShowRoutes] = useState(false);
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<SelectedEntity>(() =>
    activeDemos[0] ? { type: 'demo', item: activeDemos[0] } : null
  );
  const [panelTab, setPanelTab] = useState<PanelTab>('detail');
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  useEffect(() => {
    if (!routeContext) return;
    if (routeContext.focusDemoId) {
      const target = activeDemos.find((d) => d.id === routeContext.focusDemoId);
      if (target) {
        setSelected({ type: 'demo', item: target });
        setPanelTab('detail');
        setMobileSheetExpanded(true);
      }
      clearRouteContext();
    } else if (routeContext.focusArea) {
      setSearchQuery(routeContext.focusArea);
      setPanelTab('list');
      clearRouteContext();
    }
  }, [routeContext, activeDemos, clearRouteContext]);

  const filteredDemos = useMemo(() => {
    if (!showDemos) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeDemos.filter((d) => {
      if (statusFilter !== 'all' && d.verificationStatus !== statusFilter) return false;
      if (!q) return true;
      return `${d.title} ${d.locationName} ${d.district} ${d.affectedRoads.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [activeDemos, showDemos, statusFilter, searchQuery]);

  const filteredReports = useMemo(() => {
    if (!showReports) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.reports.filter((r) => {
      if (statusFilter !== 'all' && r.verificationStatus !== statusFilter) return false;
      if (!q) return true;
      return `${r.locationName} ${r.areaTag} ${r.content}`.toLowerCase().includes(q);
    });
  }, [state.reports, showReports, statusFilter, searchQuery]);

  const filteredFacilities = useMemo(() => {
    if (!showFacilities) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.facilities.filter((f) => {
      if (!q) return true;
      return `${f.name} ${f.address} ${f.district}`.toLowerCase().includes(q);
    });
  }, [state.facilities, showFacilities, searchQuery]);

  const overlayRoutes = useMemo(
    () => (showRoutes ? INITIAL_ALTERNATIVE_ROUTES.filter((r) => r.recommended) : []),
    [showRoutes]
  );

  const totalListedCount = filteredDemos.length + filteredReports.length + filteredFacilities.length;
  const focusCoords = selected
    ? selected.item.coordinates
    : state.locationPreference.approxCoordinates ?? null;

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    !showDemos ||
    !showReports ||
    !showFacilities ||
    showRoutes;

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setShowDemos(true);
    setShowReports(true);
    setShowFacilities(true);
    setShowRoutes(false);
  };

  const handleSelectEntity = (entity: SelectedEntity) => {
    setSelected(entity);
    setPanelTab('detail');
    setMobileSheetExpanded(true);
  };

  const handleSaveAreaFromMap = (label: string, areaTag: string) => {
    if (!currentUser) {
      navigate('/masuk', { redirectAfterAuth: '/notifikasi' });
      return;
    }
    addSavedLocation({
      label,
      areaTag,
      addressNote: 'Disimpan dari Peta Situasi Kabar Raya',
    });
  };

  const renderDetailContent = (compactMobile = false) => {
    if (!selected) {
      return (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#F3F3F3] text-[#171717]">
            <MapPin className="h-5 w-5 text-[#E60012]" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-base font-extrabold text-[#171717]">Belum Ada Lokasi Dipilih</h3>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#595959]">
            Pilih penanda pada peta atau buka tab Daftar Titik untuk meninjau detail situasi,
            ringkasan konteks, dan rute alternatif.
          </p>
          <button
            type="button"
            onClick={() => setPanelTab('list')}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Buka Daftar Titik ({totalListedCount})</span>
          </button>
        </div>
      );
    }

    if (selected.type === 'demo') {
      const demo = selected.item;
      const linkedBrief = demo.relatedBriefId
        ? state.briefs.find((b) => b.id === demo.relatedBriefId && b.editorialStatus === 'published')
        : null;

      return (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E60012]">
                Titik Aksi Publik
              </span>
              <VerificationLabel status={demo.verificationStatus} compact />
            </div>

            <h2 className="text-lg font-extrabold leading-snug text-[#171717]">{demo.title}</h2>

            <p className="flex items-start gap-1.5 text-xs font-semibold text-[#171717]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E60012]" aria-hidden="true" />
              <span>
                {demo.locationName} · {demo.district}
              </span>
            </p>
            <p className="text-xs text-[#595959] tabular-nums">
              {demo.dateLabel} · {demo.timeWindow}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#404040]">{demo.reportedCondition}</p>

          {!compactMobile && (
            <>
              <div className="border-t border-[#E2E2E2] pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  Ruas Jalan Dilaporkan Terdampak
                </p>
                <ul className="mt-2 space-y-1 text-xs text-[#171717]">
                  {demo.affectedRoads.map((road) => (
                    <li key={road} className="flex items-start gap-2">
                      <span className="text-[#777777]">—</span>
                      <span>{road}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#E2E2E2] pt-4 text-xs">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  Sumber &amp; Pembaruan
                </p>
                <p className="mt-1.5 font-bold text-[#171717]">
                  {demo.sourceName} ({demo.sourceType})
                </p>
                <p className="mt-0.5 font-mono text-[#595959] tabular-nums">
                  Diperbarui: {formatTimeWib(demo.lastUpdatedAt)}
                </p>
                <p className="mt-2 leading-relaxed text-[#595959]">{demo.notes}</p>
              </div>

              <div className="space-y-2 border-t border-[#E2E2E2] pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  Langkah Lanjutan
                </p>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/situasi', {
                      context: { focusSituationId: demo.id },
                    })
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Buka Detail Aksi &amp; Dampak</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                {linkedBrief && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/ringkasan-detail', {
                        context: { focusBriefId: linkedBrief.id },
                      })
                    }
                    className="flex w-full items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-xs font-bold text-[#171717] hover:border-[#171717] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <BookOpen className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
                      <span className="truncate">Baca Ringkasan Situasi Terkait</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    navigate('/rute', {
                      context: { avoidArea: demo.locationName },
                    })
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#333333] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Route className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
                    <span>Bandingkan Rute Alternatif</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/fasilitas', {
                        context: { facilityQuery: demo.district.split(' ')[0] },
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Fasilitas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveAreaFromMap(
                        demo.locationName,
                        demo.locationName.includes('Patung Kuda')
                          ? 'Medan Merdeka & Patung Kuda'
                          : demo.locationName.includes('DPR')
                            ? 'Senayan & Gedung DPR/MPR'
                            : 'Bundaran HI & Thamrin'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171717] hover:border-[#E60012] hover:text-[#E60012] transition-colors"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Simpan Area</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    if (selected.type === 'report') {
      const report = selected.item;
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                {REPORT_CATEGORY_LABELS[report.category]}
              </span>
              <VerificationLabel status={report.verificationStatus} compact />
            </div>

            <h2 className="text-lg font-extrabold leading-snug text-[#171717]">
              {report.locationName}
            </h2>
            <p className="text-xs text-[#595959] tabular-nums">
              Laporan Warga · @{report.author.username} · {formatTimeWib(report.createdAt)}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#404040]">{report.content}</p>

          {!compactMobile && (
            <>
              <div className="border-t border-[#E2E2E2] pt-3 text-xs text-[#595959]">
                <span className="font-semibold text-[#171717] tabular-nums">
                  {report.confirmedByUsernames.length} konfirmasi warga
                </span>{' '}
                · {report.comments.length} komentar
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate('/laporan-detail', {
                    context: { focusReportId: report.id },
                  })
                }
                className="flex w-full items-center justify-between gap-2 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Buka Detail Laporan</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      );
    }

    const facility = selected.item;
    const accessMeta = FACILITY_ACCESS_META[facility.accessStatus];
    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
            {FACILITY_CATEGORY_LABELS[facility.category]}
          </span>
          <h2 className="text-lg font-extrabold leading-snug text-[#171717]">{facility.name}</h2>
          <p className="text-xs text-[#595959]">
            {facility.address} · {facility.district}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-3 text-xs">
          <div>
            <p className="text-[11px] text-[#595959]">Operasional</p>
            <div className="mt-1">
              <OperationalStatusLabel status={facility.operationalStatus} />
            </div>
          </div>
          <div>
            <p className="text-[11px] text-[#595959]">Akses Fisik Jalan</p>
            <p className={`mt-1 font-semibold ${accessMeta.textClass}`}>{accessMeta.label}</p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#404040]">{facility.accessNote}</p>

        {!compactMobile && (
          <>
            <div className="space-y-1.5 border-t border-[#E2E2E2] pt-3 text-xs text-[#404040]">
              <p>
                <strong className="text-[#171717]">Pintu alternatif:</strong>{' '}
                {facility.alternativeEntrance}
              </p>
              <p>
                <strong className="text-[#171717]">Jam layanan:</strong> {facility.operatingHours}
              </p>
              <p className="text-[#595959] tabular-nums">
                Sumber: {facility.sourceName} · {formatTimeWib(facility.lastUpdatedAt)}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/fasilitas', {
                  context: { facilityQuery: facility.name },
                })
              }
              className="flex w-full items-center justify-between gap-2 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Buka Direktori Fasilitas</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    );
  };

  const renderListContent = () => {
    if (totalListedCount === 0) {
      return (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-bold text-[#171717]">Tidak ada titik ditemukan</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#595959]">
            Hapus kata pencarian atau aktifkan kembali lapisan peta di atas.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-md bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
            >
              Reset Filter Peta
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="divide-y divide-[#E2E2E2]">
        {filteredDemos.map((demo) => {
          const active = selected?.type === 'demo' && selected.item.id === demo.id;
          return (
            <button
              key={demo.id}
              type="button"
              onClick={() => handleSelectEntity({ type: 'demo', item: demo })}
              className={`block w-full p-4 text-left transition-colors ${
                active ? 'bg-[#F3F3F3]' : 'bg-[#FFFFFF] hover:bg-[#F3F3F3]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E60012]">
                  Titik Aksi
                </span>
                <VerificationLabel status={demo.verificationStatus} compact />
              </div>
              <p className="mt-1 text-sm font-bold text-[#171717]">{demo.locationName}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#595959]">
                {demo.reportedCondition}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[#777777] tabular-nums">
                {demo.timeWindow} · {demo.sourceName}
              </p>
            </button>
          );
        })}

        {filteredReports.map((rep) => {
          const active = selected?.type === 'report' && selected.item.id === rep.id;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => handleSelectEntity({ type: 'report', item: rep })}
              className={`block w-full p-4 text-left transition-colors ${
                active ? 'bg-[#F3F3F3]' : 'bg-[#FFFFFF] hover:bg-[#F3F3F3]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  {REPORT_CATEGORY_LABELS[rep.category]}
                </span>
                <VerificationLabel status={rep.verificationStatus} compact />
              </div>
              <p className="mt-1 text-sm font-bold text-[#171717]">{rep.locationName}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#595959]">
                {rep.content}
              </p>
              <p className="mt-1.5 text-[11px] text-[#777777] tabular-nums">
                @{rep.author.username} · {formatTimeWib(rep.createdAt)}
              </p>
            </button>
          );
        })}

        {filteredFacilities.map((fac) => {
          const active = selected?.type === 'facility' && selected.item.id === fac.id;
          const accessMeta = FACILITY_ACCESS_META[fac.accessStatus];
          return (
            <button
              key={fac.id}
              type="button"
              onClick={() => handleSelectEntity({ type: 'facility', item: fac })}
              className={`block w-full p-4 text-left transition-colors ${
                active ? 'bg-[#F3F3F3]' : 'bg-[#FFFFFF] hover:bg-[#F3F3F3]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                  {FACILITY_CATEGORY_LABELS[fac.category]}
                </span>
                <span className={`text-[11px] font-semibold ${accessMeta.textClass}`}>
                  {accessMeta.label}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#171717]">{fac.name}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#595959]">
                {fac.accessNote}
              </p>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <main className="bg-[#F3F3F3] py-5 pb-24 sm:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[{ label: 'Beranda', to: '/beranda' }, { label: 'Peta Situasi' }]}
          eyebrow="Pengalaman Utama · Peta Spasial Jakarta"
          title="Peta Situasi"
          description="Pantau titik aksi publik, lapisan jalan terdampak, fasilitas publik, dan jalur rute alternatif secara terpadu."
          metaNote="Data simulasi prototipe — bukan pemantauan lalu lintas waktu nyata."
          actions={
            <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center">
              <button
                type="button"
                onClick={() => navigate('/rute')}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0 sm:text-sm"
              >
                <Route className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Rute Alternatif</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/fasilitas')}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors whitespace-nowrap shrink-0 sm:text-sm"
              >
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Fasilitas Publik</span>
              </button>
            </div>
          }
        />

        {/* Compact Search & Layer Filter Bar */}
        <section
          aria-label="Pencarian dan lapisan peta"
          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4"
        >
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
            <div className="relative lg:col-span-4">
              <label htmlFor="map-search" className="sr-only">
                Cari ruas jalan, lokasi aksi, atau fasilitas
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
                aria-hidden="true"
              />
              <input
                id="map-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kawasan, jalan, atau fasilitas..."
                className="w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] py-2 pl-10 pr-3.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
              <button
                type="button"
                onClick={() => setShowDemos((v) => !v)}
                aria-pressed={showDemos}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showDemos
                    ? 'bg-[#171717] text-white'
                    : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717]'
                }`}
              >
                Titik Aksi ({filteredDemos.length})
              </button>

              <button
                type="button"
                onClick={() => setShowReports((v) => !v)}
                aria-pressed={showReports}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showReports
                    ? 'bg-[#171717] text-white'
                    : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717]'
                }`}
              >
                Laporan ({filteredReports.length})
              </button>

              <button
                type="button"
                onClick={() => setShowFacilities((v) => !v)}
                aria-pressed={showFacilities}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showFacilities
                    ? 'bg-[#171717] text-white'
                    : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717]'
                }`}
              >
                Fasilitas ({filteredFacilities.length})
              </button>

              <button
                type="button"
                onClick={() => setShowRoutes((v) => !v)}
                aria-pressed={showRoutes}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showRoutes
                    ? 'bg-[#E60012] text-white'
                    : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717]'
                }`}
              >
                <Route className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lapisan Rute</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
              <label htmlFor="map-status" className="text-xs font-semibold text-[#595959]">
                Status:
              </label>
              <select
                id="map-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | 'all')}
                className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="verified">Terverifikasi</option>
                <option value="pending">Menunggu Verifikasi</option>
                <option value="rejected">Ditolak</option>
                <option value="expired">Kedaluwarsa</option>
              </select>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-xs font-semibold text-[#E60012] hover:bg-[#FCE8EA]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Map-Dominant Split Workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <JakartaLeafletMap
              demonstrations={filteredDemos}
              reports={filteredReports}
              facilities={filteredFacilities}
              routes={overlayRoutes}
              selectedRouteId={overlayRoutes[0]?.id ?? null}
              selectedId={selected?.item.id ?? null}
              focusCoordinates={focusCoords}
              heightClass="h-[360px] sm:h-[460px] lg:h-[620px]"
              legendMode={showRoutes ? 'routes' : 'default'}
              onSelectDemonstration={(item) => handleSelectEntity({ type: 'demo', item })}
              onSelectReport={(item) => handleSelectEntity({ type: 'report', item })}
              onSelectFacility={(item) => handleSelectEntity({ type: 'facility', item })}
            />
          </div>

          {/* Desktop Side Inspector Panel */}
          <aside
            aria-label="Panel informasi peta"
            className="hidden lg:flex lg:col-span-4 lg:h-[676px] lg:flex-col overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]"
          >
            <div className="shrink-0 border-b border-[#E2E2E2] bg-[#F3F3F3]">
              <div role="tablist" aria-label="Mode panel peta" className="grid grid-cols-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={panelTab === 'detail'}
                  onClick={() => setPanelTab('detail')}
                  className={`inline-flex items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-bold transition-colors ${
                    panelTab === 'detail'
                      ? 'border-[#E60012] bg-[#FFFFFF] text-[#171717]'
                      : 'border-transparent text-[#595959] hover:text-[#171717]'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Detail Titik</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={panelTab === 'list'}
                  onClick={() => setPanelTab('list')}
                  className={`inline-flex items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-bold transition-colors ${
                    panelTab === 'list'
                      ? 'border-[#E60012] bg-[#FFFFFF] text-[#171717]'
                      : 'border-transparent text-[#595959] hover:text-[#171717]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Daftar ({totalListedCount})</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {panelTab === 'detail' ? (
                <div className="p-5">
                  {selected && (
                    <button
                      type="button"
                      onClick={() => setPanelTab('list')}
                      className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#595959] hover:text-[#171717]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lihat semua titik ({totalListedCount})</span>
                    </button>
                  )}
                  {renderDetailContent(false)}
                </div>
              ) : (
                renderListContent()
              )}
            </div>
          </aside>

          {/* Mobile Expandable Bottom Sheet */}
          <section
            aria-label="Panel informasi peta mobile"
            className="lg:hidden overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]"
          >
            <div className="border-b border-[#E2E2E2] bg-[#F3F3F3] px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="grid flex-1 grid-cols-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setPanelTab('detail')}
                    className={`px-3 py-2 text-xs font-bold transition-colors ${
                      panelTab === 'detail' ? 'bg-[#171717] text-white' : 'text-[#595959]'
                    }`}
                  >
                    Detail Titik
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPanelTab('list');
                      setMobileSheetExpanded(true);
                    }}
                    className={`px-3 py-2 text-xs font-bold transition-colors ${
                      panelTab === 'list' ? 'bg-[#171717] text-white' : 'text-[#595959]'
                    }`}
                  >
                    Daftar ({totalListedCount})
                  </button>
                </div>

                {panelTab === 'detail' && selected && (
                  <button
                    type="button"
                    onClick={() => setMobileSheetExpanded((v) => !v)}
                    aria-expanded={mobileSheetExpanded}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171717] shrink-0"
                  >
                    <span>{mobileSheetExpanded ? 'Ringkas' : 'Detail'}</span>
                    {mobileSheetExpanded ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="p-5">
              {panelTab === 'detail' ? (
                <>
                  {renderDetailContent(!mobileSheetExpanded)}
                  {selected && !mobileSheetExpanded && (
                    <button
                      type="button"
                      onClick={() => setMobileSheetExpanded(true)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
                    >
                      <span>Lihat Detail &amp; Langkah Lanjutan</span>
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : (
                <div className="-m-5 max-h-[440px] overflow-y-auto">{renderListContent()}</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

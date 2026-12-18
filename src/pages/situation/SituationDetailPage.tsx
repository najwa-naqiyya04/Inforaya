import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Building2,
  Clock,
  Info,
  Map as MapIcon,
  MessageSquareText,
  Navigation,
  Route as RouteIcon,
  ShieldCheck,
  ThumbsUp,
  TrainFront,
  Users,
} from 'lucide-react';
import {
  OperationalStatusLabel,
  PageHeader,
  SectionKicker,
  UserAvatar,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import {
  FACILITY_ACCESS_META,
  FACILITY_CATEGORY_LABELS,
  formatDateId,
  formatTimeWib,
  REPORT_CATEGORY_LABELS,
} from '../../utils/formatters';
import {
  formatDistanceKm,
  getNearbyFacilitiesForDemo,
  getRelatedReportsForDemo,
} from '../../utils/locationLogic';

function inferAreaTag(locationName: string): string {
  const lower = locationName.toLowerCase();
  if (lower.includes('patung kuda') || lower.includes('merdeka')) {
    return 'Medan Merdeka & Patung Kuda';
  }
  if (lower.includes('dpr') || lower.includes('senayan') || lower.includes('gatot subroto')) {
    return 'Senayan & Gedung DPR/MPR';
  }
  return 'Bundaran HI & Thamrin';
}

export function SituationDetailPage() {
  const { state, currentUser, addSavedLocation } = useApp();
  const { navigate, routeContext, clearRouteContext } = useRouter();

  const visibleDemos = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const fromUrl = new URLSearchParams(window.location.search).get('id');
      if (fromUrl && state.demonstrations.some((d) => d.id === fromUrl)) {
        return fromUrl;
      }
    }
    return visibleDemos[0]?.id ?? state.demonstrations[0]?.id ?? '';
  });

  useEffect(() => {
    const incomingId = routeContext?.focusSituationId ?? routeContext?.focusDemoId;
    if (incomingId && state.demonstrations.some((d) => d.id === incomingId)) {
      setSelectedId(incomingId);
      clearRouteContext();
    }
  }, [routeContext, state.demonstrations, clearRouteContext]);

  const situation = useMemo(
    () =>
      state.demonstrations.find((d) => d.id === selectedId) ??
      visibleDemos[0] ??
      state.demonstrations[0] ??
      null,
    [state.demonstrations, visibleDemos, selectedId]
  );

  const relatedBrief = useMemo(() => {
    if (!situation) return null;
    if (situation.relatedBriefId) {
      const direct = state.briefs.find(
        (b) => b.id === situation.relatedBriefId && b.editorialStatus === 'published'
      );
      if (direct) return direct;
    }
    return (
      state.briefs.find(
        (b) => b.editorialStatus === 'published' && b.relatedActionIds.includes(situation.id)
      ) ?? null
    );
  }, [situation, state.briefs]);

  const relatedReports = useMemo(
    () => (situation ? getRelatedReportsForDemo(situation, state.reports) : []),
    [situation, state.reports]
  );

  const nearbyFacilities = useMemo(
    () => (situation ? getNearbyFacilitiesForDemo(situation, state.facilities, 6) : []),
    [situation, state.facilities]
  );

  const handleSaveAlert = () => {
    if (!situation) return;
    if (!currentUser) {
      navigate('/masuk', { redirectAfterAuth: '/notifikasi' });
      return;
    }
    addSavedLocation({
      label: `Pantauan: ${situation.locationName}`,
      areaTag: inferAreaTag(situation.locationName),
      addressNote: `Disimpan dari Detail Aksi (${situation.district})`,
    });
  };

  if (!situation) {
    return (
      <main className="bg-[#F3F3F3] py-8 pb-20">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
          <PageHeader
            breadcrumbs={[
              { label: 'Beranda', to: '/beranda' },
              { label: 'Peta Situasi', to: '/peta' },
              { label: 'Detail Aksi' },
            ]}
            backTo="/peta"
            backLabel="Kembali ke Peta"
            eyebrow="Detail Aksi Publik"
            title="Belum Ada Data Aksi Terpilih"
            description="Saat ini belum ada data aksi aktif yang tersedia pada tampilan ini."
          />
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#F3F3F3] py-6 pb-24 sm:py-8">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        {visibleDemos.length > 1 && (
          <nav
            aria-label="Pilih aksi publik aktif"
            className="flex flex-wrap items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-2.5"
          >
            <span className="px-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#595959] whitespace-nowrap">
              Aksi Tercatat:
            </span>
            {visibleDemos.map((demo) => {
              const active = demo.id === situation.id;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => setSelectedId(demo.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E2E2E2] bg-[#F3F3F3] text-[#171717] hover:border-[#171717]'
                  }`}
                >
                  {demo.locationName.split('—')[0].split('&')[0].trim()}
                </button>
              );
            })}
          </nav>
        )}

        <PageHeader
          breadcrumbs={[
            { label: 'Beranda', to: '/beranda' },
            { label: 'Peta Situasi', to: '/peta' },
            { label: 'Detail Aksi' },
          ]}
          backTo="/peta"
          backLabel="Kembali ke Peta"
          eyebrow={`Detail Aksi Publik · ${situation.district}`}
          title={situation.title}
          description={`${situation.locationName} · ${situation.dateLabel} · ${situation.timeWindow}`}
          metaNote={`Sumber: ${situation.sourceName} (${situation.sourceType}) · Diperbarui ${formatTimeWib(situation.lastUpdatedAt)} — Data simulasi prototipe.`}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2">
                <VerificationLabel status={situation.verificationStatus} />
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/rute', { context: { avoidArea: situation.locationName } })
                }
                className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-4 py-2 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0"
              >
                <RouteIcon className="h-4 w-4" aria-hidden="true" />
                <span>Cari Rute Alternatif</span>
              </button>
            </div>
          }
        />

        {/* Related Situation Brief Banner */}
        {relatedBrief && (
          <section
            aria-label="Ringkasan situasi terkait"
            className="flex flex-col gap-4 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#E60012]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ringkasan Situasi Terkait · Diperbarui {formatDateId(relatedBrief.updatedAt)}</span>
              </p>
              <h2 className="text-base font-extrabold text-[#171717]">{relatedBrief.title}</h2>
              <p className="max-w-3xl text-xs sm:text-sm text-[#595959] line-clamp-2">
                {relatedBrief.overview}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate('/ringkasan-detail', {
                  context: { focusBriefId: relatedBrief.id },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E60012] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <span>Baca Konteks Lengkap</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Main Content (8 cols) */}
          <div className="space-y-6 lg:col-span-8">
            {/* Overview & Map */}
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] pb-4">
                <div>
                  <SectionKicker tone="muted">Gambaran Situasi</SectionKicker>
                  <h2 className="mt-0.5 text-xl font-extrabold text-[#171717]">
                    Kondisi Dilaporkan &amp; Lokasi
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595959]">
                  <ShieldCheck className="h-4 w-4 text-[#157A3D]" aria-hidden="true" />
                  <span>{situation.sourceType}</span>
                </span>
              </div>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#171717]">
                {situation.reportedCondition}
              </p>

              <p className="mt-3 text-xs leading-relaxed text-[#595959]">
                <strong className="font-semibold text-[#171717]">Catatan Lapangan:</strong>{' '}
                {situation.notes}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-4 border-y border-[#E2E2E2] py-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[#595959]">Waktu Terjadwal</dt>
                  <dd className="mt-1 font-bold text-[#171717] tabular-nums">
                    {situation.timeWindow}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#595959]">Estimasi Radius Dampak</dt>
                  <dd className="mt-1 font-mono font-bold text-[#171717] tabular-nums">
                    ±{situation.impactRadiusMeters} meter
                  </dd>
                </div>
                <div>
                  <dt className="text-[#595959]">Pembaruan Terakhir</dt>
                  <dd className="mt-1 font-mono font-bold text-[#171717] tabular-nums">
                    {formatTimeWib(situation.lastUpdatedAt)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5">
                <JakartaLeafletMap
                  demonstrations={[situation]}
                  reports={relatedReports}
                  facilities={nearbyFacilities.map((f) => f.facility)}
                  selectedId={situation.id}
                  focusCoordinates={situation.coordinates}
                  heightClass="h-[290px] sm:h-[330px]"
                  legendMode="default"
                  onSelectFacility={(fac) =>
                    navigate('/fasilitas', { context: { facilityQuery: fac.name } })
                  }
                  onSelectReport={(rep) =>
                    navigate('/laporan-detail', { context: { focusReportId: rep.id } })
                  }
                />
              </div>
            </section>

            {/* Reported Impact & Public Access */}
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 space-y-6">
              <div className="border-b border-[#E2E2E2] pb-4">
                <SectionKicker tone="muted">Dampak Akses Publik</SectionKicker>
                <h2 className="mt-0.5 text-xl font-extrabold text-[#171717]">
                  Ruas Jalan, Transportasi &amp; Fasilitas Terdekat
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#171717]">
                    <AlertTriangle className="h-4 w-4 text-[#D92D20]" aria-hidden="true" />
                    <span>Ruas Jalan Dilaporkan Terdampak</span>
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-sm text-[#404040]">
                    {situation.affectedRoads.map((road) => (
                      <li key={road} className="flex items-start gap-2">
                        <span className="text-[#777777]">—</span>
                        <span>{road}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#171717]">
                    <TrainFront className="h-4 w-4 text-[#171717]" aria-hidden="true" />
                    <span>Dampak Transportasi Umum</span>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#404040]">
                    {situation.transitImpact ??
                      'Belum ada catatan penyesuaian transportasi umum khusus untuk titik ini.'}
                  </p>
                </div>
              </div>

              {/* Nearby Facilities with separated Operational & Access status */}
              <div className="border-t border-[#E2E2E2] pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#171717]">
                    Fasilitas Publik Sekitar
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate('/fasilitas')}
                    className="text-xs font-bold text-[#E60012] hover:text-[#171717]"
                  >
                    Semua Fasilitas →
                  </button>
                </div>

                <div className="mt-3 divide-y divide-[#E2E2E2] border-y border-[#E2E2E2]">
                  {nearbyFacilities.slice(0, 4).map(({ facility, distanceKm }) => (
                    <div
                      key={facility.id}
                      className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#595959]">
                          {FACILITY_CATEGORY_LABELS[facility.category]}
                          {distanceKm !== null ? ` · ${formatDistanceKm(distanceKm)}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            navigate('/fasilitas', {
                              context: { facilityQuery: facility.name },
                            })
                          }
                          className="mt-0.5 text-left text-sm font-bold text-[#171717] hover:text-[#E60012] transition-colors"
                        >
                          {facility.name}
                        </button>
                        <p className="mt-0.5 text-xs text-[#595959]">
                          Pintu alternatif: {facility.alternativeEntrance}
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
                    </div>
                  ))}
                </div>
              </div>

              {situation.travelConsiderations && situation.travelConsiderations.length > 0 && (
                <div className="rounded-md bg-[#F3F3F3] p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                    Pertimbangan Perjalanan
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#404040]">
                    {situation.travelConsiderations.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <span className="text-[#777777]">—</span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-start gap-1.5 text-xs text-[#595959]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Informasi bersifat simulasi dan indikatif — tidak menjamin ruas sekitar bebas
                      hambatan sepenuhnya.
                    </span>
                  </p>
                </div>
              )}
            </section>

            {/* Related Community Reports */}
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E2E2] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Laporan Warga Sekitar ({relatedReports.length})</span>
                  </span>
                  <h2 className="mt-0.5 text-xl font-extrabold text-[#171717]">
                    Kontribusi Lapangan Terkait
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/komunitas')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717]"
                >
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Semua Laporan</span>
                </button>
              </div>

              {relatedReports.length === 0 ? (
                <p className="mt-4 text-sm text-[#595959]">
                  Belum ada laporan warga terbaru yang terhubung langsung dengan titik ini.
                </p>
              ) : (
                <div className="mt-2 divide-y divide-[#E2E2E2]">
                  {relatedReports.map((rep) => (
                    <article key={rep.id} className="py-4">
                      <div className="flex items-start gap-3">
                      <UserAvatar
                        username={rep.author.username}
                        initials={rep.author.initials}
                        color={rep.author.avatarColor}
                        size="sm"
                      />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#171717]">
                              {rep.author.displayName}{' '}
                              <span className="font-normal text-[#595959] tabular-nums">
                                @{rep.author.username} · {formatTimeWib(rep.createdAt)}
                              </span>
                            </span>
                            <VerificationLabel status={rep.verificationStatus} compact />
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#595959]">
                            {REPORT_CATEGORY_LABELS[rep.category]} · {rep.locationName}
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#404040]">
                            {rep.content}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#157A3D] tabular-nums">
                              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                              {rep.confirmedByUsernames.length} konfirmasi
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                navigate('/laporan-detail', {
                                  context: { focusReportId: rep.id },
                                })
                              }
                              className="font-bold text-[#171717] hover:text-[#E60012]"
                            >
                              Lihat Detail Laporan →
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar (4 cols) */}
          <aside className="space-y-5 lg:col-span-4">
            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5">
              <h2 className="border-b border-[#E2E2E2] pb-3 text-xs font-bold uppercase tracking-wider text-[#595959]">
                Navigasi &amp; Tindakan
              </h2>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/rute', { context: { avoidArea: situation.locationName } })
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <RouteIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Bandingkan Rute Alternatif</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/peta', { context: { focusDemoId: situation.id } })}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <MapIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Fokuskan di Peta Situasi</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/fasilitas', {
                      context: { facilityQuery: situation.district.split(' ')[0] },
                    })
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Cek Fasilitas Publik Terdekat</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleSaveAlert}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <BookmarkPlus className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
                    <span>Simpan Notifikasi Kawasan</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5">
              <h3 className="border-b border-[#E2E2E2] pb-3 text-xs font-bold uppercase tracking-wider text-[#595959]">
                Transparansi Sumber &amp; Verifikasi
              </h3>
              <dl className="mt-3.5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3 border-b border-[#E2E2E2] pb-2.5">
                  <dt className="text-[#595959]">Status Verifikasi</dt>
                  <dd>
                    <VerificationLabel status={situation.verificationStatus} compact />
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-[#E2E2E2] pb-2.5">
                  <dt className="text-[#595959]">Sumber Data</dt>
                  <dd className="text-right font-semibold text-[#171717]">{situation.sourceName}</dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-[#E2E2E2] pb-2.5">
                  <dt className="text-[#595959]">Kategori Sumber</dt>
                  <dd className="text-right font-semibold text-[#171717]">{situation.sourceType}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-[#595959]">Diperbarui</dt>
                  <dd className="inline-flex items-center gap-1 font-mono font-semibold text-[#171717] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                    {formatTimeWib(situation.lastUpdatedAt)}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 rounded-md bg-[#F3F3F3] p-3 text-xs leading-relaxed text-[#595959]">
                Kabar Raya bersifat netral dan informatif. Data pada prototipe ini adalah simulasi
                antarmuka.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

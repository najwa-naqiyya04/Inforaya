import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Bus,
  Clock,
  Flame,
  Hospital,
  Landmark,
  MapPin,
  Navigation,
  Phone,
  Route,
  Search,
  Shield,
  SlidersHorizontal,
  Stethoscope,
  TrainFront,
} from 'lucide-react';
import {
  OperationalStatusLabel,
  PageHeader,
} from '../../components/common/CommonUi';
import { LocationPickerModal } from '../../components/location/LocationPickerModal';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { FacilityCategory, PublicFacility } from '../../types';
import { filterFacilities } from '../../utils/civicLogic';
import {
  FACILITY_ACCESS_META,
  FACILITY_CATEGORY_LABELS,
  formatTimeWib,
} from '../../utils/formatters';
import {
  calculateDistanceKm,
  findNearbyDemoForFacility,
  formatDistanceKm,
} from '../../utils/locationLogic';

const CATEGORY_TABS: {
  id: FacilityCategory | 'all';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'all', label: 'Semua', icon: Building2 },
  { id: 'hospital', label: 'Rumah Sakit', icon: Hospital },
  { id: 'health_center', label: 'Puskesmas', icon: Stethoscope },
  { id: 'police_station', label: 'Kantor Polisi', icon: Shield },
  { id: 'fire_station', label: 'Damkar', icon: Flame },
  { id: 'train_station', label: 'Stasiun & MRT', icon: TrainFront },
  { id: 'bus_stop', label: 'Halte Bus', icon: Bus },
  { id: 'terminal', label: 'Terminal', icon: Landmark },
  { id: 'public_service', label: 'Layanan Publik', icon: Building2 },
];

export function FacilitiesPage() {
  const { state } = useApp();
  const { navigate, routeContext, clearRouteContext } = useRouter();

  const [category, setCategory] = useState<FacilityCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState<PublicFacility | null>(
    state.facilities[0] ?? null
  );

  const activeDemos = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  useEffect(() => {
    if (routeContext?.facilityQuery) {
      setSearchQuery(routeContext.facilityQuery);
      setCategory('all');
      clearRouteContext();
    }
  }, [routeContext, clearRouteContext]);

  const userOrigin = state.locationPreference.approxCoordinates;

  const filteredWithDistance = useMemo(() => {
    const matching = filterFacilities(state.facilities, category, searchQuery);
    const enriched = matching.map((fac) => ({
      facility: fac,
      distanceKm: userOrigin ? calculateDistanceKm(userOrigin, fac.coordinates) : null,
    }));
    if (userOrigin) {
      enriched.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }
    return enriched;
  }, [state.facilities, category, searchQuery, userOrigin]);

  const filteredFacilities = useMemo(
    () => filteredWithDistance.map((item) => item.facility),
    [filteredWithDistance]
  );

  const activeEntry =
    selectedFacility && filteredWithDistance.some((f) => f.facility.id === selectedFacility.id)
      ? filteredWithDistance.find((f) => f.facility.id === selectedFacility.id) ?? null
      : filteredWithDistance[0] ?? null;

  const activeFacility = activeEntry?.facility ?? null;
  const nearbySituation = useMemo(
    () =>
      activeFacility ? findNearbyDemoForFacility(activeFacility, activeDemos) : null,
    [activeFacility, activeDemos]
  );

  return (
    <main className="bg-[#F3F3F3] py-6 pb-24 sm:py-8">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[
            { label: 'Beranda', to: '/beranda' },
            { label: 'Peta Situasi', to: '/peta' },
            { label: 'Fasilitas Publik' },
          ]}
          backTo="/peta"
          backLabel="Kembali ke Peta"
          eyebrow="Keterjangkauan Layanan Publik"
          title="Status & Akses Fasilitas Publik"
          description="Periksa status operasional layanan dan kondisi akses fisik jalan secara terpisah untuk rumah sakit, puskesmas, kantor polisi, damkar, MRT/KRL, halte, dan layanan publik."
          metaNote={
            state.locationPreference.areaLabel
              ? `Diurutkan berdasarkan jarak dari ${state.locationPreference.areaLabel} (simulasi).`
              : 'Menampilkan seluruh wilayah DKI Jakarta (data simulasi). Pilih wilayah untuk mengurutkan jarak.'
          }
          actions={
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>{state.locationPreference.areaLabel ? 'Ubah Wilayah' : 'Pilih Wilayah'}</span>
            </button>
          }
        />

        {/* Search & Category Filters */}
        <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Kategori fasilitas publik"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                const Icon = tab.icon;
                const count =
                  tab.id === 'all'
                    ? state.facilities.length
                    : state.facilities.filter((f) => f.category === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {tab.label} ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <label htmlFor="facility-search" className="sr-only">
                Cari fasilitas publik
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
                aria-hidden="true"
              />
              <input
                id="facility-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari RS, Puskesmas, MRT..."
                className="w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] py-2 pl-10 pr-3.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Split Directory + Map & Detail */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-2.5">
            {filteredWithDistance.length === 0 ? (
              <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-8 text-center text-sm text-[#595959]">
                <p>Tidak ditemukan fasilitas untuk &ldquo;{searchQuery}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategory('all');
                  }}
                  className="mt-3 rounded-md bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#E60012] transition-colors"
                >
                  Tampilkan Semua
                </button>
              </div>
            ) : (
              filteredWithDistance.map(({ facility: fac, distanceKm }) => {
                const isSelected = activeFacility?.id === fac.id;
                return (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => setSelectedFacility(fac)}
                    className={`block w-full rounded-md border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#171717] bg-[#FFFFFF] ring-1 ring-[#171717]'
                        : 'border-[#E2E2E2] bg-[#FFFFFF] hover:border-[#171717]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                        {FACILITY_CATEGORY_LABELS[fac.category]} · {fac.district}
                      </span>
                      {distanceKm !== null && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#171717] tabular-nums">
                          <Navigation className="h-3 w-3 text-[#E60012]" aria-hidden="true" />
                          {formatDistanceKm(distanceKm)}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1 text-base font-extrabold text-[#171717]">{fac.name}</h2>
                    <p className="mt-0.5 text-xs text-[#595959]">{fac.address}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E2E2E2] pt-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#595959]">
                        <span>Layanan:</span>
                        <OperationalStatusLabel status={fac.operationalStatus} />
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#595959]">
                        <span>Jalan:</span>
                        <span
                          className={`font-semibold ${FACILITY_ACCESS_META[fac.accessStatus].textClass}`}
                        >
                          {FACILITY_ACCESS_META[fac.accessStatus].label}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <JakartaLeafletMap
              demonstrations={activeDemos}
              facilities={filteredFacilities}
              selectedId={activeFacility?.id ?? null}
              focusCoordinates={activeFacility?.coordinates ?? userOrigin}
              heightClass="h-[340px] sm:h-[380px]"
              legendMode="facilities"
              onSelectFacility={(fac) => setSelectedFacility(fac)}
            />

            {activeFacility && (
              <section
                aria-label="Detail fasilitas publik terpilih"
                className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 space-y-5"
              >
                <div className="border-b border-[#E2E2E2] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold uppercase tracking-wider text-[#595959]">
                      {FACILITY_CATEGORY_LABELS[activeFacility.category]}
                      {activeEntry?.distanceKm !== null && activeEntry?.distanceKm !== undefined
                        ? ` · ${formatDistanceKm(activeEntry.distanceKm)}`
                        : ` · ${activeFacility.district}`}
                    </span>
                    <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                      Diperbarui {formatTimeWib(activeFacility.lastUpdatedAt)}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#171717]">
                    {activeFacility.name}
                  </h2>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-[#595959]">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#595959]"
                      aria-hidden="true"
                    />
                    <span>{activeFacility.address}</span>
                  </p>
                </div>

                {/* Explicit Separation: Operational Status vs Physical Access Status */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-md bg-[#F3F3F3] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                      Status Operasional Layanan
                    </p>
                    <div className="mt-1.5">
                      <OperationalStatusLabel status={activeFacility.operationalStatus} />
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#595959]">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{activeFacility.operatingHours}</span>
                    </p>
                  </div>

                  <div className="rounded-md bg-[#F3F3F3] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#595959]">
                      Status Akses Fisik Jalan
                    </p>
                    <p
                      className={`mt-1.5 text-xs font-bold ${
                        FACILITY_ACCESS_META[activeFacility.accessStatus].textClass
                      }`}
                    >
                      {FACILITY_ACCESS_META[activeFacility.accessStatus].label}
                    </p>
                    <p className="mt-2 text-xs text-[#595959]">
                      <strong className="text-[#171717]">Pintu alternatif:</strong>{' '}
                      {activeFacility.alternativeEntrance}
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#404040]">
                  {activeFacility.accessNote}
                </p>

                {nearbySituation && (
                  <div className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#171717]">
                        <AlertTriangle
                          className="h-3.5 w-3.5 text-[#D92D20]"
                          aria-hidden="true"
                        />
                        <span>
                          Aksi terdekat ({formatDistanceKm(nearbySituation.distanceKm)})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/situasi', {
                            context: { focusSituationId: nearbySituation.demonstration.id },
                          })
                        }
                        className="font-bold text-[#E60012] hover:text-[#171717]"
                      >
                        Lihat Detail Aksi →
                      </button>
                    </div>
                    <p className="mt-1 text-[#595959]">
                      {nearbySituation.demonstration.locationName} ·{' '}
                      {nearbySituation.demonstration.timeWindow}
                    </p>
                  </div>
                )}

                <dl className="grid grid-cols-1 gap-3 border-t border-[#E2E2E2] pt-4 text-xs sm:grid-cols-2">
                  {activeFacility.emergencyPhone && (
                    <div>
                      <dt className="text-[#595959]">Kontak Darurat / Layanan</dt>
                      <dd className="mt-1 flex items-center gap-1.5 font-mono font-bold text-[#171717] tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
                        <span>{activeFacility.emergencyPhone}</span>
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-[#595959]">Sumber Informasi</dt>
                    <dd className="mt-1 font-semibold text-[#171717]">
                      {activeFacility.sourceName}
                    </dd>
                  </div>
                </dl>

                <div className="border-t border-[#E2E2E2] pt-4">
                  <button
                    type="button"
                    onClick={() => navigate('/rute')}
                    className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8000E] transition-colors"
                  >
                    <Route className="h-4 w-4" aria-hidden="true" />
                    <span>Cari Rute Alternatif Menuju Kawasan Ini</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      <LocationPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </main>
  );
}

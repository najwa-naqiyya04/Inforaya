import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Map as MapIcon,
  MapPin,
  Navigation,
  Route,
  X,
} from 'lucide-react';
import { PageHeader, VerificationLabel } from '../../components/common/CommonUi';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { INITIAL_ALTERNATIVE_ROUTES, ROUTE_LOCATIONS } from '../../data/mockData';
import { findAlternativeRoutes } from '../../utils/civicLogic';
import { formatTimeWib } from '../../utils/formatters';

export function RoutesPage() {
  const { state, showToast } = useApp();
  const { navigate, routeContext, clearRouteContext } = useRouter();
  const [origin, setOrigin] = useState<string>(ROUTE_LOCATIONS[0]);
  const [destination, setDestination] = useState<string>(ROUTE_LOCATIONS[1]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [avoidBanner, setAvoidBanner] = useState<string | null>(null);

  const activeDemos = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  useEffect(() => {
    if (routeContext?.avoidArea) {
      setAvoidBanner(routeContext.avoidArea);
      clearRouteContext();
    }
  }, [routeContext, clearRouteContext]);

  const matchedRoutes = useMemo(() => {
    if (origin === destination) return [];
    return findAlternativeRoutes(INITIAL_ALTERNATIVE_ROUTES, origin, destination);
  }, [origin, destination]);

  const activeRoute =
    matchedRoutes.find((r) => r.id === selectedRouteId) ?? matchedRoutes[0] ?? null;

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
    setSelectedRouteId(null);
    setValidationError(null);
  };

  const handleOriginChange = (val: string) => {
    setOrigin(val);
    setSelectedRouteId(null);
    setValidationError(
      val === destination
        ? 'Titik asal dan tujuan tidak boleh sama. Pilih dua lokasi yang berbeda.'
        : null
    );
  };

  const handleDestinationChange = (val: string) => {
    setDestination(val);
    setSelectedRouteId(null);
    setValidationError(
      val === origin
        ? 'Titik asal dan tujuan tidak boleh sama. Pilih dua lokasi yang berbeda.'
        : null
    );
  };

  const handleSelectRoute = (id: string, name: string) => {
    setSelectedRouteId(id);
    showToast(`Rute dipilih: ${name}`);
  };

  return (
    <main className="bg-[#F3F3F3] py-6 pb-24 sm:py-8">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[
            { label: 'Beranda', to: '/beranda' },
            { label: 'Peta Situasi', to: '/peta' },
            { label: 'Rute Alternatif' },
          ]}
          backTo="/peta"
          backLabel="Kembali ke Peta"
          eyebrow="Perencanaan Akses & Mobilitas"
          title="Rute Alternatif"
          description="Bandingkan koridor alternatif untuk menghindari area dilaporkan terdampak. Perhatikan pembedaan antara gangguan yang terverifikasi dan laporan yang masih menunggu peninjauan."
          metaNote="Estimasi waktu & saran rute bersifat simulasi/indikatif (DKI Jakarta) — bukan navigasi lalu lintas langsung."
          actions={
            <button
              type="button"
              onClick={() => navigate('/fasilitas')}
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Cek Fasilitas Publik</span>
            </button>
          }
        />

        {avoidBanner && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-3 text-xs text-[#404040]">
            <span>
              Menyiapkan perbandingan koridor alternatif untuk menghindari kawasan{' '}
              <strong className="font-semibold text-[#171717]">{avoidBanner}</strong>. Sesuaikan
              asal dan tujuan perjalanan Anda di bawah.
            </span>
            <button
              type="button"
              onClick={() => setAvoidBanner(null)}
              aria-label="Tutup informasi konteks area"
              className="rounded-md p-1 text-[#595959] hover:bg-[#F3F3F3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Origin / Destination Selector */}
        <section
          aria-label="Formulir pencarian rute alternatif"
          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="route-origin"
                className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]"
              >
                Titik Asal (A)
              </label>
              <select
                id="route-origin"
                value={origin}
                onChange={(e) => handleOriginChange(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              >
                {ROUTE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center md:col-span-2">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Tukar titik asal dan tujuan"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors md:w-10 md:px-0"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span className="md:hidden">Tukar Asal &amp; Tujuan</span>
              </button>
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="route-destination"
                className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]"
              >
                Titik Tujuan (B)
              </label>
              <select
                id="route-destination"
                value={destination}
                onChange={(e) => handleDestinationChange(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              >
                {ROUTE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {validationError && (
            <p role="alert" className="mt-3 text-xs font-semibold text-[#D92D20]">
              {validationError}
            </p>
          )}
        </section>

        {/* Results Split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            {matchedRoutes.length === 0 ? (
              <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-8 text-center">
                <Route className="mx-auto h-8 w-8 text-[#595959]" aria-hidden="true" />
                <p className="mt-3 text-base font-extrabold text-[#171717]">
                  Pilih titik asal dan tujuan yang berbeda
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#595959]">
                  Kabar Raya akan menampilkan perbandingan koridor alternatif serta area terdampak
                  yang dihindari.
                </p>
              </div>
            ) : (
              matchedRoutes.map((routeItem) => {
                const isSelected = activeRoute?.id === routeItem.id;
                const conditionColor =
                  routeItem.roadCondition === 'Lancar'
                    ? 'text-[#157A3D]'
                    : routeItem.roadCondition === 'Padat Merayap'
                      ? 'text-[#9A6700]'
                      : 'text-[#D92D20]';

                return (
                  <button
                    key={routeItem.id}
                    type="button"
                    onClick={() => handleSelectRoute(routeItem.id, routeItem.routeName)}
                    aria-pressed={isSelected}
                    className={`block w-full rounded-md border p-5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#171717] bg-[#FFFFFF] ring-1 ring-[#171717]'
                        : 'border-[#E2E2E2] bg-[#FFFFFF] hover:border-[#171717]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] pb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider ${
                          isSelected ? 'text-[#E60012]' : 'text-[#595959]'
                        }`}
                      >
                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 text-[#E60012]" aria-hidden="true" />
                        )}
                        <span>
                          {routeItem.recommended ? 'Koridor Disarankan' : 'Opsi Alternatif'}
                          {isSelected ? ' · Dipilih' : ''}
                        </span>
                      </span>
                      <span className={`text-xs font-semibold ${conditionColor}`}>
                        {routeItem.roadCondition}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between gap-3">
                      <h2 className="text-base font-extrabold leading-snug text-[#171717]">
                        {routeItem.routeName}
                      </h2>
                      <div className="shrink-0 text-right tabular-nums">
                        <span className="block font-mono text-lg font-extrabold text-[#171717]">
                          ±{routeItem.estimatedMinutes} mnt
                        </span>
                        <span className="block font-mono text-[11px] text-[#595959]">
                          {routeItem.distanceKm} km
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 rounded-md bg-[#F3F3F3] p-3 text-xs leading-relaxed text-[#404040]">
                      <strong className="text-[#171717]">Koridor:</strong>{' '}
                      {routeItem.corridorSummary}
                    </p>

                    <div className="mt-3 space-y-1 text-xs text-[#595959]">
                      <p>
                        <strong className="text-[#171717]">Menghindari:</strong>{' '}
                        {routeItem.avoidedAreas.join(', ')}
                      </p>
                      <p className="leading-relaxed">{routeItem.advisoryNote}</p>
                    </div>
                  </button>
                );
              })
            )}

            {/* Reported vs Confirmed Disruptions */}
            <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] px-5 py-3.5 text-xs font-bold text-[#171717]">
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#D92D20]" aria-hidden="true" />
                  <span>Gangguan Tercatat &amp; Status Verifikasi</span>
                </span>
              </div>
              <ul className="divide-y divide-[#E2E2E2] px-5 text-xs">
                {activeDemos.map((demo) => (
                  <li key={demo.id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/situasi', { context: { focusSituationId: demo.id } })
                      }
                      className="group block w-full text-left"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-[#171717] group-hover:text-[#E60012] transition-colors">
                          {demo.locationName}
                        </p>
                        <VerificationLabel status={demo.verificationStatus} compact />
                      </div>
                      <p className="mt-1 text-[#595959]">{demo.reportedCondition}</p>
                      <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#777777] tabular-nums">
                        <span>Diperbarui {formatTimeWib(demo.lastUpdatedAt)}</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <JakartaLeafletMap
              demonstrations={activeDemos}
              routes={matchedRoutes}
              selectedRouteId={activeRoute?.id ?? null}
              heightClass="h-[380px] sm:h-[520px]"
              legendMode="routes"
            />

            {activeRoute && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-5 py-3.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-[#171717]">
                    <MapPin className="h-4 w-4 text-[#E60012]" aria-hidden="true" />
                    <span>Rute Aktif: {activeRoute.routeName}</span>
                  </span>
                  <span className="inline-flex items-center gap-4 font-mono font-semibold text-[#595959] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />±{' '}
                      {activeRoute.estimatedMinutes} mnt
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeRoute.distanceKm} km
                    </span>
                  </span>
                </div>

                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-3 text-xs leading-relaxed text-[#595959]"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                  <p>
                    <strong className="text-[#171717]">Catatan Keandalan Rute:</strong> Rekomendasi
                    rute dan estimasi waktu disusun dari data simulasi gangguan yang tercatat dan
                    tidak menjamin jalur sepenuhnya bebas hambatan.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

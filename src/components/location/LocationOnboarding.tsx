import React, { useMemo, useState } from 'react';
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { DISCOVERABLE_LOCATIONS } from '../../data/mockData';
import { DiscoverableLocation } from '../../types';
import { resolveNearestMockArea, searchLocations } from '../../utils/locationLogic';
import { SectionKicker } from '../common/CommonUi';

interface LocationOnboardingProps {
  onComplete?: () => void;
  compact?: boolean;
}

export function LocationOnboarding({
  onComplete,
  compact = false,
}: LocationOnboardingProps) {
  const {
    state,
    selectManualLocation,
    selectGeolocationArea,
    skipLocationSelection,
    markLocationPermissionDenied,
  } = useApp();

  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const filteredLocations = useMemo(
    () => searchLocations(DISCOVERABLE_LOCATIONS, query),
    [query]
  );

  const handleUseMyLocation = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError(
        'Browser ini tidak mendukung deteksi lokasi. Pilih wilayah secara manual di bawah.'
      );
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetecting(false);
        const nearest = resolveNearestMockArea(
          {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          DISCOVERABLE_LOCATIONS
        );
        selectGeolocationArea(nearest);
        onComplete?.();
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          markLocationPermissionDenied();
          setGeoError(
            'Izin lokasi tidak diaktifkan. Anda tetap bisa mencari wilayah secara manual atau menjelajah tanpa lokasi.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError(
            'Deteksi lokasi terlalu lama. Silakan pilih wilayah secara manual di bawah.'
          );
        } else {
          setGeoError(
            'Lokasi belum dapat dideteksi saat ini. Pilih wilayah secara manual di bawah.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
    );
  };

  const handleSelectManual = (loc: DiscoverableLocation) => {
    selectManualLocation(loc);
    onComplete?.();
  };

  const handleSkip = () => {
    skipLocationSelection();
    onComplete?.();
  };

  return (
    <section
      aria-labelledby="location-onboarding-title"
      className={`relative overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF] ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8 lg:p-9'
      }`}
    >

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <SectionKicker tone="red">Mulai dari Sekitarmu · Opsional &amp; Privat</SectionKicker>
      </div>

      <div className="mt-4 grid gap-7 lg:grid-cols-12 lg:items-start">
        {/* Left: Headline & Geolocation CTA */}
        <div className="min-w-0 lg:col-span-5">
          <h1
            id="location-onboarding-title"
            className="text-3xl font-extrabold tracking-tight text-[#171717] sm:text-4xl leading-[1.08]"
          >
            Ada apa di sekitarmu?
          </h1>
          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#595959]">
            Pilih wilayah untuk melihat informasi publik, fasilitas terdekat, dan rute alternatif
            yang paling relevan.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={detecting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#E60012] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#B8000E] disabled:opacity-65 transition-colors"
            >
              {detecting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {detecting ? 'Mendeteksi wilayah umum...' : 'Gunakan Lokasiku'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[#171717]/20 bg-[#FFFFFF] px-5 py-3 text-sm font-bold text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Jelajahi Tanpa Lokasi</span>
            </button>
          </div>

          {(geoError || state.locationPreference.permissionDenied) && (
            <div
              role="status"
              className="mt-3.5 rounded-sm border border-[#E60012]/30 bg-[#FCE8EA]/60 px-4 py-3 text-xs leading-relaxed text-[#171717]"
            >
              {geoError ??
                'Akses lokasi browser sebelumnya ditolak. Pilih wilayah secara manual di samping atau jelajahi semua wilayah.'}
            </div>
          )}

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#595959]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#157A3D]" aria-hidden="true" />
            <span>
              Hanya wilayah umum yang dipakai. Tidak melacak di latar belakang dan tidak pernah
              memublikasikan koordinat persis Anda.
            </span>
          </p>
        </div>

        {/* Right: Manual Search + Area Directory */}
        <div className="min-w-0 rounded-sm border border-[#E2E2E2] bg-[#F3F3F3] p-4 sm:p-5 lg:col-span-7">
          <label
            htmlFor="manual-location-search"
            className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#171717]"
          >
            Cari Lokasi Manual
          </label>
          <div className="relative mt-2">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              id="manual-location-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik kota, kecamatan, atau kawasan (mis. Senayan, Thamrin, Depok)..."
              className="w-full rounded-sm border border-[#171717]/20 bg-[#FFFFFF] py-2.5 pl-10 pr-9 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#E60012] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian lokasi"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-[#595959] hover:bg-[#F3F3F3]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-3.5 grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {filteredLocations.length === 0 ? (
              <div className="col-span-full rounded-sm border border-dashed border-[#171717]/20 bg-[#FFFFFF] p-4 text-center text-xs text-[#595959]">
                Wilayah &ldquo;{query}&rdquo; belum tersedia pada daftar simulasi. Coba kata kunci
                seperti Jakarta Pusat, Senayan, Depok, atau BSD.
              </div>
            ) : (
              filteredLocations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectManual(loc)}
                  className="group flex w-full min-w-0 items-start justify-between gap-2 rounded-sm border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2.5 text-left transition-colors hover:border-[#E60012] hover:bg-[#FCE8EA]/35"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs sm:text-sm font-bold text-[#171717] group-hover:text-[#E60012]">
                      {loc.label}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#595959]">
                      {loc.city} · {loc.district}
                    </p>
                  </div>
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#777777] group-hover:text-[#E60012]"
                    aria-hidden="true"
                  />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

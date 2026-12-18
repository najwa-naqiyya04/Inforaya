import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { DISCOVERABLE_LOCATIONS } from '../../data/mockData';
import { DiscoverableLocation } from '../../types';
import { resolveNearestMockArea, searchLocations } from '../../utils/locationLogic';

interface LocationPickerModalProps {
  open: boolean;
  onClose: () => void;
}

export function LocationPickerModal({ open, onClose }: LocationPickerModalProps) {
  const {
    state,
    selectManualLocation,
    selectGeolocationArea,
    skipLocationSelection,
    clearLocationSelection,
    markLocationPermissionDenied,
  } = useApp();

  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => searchLocations(DISCOVERABLE_LOCATIONS, query),
    [query]
  );

  if (!open) return null;

  const hasSavedLocation =
    state.locationPreference.mode === 'manual' ||
    state.locationPreference.mode === 'geolocation';

  const handleGeolocate = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser ini tidak mendukung deteksi lokasi. Pilih wilayah secara manual.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        const nearest = resolveNearestMockArea(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          DISCOVERABLE_LOCATIONS
        );
        selectGeolocationArea(nearest);
        onClose();
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          markLocationPermissionDenied();
          setGeoError('Izin lokasi ditolak. Pilih wilayah secara manual di bawah.');
        } else {
          setGeoError('Lokasi belum dapat dideteksi. Pilih wilayah secara manual di bawah.');
        }
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
    );
  };

  const handlePick = (loc: DiscoverableLocation) => {
    selectManualLocation(loc);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-picker-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-sm border border-[#171717]/20 bg-[#FFFFFF] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E2E2] pb-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#E60012]">
              Pengaturan Wilayah
            </p>
            <h2
              id="location-picker-modal-title"
              className="mt-1 text-xl font-extrabold tracking-tight text-[#171717]"
            >
              Ubah Lokasi Pantauan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela pilih lokasi"
            className="rounded-sm p-2 text-[#595959] hover:bg-[#F3F3F3] hover:text-[#171717]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGeolocate}
            disabled={detecting}
            className="inline-flex items-center gap-2 rounded-sm bg-[#E60012] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8000E] disabled:opacity-65 transition-colors"
          >
            {detecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{detecting ? 'Mendeteksi...' : 'Gunakan Lokasiku'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              skipLocationSelection();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#171717]/20 bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Semua Wilayah (Tanpa Lokasi)</span>
          </button>

          {hasSavedLocation && (
            <button
              type="button"
              onClick={() => {
                clearLocationSelection();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E60012]/35 bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-bold text-[#E60012] hover:bg-[#FCE8EA] transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hapus Lokasi</span>
            </button>
          )}
        </div>

        {geoError && (
          <p className="mt-3 rounded-sm border border-[#E60012]/30 bg-[#FCE8EA]/60 px-3.5 py-2.5 text-xs text-[#171717]">
            {geoError}
          </p>
        )}

        <div className="relative mt-4">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kota, kecamatan, atau kawasan..."
            className="w-full rounded-sm border border-[#171717]/20 bg-[#F3F3F3] py-2.5 pl-10 pr-4 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#E60012] focus:bg-[#FFFFFF] focus:outline-none"
          />
        </div>

        <div className="mt-3 grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filtered.map((loc) => {
            const isSelected = state.locationPreference.areaLabel === loc.label;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handlePick(loc)}
                className={`flex w-full min-w-0 items-start justify-between gap-2 rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#E60012] bg-[#FCE8EA]/50'
                    : 'border-[#E2E2E2] bg-[#FFFFFF] hover:border-[#171717] hover:bg-[#F3F3F3]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-bold text-[#171717]">
                    {loc.label}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#595959]">
                    {loc.city} · {loc.district}
                  </p>
                </div>
                <MapPin
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    isSelected ? 'text-[#E60012]' : 'text-[#777777]'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <p className="mt-4 flex items-center gap-2 text-[11px] text-[#595959]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#157A3D]" aria-hidden="true" />
          <span>
            Geocoding simulasi lokal — tidak melacak latar belakang &amp; koordinat persis tidak
            dibagikan.
          </span>
        </p>
      </div>
    </div>
  );
}

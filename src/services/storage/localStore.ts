import { SelectedLocationState } from '../../types';

// Dengan Firebase, data bersama (laporan, akun, notifikasi, dll.) disimpan di Firestore.
// localStorage hanya dipakai untuk preferensi lokasi milik perangkat ini.
const LOCATION_KEY = 'inforaya_location_pref_v1';

export const DEFAULT_LOCATION_STATE: SelectedLocationState = {
  mode: 'unset',
  areaLabel: null,
  city: null,
  areaTag: null,
  approxCoordinates: null,
  permissionDenied: false,
  updatedAt: null,
};

export function loadLocationPreference(): SelectedLocationState {
  if (typeof window === 'undefined') return DEFAULT_LOCATION_STATE;
  try {
    const raw = window.localStorage.getItem(LOCATION_KEY);
    if (!raw) return DEFAULT_LOCATION_STATE;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_LOCATION_STATE, ...parsed }
      : DEFAULT_LOCATION_STATE;
  } catch {
    return DEFAULT_LOCATION_STATE;
  }
}

export function saveLocationPreference(pref: SelectedLocationState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCATION_KEY, JSON.stringify(pref));
  } catch {
    // Abaikan jika penyimpanan penuh atau diblokir (mode privat)
  }
}

export function clearLocationPreference(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCATION_KEY);
  } catch {
    // Abaikan
  }
}

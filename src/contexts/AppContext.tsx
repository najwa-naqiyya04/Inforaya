import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  QuerySnapshot,
  runTransaction,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import {
  clearLocationPreference,
  DEFAULT_LOCATION_STATE,
  loadLocationPreference,
  saveLocationPreference,
} from '../services/storage/localStore';
import {
  AppNotification,
  CommunityReport,
  Demonstration,
  DiscoverableLocation,
  PublicFacility,
  ReportCategory,
  SavedLocation,
  SimulatedAppState,
  SituationBrief,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types';
import { buildSavedLocationAlert, canAccessAdmin } from '../utils/civicLogic';
import { getInitials, toPublicAuthor, VERIFICATION_STATUS_META } from '../utils/formatters';
import { MAX_AVATAR_FULL_CHARS, MAX_AVATAR_THUMB_CHARS } from '../utils/avatarImage';
import { setCachedAvatar } from '../services/avatars';
import {
  applyCommentEdit,
  buildReportEditPatch,
  canDeleteComment,
  canDeleteReport,
  canEditComment,
  canEditReport,
  removeCommentById,
  ReportEditInput,
  validateCommentText,
} from '../utils/reportLogic';
import { normalizeUsername } from '../utils/validation';

const AREA_COORDS: Record<string, { lat: number; lng: number }> = {
  'Medan Merdeka & Patung Kuda': { lat: -6.1805, lng: 106.8228 },
  'Senayan & Gedung DPR/MPR': { lat: -6.2096, lng: 106.7999 },
  'Bundaran HI & Thamrin': { lat: -6.1948, lng: 106.823 },
  'Harmoni & Juanda': { lat: -6.1677, lng: 106.8205 },
  'Sudirman & Dukuh Atas': { lat: -6.2024, lng: 106.8235 },
  'Kuningan & Rasuna Said': { lat: -6.2185, lng: 106.8327 },
  'Tanah Abang & Kebon Sirih': { lat: -6.1865, lng: 106.8142 },
  'Blok M & Kebayoran Baru': { lat: -6.2441, lng: 106.8007 },
};

const AVATAR_PALETTE = ['#171717', '#404040', '#595959', '#157A3D', '#9A6700'];
const PUBLIC_REPORT_STATUSES: VerificationStatus[] = ['pending', 'verified', 'expired'];
const REPORT_LIMIT = 50;

export interface ActionResult {
  ok: boolean;
  message: string;
  createdId?: string;
}

interface AppContextValue {
  state: SimulatedAppState;
  currentUser: UserAccount | null;
  isAdmin: boolean;
  unreadNotificationCount: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  // Autentikasi (Firebase Auth)
  login: (email: string, password: string) => Promise<ActionResult>;
  loginWithGoogle: () => Promise<ActionResult>;
  register: (input: {
    displayName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<ActionResult>;
  verifyCurrentEmail: () => Promise<ActionResult>;
  resendVerificationEmail: () => Promise<ActionResult>;
  logout: () => void;
  updateProfile: (input: { displayName: string; bio: string; city: string }) => ActionResult;
  /** Simpan foto profil: `photoURL` (256px, privat di profil) dan `thumbURL` (96px, publik untuk laporan). */
  updateProfilePhoto: (photoURL: string, thumbURL: string) => Promise<ActionResult>;
  removeProfilePhoto: () => Promise<ActionResult>;
  // Laporan warga
  createReport: (input: {
    category: ReportCategory;
    locationName: string;
    areaTag: string;
    content: string;
    reportedAt?: string;
    evidenceNote?: string;
    imageUrl?: string;
    imageCaption?: string;
  }) => ActionResult;
  /** Pembuat laporan mengubah isi laporannya. Status kembali ke "Menunggu Verifikasi". */
  updateReport: (reportId: string, input: ReportEditInput) => ActionResult;
  addComment: (reportId: string, content: string) => ActionResult;
  /** Penulis komentar mengubah komentarnya. */
  updateComment: (reportId: string, commentId: string, content: string) => ActionResult;
  /** Penulis komentar (atau admin) menghapus komentar. */
  deleteComment: (reportId: string, commentId: string) => ActionResult;
  toggleConfirm: (reportId: string) => ActionResult;
  flagReport: (reportId: string, reason: string) => ActionResult;
  toggleSaveReport: (reportId: string) => ActionResult;
  // Lokasi tersimpan & notifikasi
  addSavedLocation: (input: { label: string; areaTag: string; addressNote: string }) => ActionResult;
  removeSavedLocation: (id: string) => void;
  toggleLocationAlert: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  // Operasi admin
  moderateReport: (reportId: string, status: VerificationStatus, reviewNote?: string) => ActionResult;
  deleteReport: (reportId: string) => ActionResult;
  updateUserRoleAndStatus: (
    userId: string,
    updates: { role?: UserRole; status?: 'active' | 'suspended' }
  ) => ActionResult;
  upsertDemonstration: (demo: Omit<Demonstration, 'id'> & { id?: string }) => ActionResult;
  toggleArchiveDemonstration: (demoId: string) => ActionResult;
  deleteDemonstration: (demoId: string) => ActionResult;
  upsertBrief: (brief: Omit<SituationBrief, 'id'> & { id?: string }) => ActionResult;
  deleteBrief: (briefId: string) => ActionResult;
  upsertFacility: (facility: Omit<PublicFacility, 'id'> & { id?: string }) => ActionResult;
  deleteFacility: (facilityId: string) => ActionResult;
  // Lokasi pengguna (privasi dulu, tanpa pelacakan latar belakang)
  selectManualLocation: (loc: DiscoverableLocation) => void;
  selectGeolocationArea: (loc: DiscoverableLocation) => void;
  skipLocationSelection: () => void;
  clearLocationSelection: () => void;
  markLocationPermissionDenied: () => void;
  /** Mengatur ulang preferensi lokasi di perangkat ini. Data Firestore tidak disentuh. */
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function createEmptyState(): SimulatedAppState {
  return {
    accounts: [],
    currentUsername: null,
    demonstrations: [],
    briefs: [],
    reports: [],
    facilities: [],
    savedLocations: [],
    savedReportIds: [],
    notifications: [],
    locationPreference: loadLocationPreference(),
  };
}

function docsOf<T>(snap: QuerySnapshot): T[] {
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as unknown as T);
}

function withoutId<T extends { id?: string }>(value: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = value;
  return rest;
}

function byNewest<T extends { createdAt: string }>(a: T, b: T): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function errorCode(err: unknown): string {
  return typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code: unknown }).code)
    : '';
}

function friendlyError(err: unknown): string {
  switch (errorCode(err)) {
    case 'permission-denied':
      return 'Aksi ditolak oleh aturan keamanan. Pastikan Anda sudah masuk dan memiliki izin.';
    case 'unavailable':
    case 'auth/network-request-failed':
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
    case 'resource-exhausted':
      return 'Kuota harian Firebase habis. Coba lagi besok atau upgrade paket.';
    case 'failed-precondition':
      return 'Query butuh indeks Firestore. Buka konsol browser dan klik tautan pembuatan indeks.';
    default:
      return 'Terjadi kesalahan saat menyimpan data. Coba lagi.';
  }
}

function authErrorMessage(err: unknown, fallback: string): string {
  switch (errorCode(err)) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-email':
      return 'Email atau kata sandi tidak sesuai.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
    case 'auth/email-already-in-use':
      return 'Alamat email sudah terdaftar.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/operation-not-allowed':
      return 'Metode masuk ini belum diaktifkan di Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'Domain ini belum diizinkan di Firebase (Authentication → Settings → Authorized domains).';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela masuk ditutup sebelum selesai.';
    case 'auth/network-request-failed':
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
    default:
      return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SimulatedAppState>(createEmptyState);
  const [publicReports, setPublicReports] = useState<CommunityReport[]>([]);
  const [rejectedReports, setRejectedReports] = useState<CommunityReport[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Laporan yang ditampilkan = laporan publik + (khusus staf) laporan yang ditolak
  const exposedState = useMemo<SimulatedAppState>(
    () => ({
      ...state,
      reports: [...publicReports, ...rejectedReports].sort(byNewest),
    }),
    [state, publicReports, rejectedReports]
  );

  const currentUser = useMemo(() => {
    if (!state.currentUsername) return null;
    return state.accounts.find((a) => a.username === state.currentUsername) ?? null;
  }, [state.accounts, state.currentUsername]);

  const isAdmin = useMemo(() => canAccessAdmin(currentUser), [currentUser]);
  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'moderator';

  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  // Ref agar callback di dalam listener selalu membaca nilai terbaru
  const stateRef = useRef(state);
  stateRef.current = state;
  const reportsRef = useRef<CommunityReport[]>([]);
  reportsRef.current = exposedState.reports;

  /** Jalankan penulisan Firestore; tampilkan toast bila gagal. */
  const fail = useCallback(
    (promise: Promise<unknown>) => {
      promise.catch((err) => {
        console.error('[InfoRaya] Penulisan Firestore gagal:', err);
        showToast(friendlyError(err));
      });
    },
    [showToast]
  );

  // Simpan preferensi lokasi di perangkat ini
  useEffect(() => {
    saveLocationPreference(state.locationPreference);
  }, [state.locationPreference]);

  // ── Data publik (real-time) ────────────────────────────────────────────────
  useEffect(() => {
    const onError = (label: string) => (err: unknown) => {
      console.error(`[InfoRaya] Gagal memuat ${label}:`, err);
      showToast(friendlyError(err));
    };
    let firstReportSnapshot = true;

    const unsubs: Unsubscribe[] = [
      onSnapshot(
        collection(db, 'demonstrations'),
        (s) => setState((p) => ({ ...p, demonstrations: docsOf<Demonstration>(s) })),
        onError('informasi aksi')
      ),
      onSnapshot(
        collection(db, 'briefs'),
        (s) => setState((p) => ({ ...p, briefs: docsOf<SituationBrief>(s) })),
        onError('ringkasan situasi')
      ),
      onSnapshot(
        collection(db, 'facilities'),
        (s) => setState((p) => ({ ...p, facilities: docsOf<PublicFacility>(s) })),
        onError('fasilitas')
      ),
      onSnapshot(
        query(
          collection(db, 'reports'),
          where('verificationStatus', 'in', PUBLIC_REPORT_STATUSES),
          orderBy('createdAt', 'desc'),
          limit(REPORT_LIMIT)
        ),
        (s) => {
          setPublicReports(docsOf<CommunityReport>(s));
          if (firstReportSnapshot) {
            firstReportSnapshot = false;
            return;
          }
          // Laporan baru dari orang lain → peringatan untuk lokasi tersimpan milik saya
          const uid = auth.currentUser?.uid;
          if (!uid) return;
          s.docChanges().forEach((change) => {
            if (change.type !== 'added') return;
            const report = { ...change.doc.data(), id: change.doc.id } as unknown as CommunityReport;
            if (report.authorUid === uid) return;
            const alert = buildSavedLocationAlert(report, stateRef.current.savedLocations);
            if (!alert) return;
            const alertId = `alert-${report.id}`;
            const ref = doc(db, 'users', uid, 'notifications', alertId);
            getDoc(ref)
              .then((existing) => (existing.exists() ? undefined : setDoc(ref, { ...withoutId(alert) })))
              .catch((err) => console.error('[InfoRaya] Gagal membuat notifikasi:', err));
          });
        },
        onError('laporan warga')
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [showToast]);

  // Laporan yang ditolak hanya dimuat untuk staf
  useEffect(() => {
    if (!isStaff) {
      setRejectedReports([]);
      return;
    }
    return onSnapshot(
      query(
        collection(db, 'reports'),
        where('verificationStatus', '==', 'rejected'),
        orderBy('createdAt', 'desc'),
        limit(REPORT_LIMIT)
      ),
      (s) => setRejectedReports(docsOf<CommunityReport>(s)),
      (err) => console.error('[InfoRaya] Gagal memuat laporan ditolak:', err)
    );
  }, [isStaff]);

  // ── Sesi login & data milik pengguna ───────────────────────────────────────
  useEffect(() => {
    let userUnsubs: Unsubscribe[] = [];
    let staffListening = false;

    const clearUserListeners = () => {
      userUnsubs.forEach((u) => u());
      userUnsubs = [];
      staffListening = false;
    };

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      clearUserListeners();
      if (!user) {
        setState((p) => ({
          ...p,
          currentUsername: null,
          accounts: [],
          savedLocations: [],
          savedReportIds: [],
          notifications: [],
        }));
        return;
      }

      const uid = user.uid;
      userUnsubs.push(
        onSnapshot(
          doc(db, 'users', uid),
          (snap) => {
            if (!snap.exists()) return; // profil belum dibuat (sedang proses daftar)
            const data = snap.data();
            if (data.status === 'suspended') {
              void signOut(auth);
              showToast('Akun Anda sedang dinonaktifkan oleh moderator.');
              return;
            }
            const account = {
              ...data,
              id: uid,
              emailVerified: user.emailVerified,
            } as unknown as UserAccount;
            setState((p) => ({
              ...p,
              currentUsername: account.username,
              savedReportIds: Array.isArray(data.savedReportIds) ? data.savedReportIds : [],
              accounts: [account, ...p.accounts.filter((a) => a.id !== account.id)],
            }));

            // Staf boleh melihat daftar pengguna (untuk panel admin)
            if (!staffListening && (data.role === 'admin' || data.role === 'moderator')) {
              staffListening = true;
              userUnsubs.push(
                onSnapshot(
                  collection(db, 'users'),
                  (all) =>
                    setState((p) => ({
                      ...p,
                      accounts: docsOf<UserAccount>(all).map((a) =>
                        a.id === uid ? { ...a, emailVerified: user.emailVerified } : a
                      ),
                    })),
                  (err) => console.error('[InfoRaya] Gagal memuat daftar pengguna:', err)
                )
              );
            }
          },
          (err) => console.error('[InfoRaya] Gagal memuat profil:', err)
        )
      );
      userUnsubs.push(
        onSnapshot(
          collection(db, 'users', uid, 'savedLocations'),
          (s) => setState((p) => ({ ...p, savedLocations: docsOf<SavedLocation>(s) })),
          (err) => console.error('[InfoRaya] Gagal memuat lokasi tersimpan:', err)
        )
      );
      userUnsubs.push(
        onSnapshot(
          query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc'), limit(50)),
          (s) => setState((p) => ({ ...p, notifications: docsOf<AppNotification>(s) })),
          (err) => console.error('[InfoRaya] Gagal memuat notifikasi:', err)
        )
      );
    });

    return () => {
      unsubAuth();
      clearUserListeners();
    };
  }, [showToast]);

  // ── Autentikasi ────────────────────────────────────────────────────────────
  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast('Berhasil masuk.');
        return { ok: true, message: 'Berhasil masuk.' };
      } catch (err) {
        return { ok: false, message: authErrorMessage(err, 'Gagal masuk. Coba lagi.') };
      }
    },
    [showToast]
  );

  /** Membuat dokumen profil + klaim username unik. Mengembalikan false jika username sudah dipakai. */
  const createProfile = useCallback(
    async (
      uid: string,
      username: string,
      profile: { displayName: string; email: string; emailVerified: boolean }
    ): Promise<boolean> => {
      try {
        // Ditolak Security Rules bila dokumen username sudah ada → username unik
        await setDoc(doc(db, 'usernames', username), { uid });
      } catch {
        return false;
      }
      await setDoc(doc(db, 'users', uid), {
        displayName: profile.displayName,
        username,
        email: profile.email,
        role: 'citizen',
        status: 'active',
        emailVerified: profile.emailVerified,
        avatarColor: AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)],
        initials: getInitials(profile.displayName),
        bio: 'Anggota komunitas Kabar Raya — berbagi informasi kondisi sekitar secara bertanggung jawab.',
        city: 'Jakarta',
        joinedAt: new Date().toISOString(),
        savedReportIds: [],
      });
      return true;
    },
    []
  );

  const register = useCallback(
    async (input: {
      displayName: string;
      username: string;
      email: string;
      password: string;
    }): Promise<ActionResult> => {
      const username = normalizeUsername(input.username);
      let created;
      try {
        created = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      } catch (err) {
        return { ok: false, message: authErrorMessage(err, 'Pendaftaran gagal. Coba lagi.') };
      }
      try {
        const ok = await createProfile(created.user.uid, username, {
          displayName: input.displayName.trim(),
          email: created.user.email ?? input.email.trim(),
          emailVerified: false,
        });
        if (!ok) {
          await created.user.delete();
          return { ok: false, message: 'Username sudah terdaftar.' };
        }
        await sendEmailVerification(created.user).catch(() => undefined);
        showToast('Akun berhasil dibuat. Periksa email Anda untuk verifikasi.');
        return { ok: true, message: 'Pendaftaran berhasil.' };
      } catch (err) {
        console.error('[InfoRaya] Gagal membuat profil:', err);
        await created.user.delete().catch(() => undefined);
        return { ok: false, message: friendlyError(err) };
      }
    },
    [createProfile, showToast]
  );

  const loginWithGoogle = useCallback(async (): Promise<ActionResult> => {
    try {
      const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
      const existing = await getDoc(doc(db, 'users', user.uid));
      if (!existing.exists()) {
        const name = user.displayName?.trim() || 'Warga Kabar Raya';
        const base = 'user' + user.uid.slice(0, 8).toLowerCase();
        const ok =
          (await createProfile(user.uid, base, {
            displayName: name,
            email: user.email ?? '',
            emailVerified: true,
          })) ||
          (await createProfile(user.uid, `user${user.uid.slice(0, 14).toLowerCase()}`, {
            displayName: name,
            email: user.email ?? '',
            emailVerified: true,
          }));
        if (!ok) {
          await signOut(auth);
          return { ok: false, message: 'Gagal membuat profil. Coba lagi.' };
        }
      }
      showToast('Berhasil masuk dengan Google.');
      return { ok: true, message: 'Berhasil masuk dengan Google.' };
    } catch (err) {
      return { ok: false, message: authErrorMessage(err, 'Gagal masuk dengan Google.') };
    }
  }, [createProfile, showToast]);

  const verifyCurrentEmail = useCallback(async (): Promise<ActionResult> => {
    const user = auth.currentUser;
    if (!user) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };
    try {
      await user.reload();
      if (!auth.currentUser?.emailVerified) {
        return {
          ok: false,
          message: 'Email belum terverifikasi. Klik tautan di email Anda, lalu coba lagi.',
        };
      }
      setState((p) => ({
        ...p,
        accounts: p.accounts.map((a) => (a.id === user.uid ? { ...a, emailVerified: true } : a)),
      }));
      showToast('Email terverifikasi.');
      return { ok: true, message: 'Email terverifikasi.' };
    } catch (err) {
      return { ok: false, message: authErrorMessage(err, 'Gagal memeriksa status verifikasi.') };
    }
  }, [showToast]);

  const resendVerificationEmail = useCallback(async (): Promise<ActionResult> => {
    const user = auth.currentUser;
    if (!user) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };
    try {
      await sendEmailVerification(user);
      showToast('Tautan verifikasi dikirim ulang. Periksa kotak masuk dan folder spam.');
      return { ok: true, message: 'Tautan verifikasi dikirim.' };
    } catch (err) {
      return {
        ok: false,
        message:
          errorCode(err) === 'auth/too-many-requests'
            ? 'Terlalu sering meminta tautan. Tunggu beberapa menit.'
            : 'Gagal mengirim tautan verifikasi.',
      };
    }
  }, [showToast]);

  const logout = useCallback(() => {
    void signOut(auth);
    showToast('Anda telah keluar.');
  }, [showToast]);

  const updateProfile = useCallback(
    (input: { displayName: string; bio: string; city: string }): ActionResult => {
      const uid = auth.currentUser?.uid;
      if (!currentUser || !uid) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };
      const trimmedName = input.displayName.trim();
      fail(
        updateDoc(doc(db, 'users', uid), {
          displayName: trimmedName,
          initials: getInitials(trimmedName),
          bio: input.bio.trim(),
          city: input.city.trim(),
        })
      );
      showToast('Profil berhasil diperbarui.');
      return { ok: true, message: 'Profil diperbarui.' };
    },
    [currentUser, fail, showToast]
  );

  const updateProfilePhoto = useCallback(
    async (photoURL: string, thumbURL: string): Promise<ActionResult> => {
      const uid = auth.currentUser?.uid;
      if (!currentUser || !uid) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };
      if (
        !photoURL.startsWith('data:image/') ||
        !thumbURL.startsWith('data:image/') ||
        photoURL.length > MAX_AVATAR_FULL_CHARS ||
        thumbURL.length > MAX_AVATAR_THUMB_CHARS
      ) {
        return { ok: false, message: 'Ukuran foto terlalu besar. Coba pilih foto lain.' };
      }

      try {
        // 1) Foto utama di profil pribadi (wajib berhasil)
        await updateDoc(doc(db, 'users', uid), { photoURL });
      } catch (err) {
        console.error('Gagal menyimpan foto profil:', err);
        return { ok: false, message: 'Foto belum tersimpan. Periksa koneksi Anda lalu coba lagi.' };
      }

      // 2) Thumbnail publik agar foto tampil di laporan & komentar (tidak menggagalkan langkah 1)
      let publicOk = true;
      try {
        await setDoc(doc(db, 'publicAvatars', currentUser.username), {
          uid,
          photoURL: thumbURL,
          updatedAt: new Date().toISOString(),
        });
        setCachedAvatar(currentUser.username, thumbURL);
      } catch (err) {
        publicOk = false;
        console.warn('Thumbnail publik belum bisa disimpan (aturan Firestore belum diperbarui?):', err);
      }

      showToast(
        publicOk
          ? 'Foto profil berhasil diperbarui.'
          : 'Foto tersimpan, tetapi belum tampil di laporan. Perbarui aturan Firestore.'
      );
      return { ok: true, message: 'Foto profil diperbarui.' };
    },
    [currentUser, showToast]
  );

  const removeProfilePhoto = useCallback(async (): Promise<ActionResult> => {
    const uid = auth.currentUser?.uid;
    if (!currentUser || !uid) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };

    try {
      await updateDoc(doc(db, 'users', uid), { photoURL: deleteField() });
    } catch (err) {
      console.error('Gagal menghapus foto profil:', err);
      return { ok: false, message: 'Foto belum terhapus. Periksa koneksi Anda lalu coba lagi.' };
    }

    try {
      await deleteDoc(doc(db, 'publicAvatars', currentUser.username));
    } catch (err) {
      console.warn('Thumbnail publik tidak dapat dihapus:', err);
    }
    setCachedAvatar(currentUser.username, null);
    showToast('Foto profil dihapus.');
    return { ok: true, message: 'Foto profil dihapus.' };
  }, [currentUser, showToast]);

  // ── Laporan warga ──────────────────────────────────────────────────────────
  const createReport = useCallback(
    (input: {
      category: ReportCategory;
      locationName: string;
      areaTag: string;
      content: string;
      reportedAt?: string;
      evidenceNote?: string;
      imageUrl?: string;
      imageCaption?: string;
    }): ActionResult => {
      const uid = auth.currentUser?.uid;
      if (!currentUser || !uid) {
        return { ok: false, message: 'Anda harus masuk untuk menerbitkan laporan.' };
      }
      const now = new Date().toISOString();
      const parsedReportedAt = input.reportedAt ? new Date(input.reportedAt) : null;
      const effectiveTimestamp =
        parsedReportedAt && !Number.isNaN(parsedReportedAt.getTime())
          ? parsedReportedAt.toISOString()
          : now;
      const coords = AREA_COORDS[input.areaTag] ?? { lat: -6.1925, lng: 106.8229 };
      const jitter = (Math.random() - 0.5) * 0.003;
      const ref = doc(collection(db, 'reports'));

      const newReport: Omit<CommunityReport, 'id'> = {
        authorUid: uid,
        author: toPublicAuthor(currentUser),
        category: input.category,
        locationName: input.locationName.trim(),
        areaTag: input.areaTag,
        coordinates: { lat: coords.lat + jitter, lng: coords.lng + jitter },
        content: input.content.trim(),
        evidenceNote: input.evidenceNote?.trim() || undefined,
        imageUrl: input.imageUrl,
        imageCaption: input.imageCaption,
        verificationStatus: 'pending',
        createdAt: effectiveTimestamp,
        updatedAt: now,
        confirmedByUsernames: [currentUser.username],
        comments: [],
        flaggedCount: 0,
        flagReasons: [],
      };
      fail(setDoc(ref, newReport));

      showToast('Laporan diterbitkan dengan status Menunggu Verifikasi.');
      return {
        ok: true,
        message: 'Laporan berhasil dikirim dan menunggu peninjauan moderator.',
        createdId: ref.id,
      };
    },
    [currentUser, fail, showToast]
  );

  const addComment = useCallback(
    (reportId: string, content: string): ActionResult => {
      if (!currentUser) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk menambahkan komentar.' };
      }
      const trimmed = content.trim();
      if (trimmed.length < 3) {
        return { ok: false, message: 'Komentar minimal 3 karakter.' };
      }
      fail(
        updateDoc(doc(db, 'reports', reportId), {
          comments: arrayUnion({
            id: `cmt-${Date.now()}`,
            reportId,
            author: toPublicAuthor(currentUser),
            content: trimmed,
            createdAt: new Date().toISOString(),
          }),
        })
      );
      showToast('Komentar ditambahkan.');
      return { ok: true, message: 'Komentar berhasil dikirim.' };
    },
    [currentUser, fail, showToast]
  );

  const updateReport = useCallback(
    (reportId: string, input: ReportEditInput): ActionResult => {
      if (!currentUser || !auth.currentUser) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk mengedit laporan.' };
      }
      const existing = reportsRef.current.find((r) => r.id === reportId);
      if (!existing) return { ok: false, message: 'Laporan tidak ditemukan.' };
      if (!canEditReport(currentUser, existing)) {
        return { ok: false, message: 'Anda hanya dapat mengedit laporan milik Anda yang belum ditolak.' };
      }

      let coordinates;
      if (input.areaTag !== existing.areaTag) {
        const base = AREA_COORDS[input.areaTag] ?? { lat: -6.1925, lng: 106.8229 };
        const jitter = (Math.random() - 0.5) * 0.003;
        coordinates = { lat: base.lat + jitter, lng: base.lng + jitter };
      }

      const { set, remove } = buildReportEditPatch(existing, input, new Date().toISOString(), coordinates);
      const payload: Record<string, unknown> = { ...set };
      remove.forEach((field) => {
        payload[field] = deleteField();
      });
      fail(updateDoc(doc(db, 'reports', reportId), payload));

      showToast(
        existing.verificationStatus === 'pending'
          ? 'Perubahan laporan disimpan.'
          : 'Perubahan disimpan. Laporan kembali Menunggu Verifikasi.'
      );
      return { ok: true, message: 'Laporan diperbarui.' };
    },
    [currentUser, fail, showToast]
  );

  const updateComment = useCallback(
    (reportId: string, commentId: string, content: string): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Masuk terlebih dahulu untuk mengedit komentar.' };
      const check = validateCommentText(content);
      if (!check.valid) return { ok: false, message: check.message };

      const user = currentUser;
      fail(
        runTransaction(db, async (tx) => {
          const ref = doc(db, 'reports', reportId);
          const snap = await tx.get(ref);
          if (!snap.exists()) throw new Error('Laporan tidak ditemukan.');
          const comments = (snap.data().comments ?? []) as CommunityReport['comments'];
          const target = comments.find((c) => c.id === commentId);
          if (!target || !canEditComment(user, target)) throw new Error('Komentar tidak dapat diedit.');
          tx.update(ref, { comments: applyCommentEdit(comments, commentId, content, new Date().toISOString()) });
        })
      );
      showToast('Komentar diperbarui.');
      return { ok: true, message: 'Komentar diperbarui.' };
    },
    [currentUser, fail, showToast]
  );

  const deleteComment = useCallback(
    (reportId: string, commentId: string): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Masuk terlebih dahulu untuk menghapus komentar.' };
      const user = currentUser;
      fail(
        runTransaction(db, async (tx) => {
          const ref = doc(db, 'reports', reportId);
          const snap = await tx.get(ref);
          if (!snap.exists()) throw new Error('Laporan tidak ditemukan.');
          const comments = (snap.data().comments ?? []) as CommunityReport['comments'];
          const target = comments.find((c) => c.id === commentId);
          if (!target || !canDeleteComment(user, target)) throw new Error('Komentar tidak dapat dihapus.');
          tx.update(ref, { comments: removeCommentById(comments, commentId) });
        })
      );
      showToast('Komentar dihapus.');
      return { ok: true, message: 'Komentar dihapus.' };
    },
    [currentUser, fail, showToast]
  );

  const toggleConfirm = useCallback(
    (reportId: string): ActionResult => {
      if (!currentUser) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk mengonfirmasi laporan.' };
      }
      const report = reportsRef.current.find((r) => r.id === reportId);
      const has = report?.confirmedByUsernames.includes(currentUser.username) ?? false;
      fail(
        updateDoc(doc(db, 'reports', reportId), {
          confirmedByUsernames: has
            ? arrayRemove(currentUser.username)
            : arrayUnion(currentUser.username),
        })
      );
      return { ok: true, message: 'Status konfirmasi diperbarui.' };
    },
    [currentUser, fail]
  );

  const flagReport = useCallback(
    (reportId: string, reason: string): ActionResult => {
      if (!currentUser) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk melaporkan penyalahgunaan.' };
      }
      fail(
        updateDoc(doc(db, 'reports', reportId), {
          flaggedCount: increment(1),
          flagReasons: arrayUnion(reason),
        })
      );
      showToast('Laporan telah diteruskan ke antrean moderasi.');
      return { ok: true, message: 'Pengaduan dicatat.' };
    },
    [currentUser, fail, showToast]
  );

  const toggleSaveReport = useCallback(
    (reportId: string): ActionResult => {
      const uid = auth.currentUser?.uid;
      if (!currentUser || !uid) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk menyimpan laporan.' };
      }
      const exists = stateRef.current.savedReportIds.includes(reportId);
      fail(
        updateDoc(doc(db, 'users', uid), {
          savedReportIds: exists ? arrayRemove(reportId) : arrayUnion(reportId),
        })
      );
      showToast(exists ? 'Laporan dihapus dari Tersimpan.' : 'Laporan disimpan ke daftar Tersimpan.');
      return { ok: true, message: 'Diperbarui.' };
    },
    [currentUser, fail, showToast]
  );

  // ── Lokasi tersimpan & notifikasi ──────────────────────────────────────────
  const addSavedLocation = useCallback(
    (input: { label: string; areaTag: string; addressNote: string }): ActionResult => {
      const uid = auth.currentUser?.uid;
      if (!currentUser || !uid) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk menyimpan lokasi pantauan.' };
      }
      const label = input.label.trim();
      if (label.length < 3) {
        return { ok: false, message: 'Nama lokasi minimal 3 karakter.' };
      }
      const coords = AREA_COORDS[input.areaTag] ?? { lat: -6.1925, lng: 106.8229 };
      const now = new Date().toISOString();
      const locRef = doc(collection(db, 'users', uid, 'savedLocations'));
      const notifRef = doc(collection(db, 'users', uid, 'notifications'));
      const newLoc: Omit<SavedLocation, 'id'> = {
        label,
        areaTag: input.areaTag,
        addressNote: input.addressNote.trim() || `Pantauan kawasan ${input.areaTag}`,
        coordinates: coords,
        alertsEnabled: true,
        savedAt: now,
      };
      const welcome: Omit<AppNotification, 'id'> = {
        title: `Lokasi Pantauan Ditambahkan: ${label}`,
        body: `Anda akan menerima peringatan ketika ada laporan baru di kawasan ${input.areaTag}.`,
        areaTag: input.areaTag,
        severity: 'info',
        createdAt: now,
        read: false,
      };
      const batch = writeBatch(db);
      batch.set(locRef, newLoc);
      batch.set(notifRef, welcome);
      fail(batch.commit());
      showToast(`Lokasi "${label}" disimpan untuk Public Impact Alert.`);
      return { ok: true, message: 'Lokasi berhasil disimpan.' };
    },
    [currentUser, fail, showToast]
  );

  const removeSavedLocation = useCallback(
    (id: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      fail(deleteDoc(doc(db, 'users', uid, 'savedLocations', id)));
      showToast('Lokasi pantauan dihapus.');
    },
    [fail, showToast]
  );

  const toggleLocationAlert = useCallback(
    (id: string) => {
      const uid = auth.currentUser?.uid;
      const loc = stateRef.current.savedLocations.find((l) => l.id === id);
      if (!uid || !loc) return;
      fail(updateDoc(doc(db, 'users', uid, 'savedLocations', id), { alertsEnabled: !loc.alertsEnabled }));
    },
    [fail]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      fail(updateDoc(doc(db, 'users', uid, 'notifications', id), { read: true }));
    },
    [fail]
  );

  const markAllNotificationsRead = useCallback(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const unread = stateRef.current.notifications.filter((n) => !n.read);
    if (unread.length > 0) {
      const batch = writeBatch(db);
      unread.forEach((n) => batch.update(doc(db, 'users', uid, 'notifications', n.id), { read: true }));
      fail(batch.commit());
    }
    showToast('Semua notifikasi ditandai sudah dibaca.');
  }, [fail, showToast]);

  // ── Operasi admin ──────────────────────────────────────────────────────────
  const moderateReport = useCallback(
    (reportId: string, status: VerificationStatus, reviewNote?: string): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak. Memerlukan peran Admin.' };
      const now = new Date().toISOString();
      const note = reviewNote?.trim();
      fail(
        updateDoc(doc(db, 'reports', reportId), {
          verificationStatus: status,
          updatedAt: now,
          reviewedAt: now,
          ...(reviewNote !== undefined ? { reviewNote: note || '' } : {}),
        })
      );
      showToast(`Status laporan diperbarui menjadi ${VERIFICATION_STATUS_META[status].label}.`);
      return { ok: true, message: 'Status moderasi disimpan.' };
    },
    [isAdmin, fail, showToast]
  );

  const deleteReport = useCallback(
    (reportId: string): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Masuk terlebih dahulu untuk menghapus laporan.' };
      const existing = reportsRef.current.find((r) => r.id === reportId);
      if (!existing) return { ok: false, message: 'Laporan tidak ditemukan.' };
      if (!canDeleteReport(currentUser, existing)) {
        return { ok: false, message: 'Akses ditolak. Anda hanya dapat menghapus laporan milik Anda.' };
      }
      fail(deleteDoc(doc(db, 'reports', reportId)));
      showToast('Laporan dihapus.');
      return { ok: true, message: 'Laporan dihapus.' };
    },
    [currentUser, fail, showToast]
  );

  const updateUserRoleAndStatus = useCallback(
    (userId: string, updates: { role?: UserRole; status?: 'active' | 'suspended' }): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      const target = stateRef.current.accounts.find((a) => a.id === userId);
      if (updates.role !== undefined && updates.role !== target?.role) {
        const message =
          'Peran hanya dapat diubah lewat script: npx tsx scripts/set-role.ts <email> <admin|moderator|citizen>.';
        showToast(message);
        return { ok: false, message };
      }
      if (updates.status !== undefined) {
        fail(updateDoc(doc(db, 'users', userId), { status: updates.status }));
        showToast('Status pengguna berhasil diperbarui.');
      }
      return { ok: true, message: 'Pengguna diperbarui.' };
    },
    [isAdmin, fail, showToast]
  );

  const upsertDemonstration = useCallback(
    (demo: Omit<Demonstration, 'id'> & { id?: string }): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      const ref = demo.id ? doc(db, 'demonstrations', demo.id) : doc(collection(db, 'demonstrations'));
      fail(setDoc(ref, withoutId(demo)));
      showToast('Data informasi aksi berhasil disimpan.');
      return { ok: true, message: 'Tersimpan.' };
    },
    [isAdmin, fail, showToast]
  );

  const toggleArchiveDemonstration = useCallback(
    (demoId: string): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      const demo = stateRef.current.demonstrations.find((d) => d.id === demoId);
      fail(
        updateDoc(doc(db, 'demonstrations', demoId), {
          archived: !demo?.archived,
          lastUpdatedAt: new Date().toISOString(),
        })
      );
      showToast('Status arsip informasi aksi diperbarui.');
      return { ok: true, message: 'Diperbarui.' };
    },
    [isAdmin, fail, showToast]
  );

  const deleteDemonstration = useCallback(
    (demoId: string): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      fail(deleteDoc(doc(db, 'demonstrations', demoId)));
      showToast('Entri informasi aksi dihapus.');
      return { ok: true, message: 'Dihapus.' };
    },
    [isAdmin, fail, showToast]
  );

  const upsertBrief = useCallback(
    (brief: Omit<SituationBrief, 'id'> & { id?: string }): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      const now = new Date().toISOString();
      const ref = brief.id ? doc(db, 'briefs', brief.id) : doc(collection(db, 'briefs'));
      fail(
        setDoc(ref, {
          ...withoutId(brief),
          publishedAt: brief.publishedAt || now,
          updatedAt: now,
        })
      );
      showToast('Ringkasan situasi berhasil disimpan.');
      return { ok: true, message: 'Ringkasan tersimpan.' };
    },
    [isAdmin, fail, showToast]
  );

  const deleteBrief = useCallback(
    (briefId: string): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      fail(deleteDoc(doc(db, 'briefs', briefId)));
      showToast('Ringkasan situasi dihapus.');
      return { ok: true, message: 'Ringkasan dihapus.' };
    },
    [isAdmin, fail, showToast]
  );

  const upsertFacility = useCallback(
    (facility: Omit<PublicFacility, 'id'> & { id?: string }): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      const ref = facility.id ? doc(db, 'facilities', facility.id) : doc(collection(db, 'facilities'));
      fail(setDoc(ref, withoutId(facility)));
      showToast('Data fasilitas publik berhasil disimpan.');
      return { ok: true, message: 'Tersimpan.' };
    },
    [isAdmin, fail, showToast]
  );

  const deleteFacility = useCallback(
    (facilityId: string): ActionResult => {
      if (!isAdmin) return { ok: false, message: 'Akses ditolak.' };
      fail(deleteDoc(doc(db, 'facilities', facilityId)));
      showToast('Fasilitas publik dihapus.');
      return { ok: true, message: 'Dihapus.' };
    },
    [isAdmin, fail, showToast]
  );

  // ── Lokasi pengguna (tersimpan di perangkat ini) ───────────────────────────
  const selectManualLocation = useCallback(
    (loc: DiscoverableLocation) => {
      setState((prev) => ({
        ...prev,
        locationPreference: {
          mode: 'manual',
          areaLabel: loc.label,
          city: loc.city,
          areaTag: loc.areaTag,
          approxCoordinates: loc.coordinates,
          permissionDenied: prev.locationPreference.permissionDenied,
          updatedAt: new Date().toISOString(),
        },
      }));
      showToast(`Lokasi dipilih: ${loc.label}`);
    },
    [showToast]
  );

  const selectGeolocationArea = useCallback(
    (loc: DiscoverableLocation) => {
      setState((prev) => ({
        ...prev,
        locationPreference: {
          mode: 'geolocation',
          areaLabel: loc.label,
          city: loc.city,
          areaTag: loc.areaTag,
          approxCoordinates: loc.coordinates,
          permissionDenied: false,
          updatedAt: new Date().toISOString(),
        },
      }));
      showToast(`Lokasi umum terdeteksi: ${loc.label}`);
    },
    [showToast]
  );

  const skipLocationSelection = useCallback(() => {
    setState((prev) => ({
      ...prev,
      locationPreference: {
        mode: 'skipped',
        areaLabel: null,
        city: null,
        areaTag: null,
        approxCoordinates: null,
        permissionDenied: prev.locationPreference.permissionDenied,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const clearLocationSelection = useCallback(() => {
    setState((prev) => ({
      ...prev,
      locationPreference: {
        ...DEFAULT_LOCATION_STATE,
        permissionDenied: prev.locationPreference.permissionDenied,
      },
    }));
    showToast('Pilihan lokasi dihapus.');
  }, [showToast]);

  const markLocationPermissionDenied = useCallback(() => {
    setState((prev) => ({
      ...prev,
      locationPreference: {
        ...prev.locationPreference,
        permissionDenied: true,
      },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    clearLocationPreference();
    setState((prev) => ({ ...prev, locationPreference: DEFAULT_LOCATION_STATE }));
    showToast('Preferensi lokasi di perangkat ini telah diatur ulang.');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        state: exposedState,
        currentUser,
        isAdmin,
        unreadNotificationCount,
        toastMessage,
        showToast,
        login,
        loginWithGoogle,
        register,
        verifyCurrentEmail,
        resendVerificationEmail,
        logout,
        updateProfile,
        updateProfilePhoto,
        removeProfilePhoto,
        createReport,
        updateReport,
        addComment,
        updateComment,
        deleteComment,
        toggleConfirm,
        flagReport,
        toggleSaveReport,
        addSavedLocation,
        removeSavedLocation,
        toggleLocationAlert,
        markNotificationRead,
        markAllNotificationsRead,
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
        selectManualLocation,
        selectGeolocationArea,
        skipLocationSelection,
        clearLocationSelection,
        markLocationPermissionDenied,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp harus digunakan di dalam AppProvider');
  }
  return ctx;
}
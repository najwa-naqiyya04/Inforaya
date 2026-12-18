export type AppRoute =
  | '/'
  | '/beranda'
  | '/peta'
  | '/situasi'
  | '/ringkasan'
  | '/ringkasan-detail'
  | '/rute'
  | '/fasilitas'
  | '/komunitas'
  | '/laporan-detail'
  | '/profil'
  | '/notifikasi'
  | '/masuk'
  | '/daftar'
  | '/lupa-sandi'
  | '/verifikasi-email'
  | '/admin';

export type UserRole = 'citizen' | 'moderator' | 'admin';

export type VerificationStatus = 'verified' | 'pending' | 'rejected' | 'expired';

export type BriefEditorialStatus = 'published' | 'draft' | 'archived';

export type ReportCategory =
  | 'road_closure'
  | 'traffic_congestion'
  | 'transportation_interruption'
  | 'public_facility'
  | 'demonstration_update';

export type FacilityCategory =
  | 'hospital'
  | 'health_center'
  | 'police_station'
  | 'fire_station'
  | 'bus_stop'
  | 'train_station'
  | 'terminal'
  | 'public_service';

export type FacilityOperationalStatus = 'operational' | 'limited' | 'closed' | 'unknown';

export type FacilityAccessStatus = 'normal' | 'limited' | 'diverted';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface DiscoverableLocation {
  id: string;
  label: string;
  city: string;
  district: string;
  areaTag: string | null;
  coordinates: LatLng;
  keywords: string[];
}

export type LocationMode = 'unset' | 'geolocation' | 'manual' | 'skipped';

export interface SelectedLocationState {
  mode: LocationMode;
  areaLabel: string | null;
  city: string | null;
  areaTag: string | null;
  /** General area centroid only — raw user GPS coordinates are never stored or shared publicly. */
  approxCoordinates: LatLng | null;
  permissionDenied: boolean;
  updatedAt: string | null;
}

/**
 * Private user account record (kept strictly in local simulated session/storage,
 * never exposed in public community posts).
 */
export interface UserAccount {
  id: string;
  displayName: string;
  username: string;
  email: string;
  passwordHashSim?: string; // hanya untuk data seed lama; tidak dipakai dengan Firebase Auth
  emailVerified: boolean;
  role: UserRole;
  avatarColor: string;
  initials: string;
  /** Foto profil (data URL JPEG 256px). Kosong = tampilkan inisial. */
  photoURL?: string;
  bio: string;
  city: string;
  joinedAt: string;
  status: 'active' | 'suspended';
}

/**
 * Public-safe author projection embedded in community reports & comments.
 * Explicitly excludes email address, private account info, and internal UID.
 */
export interface PublicAuthor {
  displayName: string;
  username: string;
  initials: string;
  avatarColor: string;
}

export interface BriefSource {
  name: string;
  type: string;
  dateLabel: string;
  note?: string;
}

export interface BriefDevelopmentItem {
  dateLabel: string;
  summary: string;
}

export interface SituationBrief {
  id: string;
  slug: string;
  title: string;
  region: string;
  overview: string;
  background: string;
  publicAspirations: string[];
  latestDevelopments: BriefDevelopmentItem[];
  publicImpact: string;
  relatedActionIds: string[];
  sources: BriefSource[];
  publishedAt: string;
  updatedAt: string;
  editorialStatus: BriefEditorialStatus;
  featured?: boolean;
  coverImage?: string;
  coverCaption?: string;
}

export interface Demonstration {
  id: string;
  title: string;
  locationName: string;
  district: string;
  coordinates: LatLng;
  impactRadiusMeters: number;
  dateLabel: string;
  timeWindow: string;
  reportedCondition: string;
  affectedRoads: string[];
  transitImpact?: string;
  travelConsiderations?: string[];
  sourceName: string;
  sourceType: 'Lembaga Resmi' | 'Pemantauan Media' | 'Laporan Terverifikasi';
  verificationStatus: VerificationStatus;
  lastUpdatedAt: string;
  severity: 'high' | 'medium' | 'low';
  notes: string;
  relatedBriefId?: string;
  archived?: boolean;
}

export interface ReportComment {
  id: string;
  reportId: string;
  author: PublicAuthor;
  content: string;
  createdAt: string;
  /** Terisi bila komentar pernah diedit oleh penulisnya. */
  editedAt?: string;
}

export interface CommunityReport {
  id: string;
  /** UID Firebase pembuat laporan (diisi saat dibuat; dipakai Security Rules). */
  authorUid?: string;
  author: PublicAuthor;
  category: ReportCategory;
  locationName: string;
  areaTag: string;
  coordinates: LatLng;
  content: string;
  imageUrl?: string;
  imageCaption?: string;
  evidenceNote?: string;
  verificationStatus: VerificationStatus;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  /** Terisi bila laporan pernah diedit oleh pembuatnya. */
  editedAt?: string;
  confirmedByUsernames: string[];
  comments: ReportComment[];
  flaggedCount: number;
  flagReasons: string[];
}

export interface PublicFacility {
  id: string;
  name: string;
  category: FacilityCategory;
  address: string;
  district: string;
  coordinates: LatLng;
  operationalStatus: FacilityOperationalStatus;
  accessStatus: FacilityAccessStatus;
  accessNote: string;
  operatingHours: string;
  alternativeEntrance: string;
  emergencyPhone?: string;
  sourceName: string;
  lastUpdatedAt: string;
  nearAreaTag: string;
}

export interface AlternativeRoute {
  id: string;
  origin: string;
  destination: string;
  routeName: string;
  recommended: boolean;
  estimatedMinutes: number;
  distanceKm: number;
  corridorSummary: string;
  roadCondition: 'Lancar' | 'Padat Merayap' | 'Terdampak Pengalihan';
  avoidedAreas: string[];
  advisoryNote: string;
  pathCoordinates: [number, number][];
  lastUpdatedAt: string;
}

export interface SavedLocation {
  id: string;
  label: string;
  areaTag: string;
  addressNote: string;
  coordinates: LatLng;
  alertsEnabled: boolean;
  savedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  areaTag: string;
  relatedReportId?: string;
  relatedDemoId?: string;
  severity: 'info' | 'warning' | 'alert';
  createdAt: string;
  read: boolean;
}

export interface SimulatedAppState {
  accounts: UserAccount[];
  currentUsername: string | null;
  demonstrations: Demonstration[];
  briefs: SituationBrief[];
  reports: CommunityReport[];
  facilities: PublicFacility[];
  savedLocations: SavedLocation[];
  savedReportIds: string[];
  notifications: AppNotification[];
  locationPreference: SelectedLocationState;
}
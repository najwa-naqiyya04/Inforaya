import {
  BriefEditorialStatus,
  FacilityAccessStatus,
  FacilityCategory,
  FacilityOperationalStatus,
  PublicAuthor,
  ReportCategory,
  UserAccount,
  VerificationStatus,
} from '../types';

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  road_closure: 'Penutupan Jalan',
  traffic_congestion: 'Kepadatan Lalu Lintas',
  transportation_interruption: 'Gangguan Transportasi',
  public_facility: 'Fasilitas Publik',
  demonstration_update: 'Kondisi Aksi',
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; textClass: string; borderClass: string; bgSoftClass: string }
> = {
  verified: {
    label: 'Terverifikasi',
    textClass: 'text-[#157A3D]',
    borderClass: 'border-[#157A3D]/30',
    bgSoftClass: 'bg-[#157A3D]/8',
  },
  pending: {
    label: 'Menunggu Verifikasi',
    textClass: 'text-[#9A6700]',
    borderClass: 'border-[#9A6700]/35',
    bgSoftClass: 'bg-[#9A6700]/10',
  },
  rejected: {
    label: 'Ditolak',
    textClass: 'text-[#D92D20]',
    borderClass: 'border-[#D92D20]/30',
    bgSoftClass: 'bg-[#FCE8EA]',
  },
  expired: {
    label: 'Kedaluwarsa',
    textClass: 'text-[#595959]',
    borderClass: 'border-[#171717]/20',
    bgSoftClass: 'bg-[#F3F3F3]',
  },
};

export const BRIEF_STATUS_META: Record<
  BriefEditorialStatus,
  { label: string; textClass: string; borderClass: string; bgSoftClass: string }
> = {
  published: {
    label: 'Dipublikasikan',
    textClass: 'text-[#157A3D]',
    borderClass: 'border-[#157A3D]/30',
    bgSoftClass: 'bg-[#157A3D]/8',
  },
  draft: {
    label: 'Draf Editorial',
    textClass: 'text-[#9A6700]',
    borderClass: 'border-[#9A6700]/35',
    bgSoftClass: 'bg-[#9A6700]/10',
  },
  archived: {
    label: 'Diarsipkan',
    textClass: 'text-[#595959]',
    borderClass: 'border-[#171717]/20',
    bgSoftClass: 'bg-[#F3F3F3]',
  },
};

export const FACILITY_CATEGORY_LABELS: Record<FacilityCategory, string> = {
  hospital: 'Rumah Sakit',
  health_center: 'Puskesmas',
  police_station: 'Kantor Polisi',
  fire_station: 'Pemadam Kebakaran',
  bus_stop: 'Halte Bus',
  train_station: 'Stasiun & MRT',
  terminal: 'Terminal',
  public_service: 'Layanan Publik',
};

export const FACILITY_OPERATIONAL_META: Record<
  FacilityOperationalStatus,
  { label: string; textClass: string; borderClass: string; bgSoftClass: string }
> = {
  operational: {
    label: 'Beroperasi Normal',
    textClass: 'text-[#157A3D]',
    borderClass: 'border-[#157A3D]/30',
    bgSoftClass: 'bg-[#157A3D]/8',
  },
  limited: {
    label: 'Layanan Terbatas',
    textClass: 'text-[#9A6700]',
    borderClass: 'border-[#9A6700]/35',
    bgSoftClass: 'bg-[#9A6700]/10',
  },
  closed: {
    label: 'Tutup Sementara',
    textClass: 'text-[#D92D20]',
    borderClass: 'border-[#D92D20]/30',
    bgSoftClass: 'bg-[#FCE8EA]',
  },
  unknown: {
    label: 'Status Belum Dikonfirmasi',
    textClass: 'text-[#595959]',
    borderClass: 'border-[#171717]/20',
    bgSoftClass: 'bg-[#F3F3F3]',
  },
};

export const FACILITY_ACCESS_META: Record<
  FacilityAccessStatus,
  { label: string; textClass: string }
> = {
  normal: { label: 'Akses Normal', textClass: 'text-[#157A3D]' },
  limited: { label: 'Akses Terbatas', textClass: 'text-[#9A6700]' },
  diverted: { label: 'Akses Dialihkan', textClass: 'text-[#D92D20]' },
};

const ID_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatTimeWib(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const dayNum = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  const day = Number.isNaN(dayNum) ? '' : String(dayNum);
  const monthIdx = Number(parts.find((p) => p.type === 'month')?.value ?? '1') - 1;
  const hours = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minutes = parts.find((p) => p.type === 'minute')?.value ?? '00';

  return `${day} ${ID_MONTHS[monthIdx] ?? ''} · ${hours}.${minutes} WIB`;
}

export function formatDateId(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(date);

  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  const monthIdx = Number(parts.find((p) => p.type === 'month')?.value ?? '1') - 1;
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  return `${day} ${ID_MONTHS[monthIdx] ?? ''} ${year}`.trim();
}

export function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Projects a private UserAccount into a public-safe PublicAuthor.
 * Strictly strips email, internal user id, password hash, and private info.
 */
export function toPublicAuthor(account: UserAccount): PublicAuthor {
  return {
    displayName: account.displayName,
    username: account.username,
    initials: account.initials,
    avatarColor: account.avatarColor,
  };
}

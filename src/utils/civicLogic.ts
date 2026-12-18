import {
  AlternativeRoute,
  AppNotification,
  BriefEditorialStatus,
  CommunityReport,
  FacilityCategory,
  PublicFacility,
  ReportCategory,
  SavedLocation,
  SituationBrief,
  UserAccount,
  VerificationStatus,
} from '../types';

export interface ReportFilterOptions {
  category?: ReportCategory | 'all';
  status?: VerificationStatus | 'all';
  searchQuery?: string;
  areaTag?: string | 'all';
  onlySavedIds?: string[];
  onlyAuthorUsername?: string;
}

export interface SituationBriefFilterOptions {
  searchQuery?: string;
  region?: string | 'all';
  status?: BriefEditorialStatus | 'all';
  includeNonPublished?: boolean;
}

export function filterSituationBriefs(
  briefs: SituationBrief[],
  options: SituationBriefFilterOptions = {}
): SituationBrief[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();

  return briefs
    .filter((brief) => {
      if (!options.includeNonPublished && brief.editorialStatus !== 'published') {
        return false;
      }
      if (options.status && options.status !== 'all' && brief.editorialStatus !== options.status) {
        return false;
      }
      if (options.region && options.region !== 'all' && brief.region !== options.region) {
        return false;
      }
      if (q) {
        const haystack = [
          brief.title,
          brief.region,
          brief.overview,
          brief.background,
          brief.publicImpact,
          ...brief.publicAspirations,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function filterReports(
  reports: CommunityReport[],
  options: ReportFilterOptions
): CommunityReport[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();

  return reports.filter((report) => {
    if (options.category && options.category !== 'all' && report.category !== options.category) {
      return false;
    }
    if (
      options.status &&
      options.status !== 'all' &&
      report.verificationStatus !== options.status
    ) {
      return false;
    }
    if (options.areaTag && options.areaTag !== 'all' && report.areaTag !== options.areaTag) {
      return false;
    }
    if (options.onlySavedIds && !options.onlySavedIds.includes(report.id)) {
      return false;
    }
    if (options.onlyAuthorUsername && report.author.username !== options.onlyAuthorUsername) {
      return false;
    }
    if (q) {
      const haystack = [
        report.content,
        report.locationName,
        report.areaTag,
        report.author.displayName,
        report.author.username,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function toggleReportConfirmation(
  report: CommunityReport,
  username: string
): CommunityReport {
  const alreadyConfirmed = report.confirmedByUsernames.includes(username);
  const nextConfirmers = alreadyConfirmed
    ? report.confirmedByUsernames.filter((u) => u !== username)
    : [...report.confirmedByUsernames, username];

  return {
    ...report,
    confirmedByUsernames: nextConfirmers,
  };
}

export function filterFacilities(
  facilities: PublicFacility[],
  category: FacilityCategory | 'all',
  searchQuery: string
): PublicFacility[] {
  const q = searchQuery.trim().toLowerCase();
  return facilities.filter((facility) => {
    if (category !== 'all' && facility.category !== category) {
      return false;
    }
    if (q) {
      const haystack = [
        facility.name,
        facility.address,
        facility.district,
        facility.accessNote,
        facility.nearAreaTag,
        facility.sourceName,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function findAlternativeRoutes(
  allRoutes: AlternativeRoute[],
  origin: string,
  destination: string
): AlternativeRoute[] {
  const exact = allRoutes.filter(
    (r) =>
      r.origin.toLowerCase() === origin.toLowerCase() &&
      r.destination.toLowerCase() === destination.toLowerCase()
  );
  if (exact.length > 0) return exact;

  // Dynamic simulated synthesis if user picks an unlisted origin/destination pair
  if (!origin.trim() || !destination.trim() || origin === destination) {
    return [];
  }

  return [
    {
      id: `sim-route-${origin.slice(0, 6)}-${destination.slice(0, 6)}-a`,
      origin,
      destination,
      routeName: `Rute Simulasi A — Koridor Lingkar Luar Menuju ${destination.split('(')[0].trim()}`,
      recommended: true,
      estimatedMinutes: 31,
      distanceKm: 10.2,
      corridorSummary: `${origin.split('(')[0].trim()} → Jl. K.H. Mas Mansyur → Jl. Cideng / Menteng → ${destination.split('(')[0].trim()}`,
      roadCondition: 'Lancar',
      avoidedAreas: ['Kawasan Patung Kuda', 'Jl. Gatot Subroto Senayan'],
      advisoryNote:
        'Rute disusun secara simulasi untuk menghindari koridor utama yang dilaporkan padat. Kondisi aktual dapat berubah sewaktu-waktu.',
      pathCoordinates: [
        [-6.2245, 106.8085],
        [-6.2055, 106.8145],
        [-6.1912, 106.8195],
        [-6.1782, 106.8265],
      ],
      lastUpdatedAt: new Date().toISOString(),
    },
    {
      id: `sim-route-${origin.slice(0, 6)}-${destination.slice(0, 6)}-b`,
      origin,
      destination,
      routeName: `Rute Simulasi B — Opsi Integrasi MRT / KRL Terdekat`,
      recommended: false,
      estimatedMinutes: 25,
      distanceKm: 9.4,
      corridorSummary: `Akses Stasiun MRT / KRL terdekat dari ${origin.split('(')[0].trim()} → Transit Dukuh Atas → ${destination.split('(')[0].trim()}`,
      roadCondition: 'Lancar',
      avoidedAreas: ['Seluruh pengalihan permukaan Thamrin–Merdeka'],
      advisoryNote:
        'Transportasi berbasis rel tidak terdampak langsung penutupan jalan permukaan (data simulasi).',
      pathCoordinates: [
        [-6.2245, 106.8085],
        [-6.2024, 106.8235],
        [-6.1919, 106.8231],
        [-6.1774, 106.8306],
      ],
      lastUpdatedAt: new Date().toISOString(),
    },
  ];
}

export function buildSavedLocationAlert(
  report: CommunityReport,
  savedLocations: SavedLocation[]
): AppNotification | null {
  const matched = savedLocations.find(
    (loc) => loc.alertsEnabled && loc.areaTag === report.areaTag
  );
  if (!matched) return null;

  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Laporan Baru di Lokasi Tersimpan: ${matched.label}`,
    body: `@${report.author.username} melaporkan kondisi di ${report.locationName}: "${report.content.slice(0, 110)}${report.content.length > 110 ? '...' : ''}"`,
    areaTag: report.areaTag,
    relatedReportId: report.id,
    severity: report.category === 'road_closure' ? 'alert' : 'warning',
    createdAt: report.createdAt,
    read: false,
  };
}

export function canAccessAdmin(account: UserAccount | null): boolean {
  if (!account) return false;
  return account.role === 'admin' && account.status === 'active';
}

export function moderateReportStatus(
  reports: CommunityReport[],
  reportId: string,
  nextStatus: VerificationStatus,
  timestampIso: string,
  reviewNote?: string
): CommunityReport[] {
  return reports.map((r) =>
    r.id === reportId
      ? {
          ...r,
          verificationStatus: nextStatus,
          updatedAt: timestampIso,
          reviewedAt: timestampIso,
          reviewNote: reviewNote !== undefined ? reviewNote.trim() || undefined : r.reviewNote,
        }
      : r
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  FileText,
  MessageSquareText,
  PenSquare,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ConfirmDialog,
  DemoNotice,
  PageHeader,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { ReportCard } from '../../components/community/ReportCard';
import { ReportSubmissionModal } from '../../components/community/ReportSubmissionModal';
import { JakartaLeafletMap } from '../../components/map/JakartaLeafletMap';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { JAKARTA_AREAS } from '../../data/mockData';
import { ReportCategory, VerificationStatus } from '../../types';
import { filterReports } from '../../utils/civicLogic';
import { REPORT_CATEGORY_LABELS } from '../../utils/formatters';

type CommunityTab = 'feed' | 'my_reports' | 'saved';

export function CommunityPage() {
  const {
    state,
    currentUser,
    addSavedLocation,
    removeSavedLocation,
    toggleLocationAlert,
  } = useApp();
  const { navigate, routeContext, clearRouteContext } = useRouter();

  const [activeTab, setActiveTab] = useState<CommunityTab>('feed');
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newLocLabel, setNewLocLabel] = useState('');
  const [newLocArea, setNewLocArea] = useState<string>(JAKARTA_AREAS[0]);
  const [locError, setLocError] = useState<string | null>(null);
  const [pendingDeleteLoc, setPendingDeleteLoc] = useState<{ id: string; label: string } | null>(
    null
  );

  useEffect(() => {
    if (routeContext?.communityTab) {
      setActiveTab(routeContext.communityTab);
    }
    if (routeContext?.openReportComposer) {
      setActiveTab('feed');
      setIsModalOpen(true);
    }
    if (routeContext?.communityTab || routeContext?.openReportComposer) {
      clearRouteContext();
    }
  }, [routeContext, clearRouteContext]);

  useEffect(() => {
    if (!currentUser && activeTab !== 'feed') {
      setActiveTab('feed');
    }
  }, [currentUser, activeTab]);

  const activeDemonstrations = useMemo(
    () => state.demonstrations.filter((d) => !d.archived),
    [state.demonstrations]
  );

  const filteredReports = useMemo(() => {
    return filterReports(state.reports, {
      category: categoryFilter,
      status: statusFilter,
      searchQuery,
      onlySavedIds: activeTab === 'saved' && currentUser ? state.savedReportIds : undefined,
      onlyAuthorUsername:
        activeTab === 'my_reports' && currentUser ? currentUser.username : undefined,
    });
  }, [
    state.reports,
    state.savedReportIds,
    currentUser,
    categoryFilter,
    statusFilter,
    searchQuery,
    activeTab,
  ]);

  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addSavedLocation({
      label: newLocLabel,
      areaTag: newLocArea,
      addressNote: `Pantauan aktif kawasan ${newLocArea}`,
    });
    if (!res.ok) {
      setLocError(res.message);
      return;
    }
    setNewLocLabel('');
    setLocError(null);
  };

  const myReportsCount = currentUser
    ? state.reports.filter((r) => r.author.username === currentUser.username).length
    : 0;

  const viewTabs: {
    id: CommunityTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = currentUser
    ? [
        { id: 'feed', label: 'Semua Laporan', icon: MessageSquareText, count: state.reports.length },
        { id: 'my_reports', label: 'Laporan Saya', icon: FileText, count: myReportsCount },
        { id: 'saved', label: 'Tersimpan', icon: Bookmark, count: state.savedReportIds.length },
      ]
    : [{ id: 'feed', label: 'Semua Laporan Warga', icon: MessageSquareText, count: state.reports.length }];

  return (
    <main className="bg-[#F3F3F3] py-6 pb-20 sm:py-10">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[{ label: 'Beranda', to: '/beranda' }, { label: 'Laporan Warga' }]}
          eyebrow={currentUser ? `Ruang Partisipasi · @${currentUser.username}` : 'Partisipasi Publik'}
          title="Laporan Warga"
          description="Baca pembaruan kondisi lapangan dari warga secara terbuka, periksa status verifikasinya, atau kirim laporan baru lengkap dengan bukti foto."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {currentUser && !currentUser.emailVerified && (
                <button
                  type="button"
                  onClick={() => navigate('/verifikasi-email')}
                  className="rounded-md border border-[#E60012] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-semibold text-[#E60012] hover:bg-[#E60012] hover:text-white transition-colors"
                >
                  Verifikasi Email
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#E60012] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0"
              >
                <PenSquare className="h-4 w-4" aria-hidden="true" />
                <span>Tulis Laporan Baru</span>
              </button>
            </div>
          }
        />

        <DemoNotice text="Laporan warga pada prototipe ini merupakan data simulasi. Setiap laporan baru selalu berstatus Menunggu Verifikasi hingga ditinjau pengelola." />

        {/* Reporting-Focused Tabs (Profile moved to dedicated /profil page) */}
        <div
          role="tablist"
          aria-label="Tampilan laporan warga"
          className="flex items-center overflow-x-auto rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-1.5 sm:px-2"
        >
          {viewTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#E60012] text-[#171717]'
                    : 'border-transparent text-[#595959] hover:text-[#171717]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-[#E60012]' : 'text-[#777777]'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-xs text-[#595959] tabular-nums">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Unified 2-Column Editorial Layout (8 + 4) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-7">
          {/* MAIN COLUMN: Search, Filters & Report Listing */}
          <div className="space-y-5 lg:col-span-8">
            {/* Search & Filter Toolbar */}
            <div className="space-y-3 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-3.5 sm:p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <label htmlFor="feed-search" className="sr-only">
                    Cari laporan berdasarkan lokasi atau kata kunci
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                    aria-hidden="true"
                  />
                  <input
                    id="feed-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari ruas jalan, kawasan, atau @username..."
                    className="w-full min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] py-2 pl-10 pr-3.5 text-xs sm:text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter status verifikasi laporan"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | 'all')}
                  className="min-h-[42px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2 text-xs font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="verified">Terverifikasi</option>
                  <option value="pending">Menunggu Verifikasi</option>
                  <option value="rejected">Ditolak</option>
                  <option value="expired">Kedaluwarsa</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    categoryFilter === 'all'
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                >
                  Semua Kategori
                </button>
                {(Object.keys(REPORT_CATEGORY_LABELS) as ReportCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#171717] text-white'
                        : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                    }`}
                  >
                    {REPORT_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            {/* Report List */}
            <div className="space-y-4">
              {filteredReports.length === 0 ? (
                <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-8 sm:p-10 text-center">
                  <p className="text-base font-bold text-[#171717]">
                    Belum ada laporan pada tampilan ini.
                  </p>
                  <p className="mt-1 text-xs text-[#595959]">
                    Coba ubah filter pencarian atau bagikan laporan baru untuk membantu warga
                    sekitar.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {(searchQuery || categoryFilter !== 'all' || statusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setCategoryFilter('all');
                          setStatusFilter('all');
                        }}
                        className="rounded-md bg-[#171717] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors"
                      >
                        Reset Semua Filter
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#E60012] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                    >
                      <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buat Laporan</span>
                    </button>
                  </div>
                </div>
              ) : (
                filteredReports.map((report) => <ReportCard key={report.id} report={report} />)
              )}
            </div>
          </div>

          {/* RIGHT SUPPORTIVE RAIL */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Compact Jakarta Map */}
            <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] px-4 sm:px-5 py-3.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Peta Ringkas Jakarta
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/peta')}
                  className="text-xs font-semibold text-[#E60012] hover:underline"
                >
                  Peta Penuh →
                </button>
              </div>
              <div className="p-3">
                <JakartaLeafletMap
                  demonstrations={activeDemonstrations}
                  reports={state.reports}
                  heightClass="h-[200px]"
                  compact
                />
              </div>
            </section>

            {/* Active Civic Actions Summary */}
            <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] px-4 sm:px-5 py-3.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Titik Aksi Terpantau
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/ringkasan')}
                  className="text-xs font-semibold text-[#595959] hover:text-[#171717]"
                >
                  Ringkasan →
                </button>
              </div>
              <ul className="divide-y divide-[#E2E2E2] px-4 sm:px-5">
                {activeDemonstrations.map((demo) => (
                  <li key={demo.id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/situasi', { context: { focusSituationId: demo.id } })
                      }
                      className="group block w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#E60012]">
                          {demo.district}
                        </span>
                        <VerificationLabel status={demo.verificationStatus} compact />
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#171717] group-hover:text-[#E60012] transition-colors">
                        {demo.locationName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#595959] tabular-nums">
                        {demo.timeWindow}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Saved Locations Overview (Signed-in only) */}
            {currentUser && (
              <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
                <div className="flex items-center justify-between border-b border-[#E2E2E2] px-4 sm:px-5 py-3.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                    Lokasi Tersimpan ({state.savedLocations.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/notifikasi')}
                    className="text-xs font-semibold text-[#595959] hover:text-[#171717]"
                  >
                    Notifikasi →
                  </button>
                </div>

                <div className="p-4">
                  <ul className="space-y-2">
                    {state.savedLocations.map((loc) => (
                      <li
                        key={loc.id}
                        className="flex items-start justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#171717]">{loc.label}</p>
                          <p className="text-[11px] text-[#595959]">{loc.areaTag}</p>
                          <button
                            type="button"
                            onClick={() => toggleLocationAlert(loc.id)}
                            className={`mt-1 text-[11px] font-semibold ${
                              loc.alertsEnabled ? 'text-[#157A3D]' : 'text-[#595959]'
                            }`}
                          >
                            {loc.alertsEnabled ? 'Peringatan Aktif' : 'Peringatan Dijeda'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteLoc({ id: loc.id, label: loc.label })}
                          aria-label={`Hapus lokasi tersimpan ${loc.label}`}
                          className="rounded-md p-1.5 text-[#595959] hover:bg-[#FFFFFF] hover:text-[#D92D20] transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <form
                    onSubmit={handleAddLocation}
                    className="mt-4 space-y-2.5 border-t border-[#E2E2E2] pt-4"
                  >
                    <label
                      htmlFor="quick-loc-label"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Tambah Lokasi Pantauan
                    </label>
                    <input
                      id="quick-loc-label"
                      type="text"
                      value={newLocLabel}
                      onChange={(e) => setNewLocLabel(e.target.value)}
                      placeholder="Mis. Kampus Salemba"
                      className="w-full min-h-[38px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <select
                      aria-label="Pilih kawasan untuk lokasi tersimpan"
                      value={newLocArea}
                      onChange={(e) => setNewLocArea(e.target.value)}
                      className="w-full min-h-[38px] rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3 py-2 text-xs font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    >
                      {JAKARTA_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                    {locError && <p className="text-xs font-semibold text-[#D92D20]">{locError}</p>}
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md bg-[#171717] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Simpan Lokasi</span>
                    </button>
                  </form>
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>

      {/* Report Submission Modal */}
      <ReportSubmissionModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />

      <ConfirmDialog
        open={Boolean(pendingDeleteLoc)}
        title="Hapus Lokasi Tersimpan?"
        description={
          pendingDeleteLoc
            ? `Lokasi "${pendingDeleteLoc.label}" akan dihapus dari daftar pantauan notifikasi Anda.`
            : ''
        }
        confirmLabel="Ya, Hapus Lokasi"
        onCancel={() => setPendingDeleteLoc(null)}
        onConfirm={() => {
          if (pendingDeleteLoc) {
            removeSavedLocation(pendingDeleteLoc.id);
          }
          setPendingDeleteLoc(null);
        }}
      />
    </main>
  );
}

import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, FileCheck2, MapPin, Search } from 'lucide-react';
import {
  BriefStatusLabel,
  DemoNotice,
  EditorialImage,
  PageHeader,
} from '../../components/common/CommonUi';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { filterSituationBriefs } from '../../utils/civicLogic';
import { formatDateId, formatTimeWib } from '../../utils/formatters';

export function SituationBriefsPage() {
  const { state } = useApp();
  const { navigate } = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('all');

  const publishedBriefs = useMemo(
    () => filterSituationBriefs(state.briefs, { includeNonPublished: false }),
    [state.briefs]
  );

  const regions = useMemo(() => {
    const set = new Set<string>();
    publishedBriefs.forEach((b) => set.add(b.region));
    return Array.from(set);
  }, [publishedBriefs]);

  const filteredBriefs = useMemo(
    () =>
      filterSituationBriefs(state.briefs, {
        includeNonPublished: false,
        region: regionFilter,
        searchQuery,
      }),
    [state.briefs, regionFilter, searchQuery]
  );

  const featuredBrief = useMemo(() => {
    if (searchQuery.trim() || regionFilter !== 'all') return null;
    return filteredBriefs.find((b) => b.featured) ?? filteredBriefs[0] ?? null;
  }, [filteredBriefs, searchQuery, regionFilter]);

  const listedBriefs = useMemo(() => {
    if (!featuredBrief) return filteredBriefs;
    return filteredBriefs.filter((b) => b.id !== featuredBrief.id);
  }, [filteredBriefs, featuredBrief]);

  const openBrief = (briefId: string) => {
    navigate('/ringkasan-detail', { context: { focusBriefId: briefId } });
  };

  return (
    <main className="bg-[#F3F3F3] py-8 pb-24 sm:py-10">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[{ label: 'Beranda', to: '/beranda' }, { label: 'Ringkasan Situasi' }]}
          eyebrow="Konteks Publik Terkurasi"
          title="Ringkasan Situasi"
          description="Baca latar belakang, aspirasi publik, perkembangan terbaru, dan rujukan sumber secara terstruktur dan netral—bukan umpan berita yang bising."
          actions={
            <button
              type="button"
              onClick={() => navigate('/peta')}
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#171717] hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="h-4 w-4 text-[#E60012]" aria-hidden="true" />
              <span>Buka Peta Situasi</span>
            </button>
          }
        />

        <DemoNotice text="Ringkasan situasi pada prototipe ini merupakan contoh kurasi redaksional simulasi untuk memperlihatkan struktur informasi publik yang netral dan terverifikasi sumbernya." />

        {/* Featured Lead Brief */}
        {featuredBrief && (
          <article className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {featuredBrief.coverImage && (
                <div className="lg:col-span-5">
                  <EditorialImage
                    src={featuredBrief.coverImage}
                    alt={featuredBrief.coverCaption ?? featuredBrief.title}
                    className="h-full"
                    imgClassName="aspect-[16/10] lg:aspect-auto lg:h-full"
                  />
                </div>
              )}
              <div
                className={`flex flex-col justify-between p-6 sm:p-8 ${
                  featuredBrief.coverImage ? 'lg:col-span-7' : 'lg:col-span-12'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-mono font-semibold uppercase tracking-wider text-[#E60012]">
                        Ringkasan Utama
                      </span>
                      <span className="text-[#777777]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-semibold text-[#171717]">{featuredBrief.region}</span>
                    </div>
                    <BriefStatusLabel status={featuredBrief.editorialStatus} />
                  </div>

                  <h2 className="mt-3 text-xl font-extrabold leading-snug tracking-tight text-[#171717] sm:text-2xl">
                    {featuredBrief.title}
                  </h2>

                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#404040]">
                    {featuredBrief.overview}
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-4 border-t border-[#E2E2E2] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#595959]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                      <span>Terbit {formatDateId(featuredBrief.publishedAt)}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      Diperbarui {formatTimeWib(featuredBrief.updatedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#171717] tabular-nums">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                      <span>{featuredBrief.sources.length} sumber</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openBrief(featuredBrief.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Baca Ringkasan Lengkap</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}

        {/* Filter & Search Bar */}
        <section
          aria-label="Filter ringkasan situasi"
          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="brief-search" className="sr-only">
                Cari ringkasan situasi berdasarkan topik, wilayah, atau dampak
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                aria-hidden="true"
              />
              <input
                id="brief-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari topik aksi, koridor jalan, atau dampak publik..."
                className="w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] py-2.5 pl-10 pr-3.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRegionFilter('all')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  regionFilter === 'all'
                    ? 'bg-[#171717] text-white'
                    : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                }`}
              >
                Semua Wilayah
              </button>
              {regions.map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    regionFilter === region
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Editorial Index of Situation Briefs */}
        <section
          aria-label="Indeks ringkasan situasi"
          className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] px-6 py-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#595959]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#171717]">
                {featuredBrief ? 'Ringkasan Situasi Lainnya' : 'Hasil Pencarian Ringkasan Situasi'}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#595959] tabular-nums">
              {filteredBriefs.length} ringkasan terbit · Urutan terbaru
            </span>
          </div>

          {listedBriefs.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base font-bold text-[#171717]">
                {filteredBriefs.length === 0
                  ? 'Tidak ada ringkasan situasi yang cocok dengan pencarian Anda.'
                  : 'Seluruh ringkasan yang tersedia telah ditampilkan pada bagian utama di atas.'}
              </p>
              {(searchQuery || regionFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setRegionFilter('all');
                  }}
                  className="mt-4 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                >
                  Reset Pencarian &amp; Filter
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E2E2]">
              {listedBriefs.map((brief) => {
                const relatedCount = brief.relatedActionIds.filter((id) =>
                  state.demonstrations.some((d) => d.id === id && !d.archived)
                ).length;

                return (
                  <li key={brief.id} className="p-6 transition-colors hover:bg-[#F3F3F3]/40">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="max-w-3xl space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono font-semibold text-[#E60012]">
                            {brief.region}
                          </span>
                          <span className="text-[#777777]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#595959] tabular-nums">
                            Terbit {formatDateId(brief.publishedAt)}
                          </span>
                          <span className="text-[#777777]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-[#595959] tabular-nums">
                            Diperbarui {formatTimeWib(brief.updatedAt)}
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold leading-snug text-[#171717]">
                          <button
                            type="button"
                            onClick={() => openBrief(brief.id)}
                            className="text-left hover:text-[#E60012] transition-colors"
                          >
                            {brief.title}
                          </button>
                        </h3>

                        <p className="text-sm leading-relaxed text-[#595959]">{brief.overview}</p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#595959]">
                          <BriefStatusLabel status={brief.editorialStatus} />
                          <span className="tabular-nums">
                            {brief.sources.length} sumber rujukan
                          </span>
                          <span className="tabular-nums">
                            {relatedCount} titik aksi terkait di peta
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 lg:pt-1">
                        <button
                          type="button"
                          onClick={() => openBrief(brief.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#171717] hover:text-white transition-colors whitespace-nowrap"
                        >
                          <span>Baca Ringkasan</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

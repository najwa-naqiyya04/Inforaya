import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  FileText,
  MapPin,
  Route,
} from 'lucide-react';
import {
  BriefStatusLabel,
  DemoNotice,
  EditorialImage,
  VerificationLabel,
} from '../../components/common/CommonUi';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { filterSituationBriefs } from '../../utils/civicLogic';
import { formatDateId, formatTimeWib } from '../../utils/formatters';

export function SituationBriefDetailPage() {
  const { state } = useApp();
  const { navigate, routeContext } = useRouter();

  const publishedBriefs = useMemo(
    () => filterSituationBriefs(state.briefs, { includeNonPublished: false }),
    [state.briefs]
  );

  const brief = useMemo(() => {
    const queryId = new URLSearchParams(window.location.search).get('id');
    const targetId = routeContext?.focusBriefId ?? queryId;
    if (targetId) {
      const exact = state.briefs.find((b) => b.id === targetId);
      if (exact) return exact;
    }
    return publishedBriefs[0] ?? state.briefs[0] ?? null;
  }, [state.briefs, publishedBriefs, routeContext?.focusBriefId]);

  const relatedActions = useMemo(() => {
    if (!brief) return [];
    return state.demonstrations.filter(
      (demo) => !demo.archived && brief.relatedActionIds.includes(demo.id)
    );
  }, [brief, state.demonstrations]);

  const otherBriefs = useMemo(() => {
    if (!brief) return [];
    return publishedBriefs.filter((b) => b.id !== brief.id).slice(0, 3);
  }, [brief, publishedBriefs]);

  if (!brief) {
    return (
      <main className="bg-[#F3F3F3] py-12 pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-8 text-center">
            <h1 className="text-xl font-extrabold text-[#171717]">
              Ringkasan Situasi Tidak Ditemukan
            </h1>
            <p className="mt-2 text-sm text-[#595959]">
              Ringkasan yang Anda cari mungkin telah diarsipkan atau belum diterbitkan.
            </p>
            <button
              type="button"
              onClick={() => navigate('/ringkasan')}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Ringkasan Situasi</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#F3F3F3] py-8 pb-24 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Top Navigation Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/ringkasan')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Semua Ringkasan Situasi</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/peta')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
          >
            <MapPin className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
            <span>Lihat Peta Situasi</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* MAIN EDITORIAL ARTICLE COLUMN (Comfortable reading width) */}
          <article className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 sm:p-10 lg:col-span-8">
            <div className="mx-auto max-w-3xl">
              {/* 1. TITLE & METADATA */}
              <header className="border-b border-[#E2E2E2] pb-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono font-semibold uppercase tracking-wider text-[#E60012]">
                      Ringkasan Situasi
                    </span>
                    <span className="text-[#777777]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-[#171717]">{brief.region}</span>
                  </div>
                  <BriefStatusLabel status={brief.editorialStatus} />
                </div>

                <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#171717] sm:text-3xl">
                  {brief.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#595959]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>Diterbitkan {formatDateId(brief.publishedAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>Diperbarui {formatTimeWib(brief.updatedAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <FileText className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>{brief.sources.length} sumber rujukan</span>
                  </span>
                </div>

                <div className="mt-5">
                  <DemoNotice
                    compact
                    text="Catatan Prototipe: Ringkasan ini merupakan konten simulasi untuk memperlihatkan format dokumentasi konteks publik yang terstruktur dan netral."
                  />
                </div>
              </header>

              {brief.coverImage && (
                <div className="mt-6">
                  <EditorialImage
                    src={brief.coverImage}
                    alt={brief.coverCaption ?? brief.title}
                    caption={brief.coverCaption}
                    imgClassName="aspect-[16/9] rounded-md border border-[#E2E2E2]"
                  />
                </div>
              )}

              {/* 2. OVERVIEW */}
              <section id="ringkasan" className="mt-8 space-y-2.5">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  01 · Ringkasan
                </h2>
                <p className="text-base leading-relaxed font-medium text-[#171717]">
                  {brief.overview}
                </p>
              </section>

              {/* 3. BACKGROUND */}
              <section id="latar-belakang" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-2.5">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  02 · Latar Belakang
                </h2>
                <p className="text-[15px] leading-relaxed text-[#404040]">{brief.background}</p>
              </section>

              {/* 4. PUBLIC ASPIRATIONS */}
              <section id="aspirasi-publik" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  03 · Aspirasi Publik yang Disampaikan
                </h2>
                <p className="text-xs text-[#595959]">
                  Dirangkum secara netral dari rilis pernyataan publik dan pemberitaan terbuka:
                </p>
                <ul className="space-y-2.5">
                  {brief.publicAspirations.map((point, idx) => (
                    <li
                      key={`${brief.id}-asp-${idx}`}
                      className="flex items-start gap-3 rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/60 px-4 py-3 text-sm leading-relaxed text-[#171717]"
                    >
                      <span className="font-mono text-xs font-bold text-[#595959] pt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 5. LATEST DEVELOPMENTS */}
              <section id="perkembangan" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  04 · Perkembangan Terbaru
                </h2>
                <ol className="divide-y divide-[#E2E2E2] rounded-md border border-[#E2E2E2]">
                  {brief.latestDevelopments.map((item, idx) => (
                    <li key={`${brief.id}-dev-${idx}`} className="p-4 sm:flex sm:gap-5">
                      <span className="block shrink-0 font-mono text-xs font-semibold text-[#595959] sm:w-44 tabular-nums">
                        {item.dateLabel}
                      </span>
                      <p className="mt-1 text-sm leading-relaxed text-[#171717] sm:mt-0">
                        {item.summary}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 6. PUBLIC IMPACT */}
              <section id="dampak-publik" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  05 · Dampak Publik &amp; Aksesibilitas
                </h2>
                <p className="text-[15px] leading-relaxed text-[#404040]">{brief.publicImpact}</p>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/rute')}
                    className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                  >
                    <Route className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
                    <span>Bandingkan Rute Alternatif</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/fasilitas')}
                    className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                    <span>Cek Status Fasilitas Publik</span>
                  </button>
                </div>
              </section>

              {/* 7. RELATED CIVIC ACTIONS */}
              <section id="aksi-terkait" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  06 · Aksi Publik Terkait ({relatedActions.length})
                </h2>

                {relatedActions.length === 0 ? (
                  <p className="rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/60 px-4 py-3 text-sm text-[#595959]">
                    Saat ini belum ada titik aksi aktif yang ditautkan langsung pada ringkasan ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {relatedActions.map((action) => (
                      <div
                        key={action.id}
                        className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#595959]">
                            {action.district} · {action.timeWindow}
                          </span>
                          <VerificationLabel status={action.verificationStatus} compact />
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-[#171717]">{action.title}</h3>
                        <p className="mt-1 text-xs text-[#595959]">{action.locationName}</p>
                        <p className="mt-2 text-sm leading-relaxed text-[#404040]">
                          {action.reportedCondition}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#E2E2E2] pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              navigate('/situasi', { context: { focusSituationId: action.id } })
                            }
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#E60012] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                          >
                            <span>Lihat Detail Aksi</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate('/peta', { context: { focusDemoId: action.id } })
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                          >
                            <MapPin className="h-3.5 w-3.5 text-[#E60012]" aria-hidden="true" />
                            <span>Buka di Peta Situasi</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 8. SOURCES & REFERENCES */}
              <section id="sumber-referensi" className="mt-8 border-t border-[#E2E2E2] pt-7 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  07 · Sumber &amp; Referensi ({brief.sources.length})
                </h2>
                <ul className="divide-y divide-[#E2E2E2] rounded-md border border-[#E2E2E2] bg-[#F3F3F3]/50">
                  {brief.sources.map((src, idx) => (
                    <li key={`${brief.id}-src-${idx}`} className="p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-bold text-[#171717]">{src.name}</p>
                        <span className="font-mono text-xs text-[#595959] tabular-nums">
                          {src.dateLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-[#595959]">{src.type}</p>
                      {src.note && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#404040]">{src.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </article>

          {/* COMPACT EDITORIAL SIDEBAR */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-20">
            {/* Section Index */}
            <nav
              aria-label="Daftar bagian ringkasan"
              className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                Struktur Ringkasan
              </p>
              <ol className="mt-3 space-y-1.5 text-xs font-medium text-[#404040]">
                {[
                  { href: '#ringkasan', label: '01 · Ringkasan' },
                  { href: '#latar-belakang', label: '02 · Latar Belakang' },
                  { href: '#aspirasi-publik', label: '03 · Aspirasi Publik' },
                  { href: '#perkembangan', label: '04 · Perkembangan Terbaru' },
                  { href: '#dampak-publik', label: '05 · Dampak Publik' },
                  { href: '#aksi-terkait', label: '06 · Aksi Publik Terkait' },
                  { href: '#sumber-referensi', label: '07 · Sumber & Referensi' },
                ].map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="block rounded-md px-2.5 py-1.5 hover:bg-[#F3F3F3] hover:text-[#171717] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/* Other Situation Briefs */}
            {otherBriefs.length > 0 && (
              <section className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                  Ringkasan Situasi Lainnya
                </p>
                <ul className="mt-3 divide-y divide-[#E2E2E2]">
                  {otherBriefs.map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/ringkasan-detail', { context: { focusBriefId: item.id } })
                        }
                        className="group block w-full text-left"
                      >
                        <p className="font-mono text-[11px] font-semibold text-[#E60012]">
                          {item.region}
                        </p>
                        <p className="mt-1 text-sm font-bold leading-snug text-[#171717] group-hover:text-[#E60012] transition-colors">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-[#595959] tabular-nums">
                          Diperbarui {formatTimeWib(item.updatedAt)}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

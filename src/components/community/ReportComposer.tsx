import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ImagePlus, Send } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { EDITORIAL_IMAGES, JAKARTA_AREAS } from '../../data/mockData';
import { ReportCategory } from '../../types';
import { REPORT_CATEGORY_LABELS } from '../../utils/formatters';
import { validateReportInput } from '../../utils/validation';
import { UserAvatar } from '../common/CommonUi';

export function ReportComposer({
  inputRef,
  onPublished,
}: {
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  onPublished?: (createdId?: string) => void;
}) {
  const { currentUser, createReport } = useApp();
  const { navigate } = useRouter();

  const [category, setCategory] = useState<ReportCategory>('traffic_congestion');
  const [areaTag, setAreaTag] = useState<string>(JAKARTA_AREAS[0]);
  const [locationName, setLocationName] = useState('');
  const [content, setContent] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [attachSamplePhoto, setAttachSamplePhoto] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedReportId, setSubmittedReportId] = useState<string | null>(null);

  if (!currentUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateReportInput({ locationName, areaTag, content });
    setErrors(check.errors);
    if (!check.valid) return;

    const res = createReport({
      category,
      areaTag,
      locationName,
      content,
      evidenceNote: evidenceNote.trim() || undefined,
      imageUrl: attachSamplePhoto ? EDITORIAL_IMAGES.communitySkybridge : undefined,
      imageCaption: attachSamplePhoto
        ? 'Lampiran dokumentasi ilustratif (simulasi prototipe).'
        : undefined,
    });

    if (res.ok) {
      setLocationName('');
      setContent('');
      setEvidenceNote('');
      setAttachSamplePhoto(false);
      setErrors({});
      setSubmittedReportId(res.createdId ?? null);
      onPublished?.(res.createdId);
    }
  };

  return (
    <section
      aria-label="Buat laporan situasi masyarakat"
      className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-6 sm:p-7"
    >
      {submittedReportId && (
        <div
          role="status"
          className="mb-5 flex flex-col gap-3 rounded-md border border-[#157A3D]/30 bg-[#F3F3F3] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#157A3D]" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-bold text-[#171717]">
                Laporan Diterima — Status: Menunggu Verifikasi
              </p>
              <p className="mt-0.5 text-[#595959]">
                Laporan Anda sudah tercatat dan akan ditinjau tim moderasi sebelum ditandai
                terverifikasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate('/laporan-detail', { context: { focusReportId: submittedReportId } })
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lihat Detail Laporan</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex items-start gap-4">
       <UserAvatar username={currentUser.username} initials={currentUser.initials} color={currentUser.avatarColor} />
        <form onSubmit={handleSubmit} noValidate className="min-w-0 flex-1 space-y-4">
          <div className="border-b border-[#E2E2E2] pb-3">
            <h2 className="text-sm font-bold text-[#171717]">Kirim Laporan Situasi Baru</h2>
            <p className="mt-0.5 text-xs text-[#595959]">
              Terbit atas nama <span className="font-semibold text-[#171717]">@{currentUser.username}</span>{' '}
              · Status awal selalu <span className="font-semibold text-[#9A6700]">Menunggu Verifikasi</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="composer-category"
                className="block text-xs font-semibold text-[#171717]"
              >
                Kategori Laporan
              </label>
              <select
                id="composer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              >
                {(Object.keys(REPORT_CATEGORY_LABELS) as ReportCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {REPORT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="composer-area" className="block text-xs font-semibold text-[#171717]">
                Kawasan Jakarta
              </label>
              <select
                id="composer-area"
                value={areaTag}
                onChange={(e) => setAreaTag(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              >
                {JAKARTA_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="composer-location" className="block text-xs font-semibold text-[#171717]">
              Titik Lokasi Spesifik
            </label>
            <input
              id="composer-location"
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="Contoh: Simpang Jl. M.H. Thamrin depan Sarinah"
              className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.locationName && (
              <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.locationName}</p>
            )}
          </div>

          <div>
            <label htmlFor="composer-content" className="block text-xs font-semibold text-[#171717]">
              Detail Kondisi Lapangan
            </label>
            <textarea
              ref={inputRef}
              id="composer-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan kondisi jalan, pengalihan arus, atau status akses fasilitas publik secara jelas dan netral..."
              className="mt-1 w-full resize-none rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#D92D20]">{errors.content ?? ''}</span>
              <span className="font-mono text-[#595959] tabular-nums">
                {content.length}/500 karakter
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="composer-evidence" className="block text-xs font-semibold text-[#171717]">
              Bukti Pendukung / Catatan Pengamatan (Opsional)
            </label>
            <input
              id="composer-evidence"
              type="text"
              value={evidenceNote}
              onChange={(e) => setEvidenceNote(e.target.value)}
              placeholder="Contoh: Pengamatan langsung pukul 10.15 WIB dari halte sisi timur, pengalihan oleh petugas."
              className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-xs text-[#171717] placeholder:text-[#777777] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setAttachSamplePhoto((v) => !v)}
              aria-pressed={attachSamplePhoto}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                attachSamplePhoto
                  ? 'border-[#171717] bg-[#171717] text-white'
                  : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:bg-[#F3F3F3]'
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {attachSamplePhoto ? 'Foto Simulasi Terlampir' : 'Lampirkan Foto Simulasi'}
              </span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kirim Laporan</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

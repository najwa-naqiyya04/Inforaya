import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookmarkCheck,
  CheckCheck,
  Info,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog, DemoNotice, PageHeader } from '../../components/common/CommonUi';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { JAKARTA_AREAS } from '../../data/mockData';
import { formatTimeWib } from '../../utils/formatters';

export function NotificationsPage() {
  const {
    state,
    currentUser,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    addSavedLocation,
    removeSavedLocation,
    toggleLocationAlert,
  } = useApp();
  const { navigate } = useRouter();

  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [locLabel, setLocLabel] = useState('');
  const [locArea, setLocArea] = useState<string>(JAKARTA_AREAS[0]);
  const [locNote, setLocNote] = useState('');
  const [locError, setLocError] = useState<string | null>(null);
  const [pendingDeleteLoc, setPendingDeleteLoc] = useState<{ id: string; label: string } | null>(
    null
  );

  if (!currentUser) {
    return (
      <main className="bg-[#F3F3F3] py-10 sm:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-7 sm:p-10">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E2E2] pb-4">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#595959]">
                Notifikasi Dampak Lokasi
              </span>
              <Lock className="h-4 w-4 text-[#595959]" aria-hidden="true" />
            </div>
            <div className="mt-6 inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3] text-[#171717]">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#171717]">
              Notifikasi Dampak untuk Lokasi Penting Anda
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#595959]">
              Masuk terlebih dahulu untuk menyimpan lokasi rutin Anda (seperti kantor, sekolah, atau
              stasiun) dan menerima pemberitahuan saat ada laporan relevan di sekitar area tersebut.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/masuk', { redirectAfterAuth: '/notifikasi' })}
                className="inline-flex items-center gap-2 rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
              >
                <span>Masuk ke Kabar Raya</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/daftar', { redirectAfterAuth: '/notifikasi' })}
                className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#171717] hover:border-[#171717] transition-colors"
              >
                Buat Akun Baru
              </button>
              <button
                type="button"
                onClick={() => navigate('/beranda')}
                className="rounded-md px-4 py-2.5 text-sm font-semibold text-[#595959] hover:text-[#171717] transition-colors"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const displayedNotifications =
    filterMode === 'unread'
      ? state.notifications.filter((n) => !n.read)
      : state.notifications;

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addSavedLocation({
      label: locLabel,
      areaTag: locArea,
      addressNote: locNote,
    });
    if (!res.ok) {
      setLocError(res.message);
      return;
    }
    setLocLabel('');
    setLocNote('');
    setLocError(null);
  };

  return (
    <main className="bg-[#F3F3F3] py-8 pb-24 sm:py-10">
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <PageHeader
          breadcrumbs={[{ label: 'Beranda', to: '/beranda' }, { label: 'Notifikasi' }]}
          eyebrow={`Peringatan Dampak Personal · @${currentUser.username}`}
          title="Notifikasi & Lokasi Tersimpan"
          description="Pantau pemberitahuan ketika ada laporan situasi atau pembaruan aksi di sekitar lokasi penting yang Anda simpan."
          actions={
            <>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                disabled={unreadNotificationCount === 0}
                className="inline-flex items-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                <span>Tandai Semua Dibaca</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/komunitas')}
                className="rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors whitespace-nowrap shrink-0"
              >
                Buka Laporan Warga
              </button>
            </>
          }
        />

        <DemoNotice text="Notifikasi pada prototipe ini disimulasikan dan disimpan sementara pada sesi browser Anda." />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-7">
          {/* Notification List */}
          <section aria-label="Daftar notifikasi dampak" className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-5 py-3.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    filterMode === 'all'
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                >
                  Semua ({state.notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('unread')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    filterMode === 'unread'
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E2E2E2] bg-[#FFFFFF] text-[#595959] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                >
                  Belum Dibaca ({unreadNotificationCount})
                </button>
              </div>
              <span className="font-mono text-xs text-[#595959] tabular-nums">
                {displayedNotifications.length} notifikasi
              </span>
            </div>

            <div className="space-y-3">
              {displayedNotifications.length === 0 ? (
                <div className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-10 text-center">
                  <Bell className="mx-auto h-6 w-6 text-[#595959]" aria-hidden="true" />
                  <p className="mt-3 text-base font-bold text-[#171717]">
                    Tidak ada notifikasi pada kategori ini.
                  </p>
                  <p className="mt-1 text-xs text-[#595959]">
                    Ketika ada laporan baru di lokasi yang Anda simpan, notifikasi akan muncul di
                    sini.
                  </p>
                </div>
              ) : (
                displayedNotifications.map((notif) => {
                  const SeverityIcon =
                    notif.severity === 'alert'
                      ? AlertTriangle
                      : notif.severity === 'warning'
                        ? Bell
                        : Info;
                  const severityColor =
                    notif.severity === 'alert'
                      ? 'text-[#D92D20]'
                      : notif.severity === 'warning'
                        ? 'text-[#9A6700]'
                        : 'text-[#595959]';

                  return (
                    <article
                      key={notif.id}
                      className={`rounded-md border p-5 transition-colors ${
                        notif.read
                          ? 'border-[#E2E2E2] bg-[#FFFFFF]'
                          : 'border-[#171717]/25 bg-[#FFFFFF]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3]">
                          <SeverityIcon
                            className={`h-4 w-4 ${severityColor}`}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs">
                            <span
                              className={`font-semibold ${
                                notif.read ? 'text-[#595959]' : 'text-[#E60012]'
                              }`}
                            >
                              {notif.read ? 'Sudah Dibaca' : 'Belum Dibaca'}
                            </span>
                            <span className="font-semibold text-[#171717]">· {notif.areaTag}</span>
                            <span className="font-mono text-[11px] text-[#595959] tabular-nums">
                              · {formatTimeWib(notif.createdAt)}
                            </span>
                          </div>
                          <h2 className="mt-1.5 text-sm font-bold text-[#171717]">{notif.title}</h2>
                          <p className="mt-1 text-xs leading-relaxed text-[#595959]">
                            {notif.body}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E2E2E2] pt-3 text-xs">
                            {!notif.read && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(notif.id)}
                                className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                              >
                                Tandai Dibaca
                              </button>
                            )}
                            {notif.relatedDemoId && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate('/situasi', {
                                    context: { focusSituationId: notif.relatedDemoId },
                                  })
                                }
                                className="font-semibold text-[#E60012] hover:underline"
                              >
                                Detail Aksi →
                              </button>
                            )}
                            {notif.relatedReportId && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate('/laporan-detail', {
                                    context: { focusReportId: notif.relatedReportId },
                                  })
                                }
                                className="font-semibold text-[#E60012] hover:underline"
                              >
                                Detail Laporan →
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                navigate('/peta', {
                                  context: { focusArea: notif.areaTag.split('&')[0].trim() },
                                })
                              }
                              className="font-semibold text-[#171717] hover:text-[#E60012] transition-colors"
                            >
                              Lihat di Peta →
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>

          {/* Saved Locations Manager */}
          <aside className="space-y-5 lg:col-span-5">
            <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="flex items-center gap-2 border-b border-[#E2E2E2] px-5 py-4">
                <BookmarkCheck className="h-4 w-4 text-[#595959]" aria-hidden="true" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Simpan Lokasi Penting Baru
                </h2>
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-xs leading-relaxed text-[#595959]">
                  Saat laporan baru diterbitkan pada kawasan yang sama, notifikasi dampak akan
                  otomatis muncul di daftar Anda.
                </p>

                <form onSubmit={handleSaveLocation} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="notif-loc-label"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Nama Lokasi
                    </label>
                    <input
                      id="notif-loc-label"
                      type="text"
                      value={locLabel}
                      onChange={(e) => setLocLabel(e.target.value)}
                      placeholder="Mis. Kantor Kuningan / Rumah Sakit Tujuan"
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="notif-loc-area"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Kawasan Jakarta
                    </label>
                    <select
                      id="notif-loc-area"
                      value={locArea}
                      onChange={(e) => setLocArea(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm font-semibold text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    >
                      {JAKARTA_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="notif-loc-note"
                      className="block text-xs font-semibold text-[#171717]"
                    >
                      Catatan Tambahan (Opsional)
                    </label>
                    <input
                      id="notif-loc-note"
                      type="text"
                      value={locNote}
                      onChange={(e) => setLocNote(e.target.value)}
                      placeholder="Mis. Jam berangkat 07.30 WIB"
                      className="mt-1 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-3.5 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  {locError && <p className="text-xs font-semibold text-[#D92D20]">{locError}</p>}
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E60012] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Simpan Lokasi Pantauan</span>
                  </button>
                </form>
              </div>
            </section>

            <section className="overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF]">
              <div className="border-b border-[#E2E2E2] px-5 py-3.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  Daftar Lokasi Tersimpan ({state.savedLocations.length})
                </h2>
              </div>
              <ul className="divide-y divide-[#E2E2E2] px-5">
                {state.savedLocations.map((loc) => (
                  <li key={loc.id} className="flex items-start justify-between gap-3 py-4">
                    <div>
                      <p className="text-sm font-bold text-[#171717]">{loc.label}</p>
                      <p className="font-mono text-[11px] font-semibold text-[#595959]">
                        {loc.areaTag}
                      </p>
                      <p className="mt-0.5 text-xs text-[#595959]">{loc.addressNote}</p>
                      <button
                        type="button"
                        onClick={() => toggleLocationAlert(loc.id)}
                        className={`mt-2 text-xs font-semibold underline underline-offset-4 ${
                          loc.alertsEnabled
                            ? 'text-[#157A3D] decoration-[#157A3D]/40'
                            : 'text-[#595959] decoration-[#595959]/40'
                        }`}
                      >
                        {loc.alertsEnabled ? 'Peringatan Aktif' : 'Peringatan Dijeda'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteLoc({ id: loc.id, label: loc.label })}
                      aria-label={`Hapus lokasi ${loc.label}`}
                      className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-2 text-[#595959] hover:border-[#D92D20] hover:text-[#D92D20] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>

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

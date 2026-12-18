import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ImagePlus,
  Loader2,
  Minus,
  Move,
  Plus,
  RefreshCcw,
  SwitchCamera,
  X,
} from 'lucide-react';
import type { ActionResult } from '../../contexts/AppContext';
import {
  AVATAR_FULL_SIZE,
  AVATAR_THUMB_SIZE,
  ACCEPTED_IMAGE_TYPES,
  CropGeometry,
  LoadedImage,
  MAX_AVATAR_FULL_CHARS,
  MAX_AVATAR_THUMB_CHARS,
  MAX_ZOOM,
  MIN_ZOOM,
  clampOffset,
  clampZoom,
  drawCrop,
  loadImageFromBlob,
  loadImageFromUrl,
  renderAvatarDataUrl,
  validateImageFile,
} from '../../utils/avatarImage';

export type AvatarEditorSource =
  | { kind: 'camera' }
  | { kind: 'file'; file: File }
  | { kind: 'url'; url: string };

interface AvatarEditorModalProps {
  initial: AvatarEditorSource;
  onClose: () => void;
  onSave: (photoURL: string, thumbURL: string) => Promise<ActionResult>;
}

type Stage = 'camera' | 'loading' | 'crop';
type CameraState = 'starting' | 'ready' | 'error';

/** Sisi kotak crop dalam px layar. Canvas pratinjau digambar 2× agar tajam di layar retina. */
const BOX = 288;
const PREVIEW_PIXELS = BOX * 2;

function describeCameraError(err: unknown): string {
  const name = (err as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
    return 'Izin kamera ditolak. Aktifkan izin kamera untuk situs ini di pengaturan peramban, lalu coba lagi.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'Kamera tidak ditemukan di perangkat ini.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
  }
  return 'Kamera tidak dapat dibuka. Anda tetap bisa memilih foto dari perangkat.';
}

export function AvatarEditorModal({ initial, onClose, onSave }: AvatarEditorModalProps) {
  const [stage, setStage] = useState<Stage>(initial.kind === 'camera' ? 'camera' : 'loading');
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [cameraState, setCameraState] = useState<CameraState>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(
    null
  );
  const imageRef = useRef<LoadedImage | null>(null);
  imageRef.current = image;

  const geometry = useCallback(
    (img: LoadedImage, z: number, o: { x: number; y: number }): CropGeometry => ({
      imgW: img.width,
      imgH: img.height,
      boxSize: BOX,
      zoom: z,
      offsetX: o.x,
      offsetY: o.y,
    }),
    []
  );

  // ── Tampilan dasar modal: kunci scroll, fokus, tombol Esc ────────────────
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving, onClose]);

  // Bebaskan memori bitmap saat modal ditutup
  useEffect(() => {
    return () => {
      imageRef.current?.release();
    };
  }, []);

  // ── Memuat gambar awal (file / foto saat ini) ────────────────────────────
  const adoptImage = useCallback((next: LoadedImage) => {
    setImage((prev) => {
      prev?.release();
      return next;
    });
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
    setError(null);
    setStage('crop');
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      const check = validateImageFile(file);
      if (!check.valid) {
        setError(check.message);
        setStage((s) => (s === 'loading' ? 'crop' : s));
        return;
      }
      setStage('loading');
      setError(null);
      try {
        adoptImage(await loadImageFromBlob(file));
      } catch {
        setError('Foto tidak dapat dibaca. Coba format JPG atau PNG.');
        setStage('crop');
      }
    },
    [adoptImage]
  );

  useEffect(() => {
    let cancelled = false;
    if (initial.kind === 'file') {
      void handleFile(initial.file);
    } else if (initial.kind === 'url') {
      loadImageFromUrl(initial.url)
        .then((img) => {
          if (cancelled) return img.release();
          adoptImage(img);
        })
        .catch(() => {
          if (cancelled) return;
          setError('Foto saat ini tidak dapat dimuat.');
          setStage('crop');
        });
    }
    return () => {
      cancelled = true;
    };
    // hanya dijalankan sekali untuk sumber awal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Kamera langsung ──────────────────────────────────────────────────────
  useEffect(() => {
    if (stage !== 'camera') return;
    let cancelled = false;
    let stream: MediaStream | null = null;

    setCameraState('starting');
    setCameraError(null);

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('error');
        setCameraError(
          window.isSecureContext
            ? 'Peramban ini tidak mendukung akses kamera.'
            : 'Kamera hanya dapat dipakai melalui HTTPS atau localhost.'
        );
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setCameraState('ready');
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (!cancelled) setCanSwitchCamera(devices.filter((d) => d.kind === 'videoinput').length > 1);
      } catch (err) {
        if (cancelled) return;
        setCameraState('error');
        setCameraError(describeCameraError(err));
      }
    })();

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [stage, facing, cameraAttempt]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Kamera depan ditampilkan seperti cermin; hasil foto mengikuti apa yang terlihat di layar.
    if (facing === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    adoptImage({ source: canvas, width: w, height: h, release: () => undefined });
  };

  // ── Interaksi crop: geser, zoom, keyboard ────────────────────────────────
  const applyZoom = useCallback(
    (nextZoom: number) => {
      const img = imageRef.current;
      const z = clampZoom(nextZoom);
      setZoom(z);
      if (img) setOffset((o) => clampOffset({ ...geometry(img, z, o), offsetX: o.x, offsetY: o.y }));
    },
    [geometry]
  );

  const applyOffset = useCallback(
    (x: number, y: number, z: number) => {
      const img = imageRef.current;
      if (!img) return;
      const c = clampOffset({ ...geometry(img, z, { x, y }) });
      setOffset({ x: c.x, y: c.y });
    },
    [geometry]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!image || isSaving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    applyOffset(d.originX + (e.clientX - d.startX), d.originY + (e.clientY - d.startY), zoom);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null;
  };

  const onCropKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 24 : 8;
    if (e.key === 'ArrowLeft') applyOffset(offset.x + step, offset.y, zoom);
    else if (e.key === 'ArrowRight') applyOffset(offset.x - step, offset.y, zoom);
    else if (e.key === 'ArrowUp') applyOffset(offset.x, offset.y + step, zoom);
    else if (e.key === 'ArrowDown') applyOffset(offset.x, offset.y - step, zoom);
    else if (e.key === '+' || e.key === '=') applyZoom(zoom + 0.2);
    else if (e.key === '-') applyZoom(zoom - 0.2);
    else return;
    e.preventDefault();
  };

  // Zoom dengan roda mouse / trackpad (listener non-pasif agar halaman tidak ikut bergulir)
  useEffect(() => {
    const el = cropBoxRef.current;
    if (!el || stage !== 'crop' || !image) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      applyZoom(zoom - e.deltaY * 0.0025);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [stage, image, zoom, applyZoom]);

  // Gambar ulang pratinjau setiap geometri berubah
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image || stage !== 'crop') return;
    drawCrop(canvas, image.source, geometry(image, zoom, offset), PREVIEW_PIXELS);
  }, [image, zoom, offset, stage, geometry]);

  // ── Simpan ───────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!image || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const g = geometry(image, zoom, offset);
      const full = renderAvatarDataUrl(image.source, g, AVATAR_FULL_SIZE, MAX_AVATAR_FULL_CHARS);
      const thumb = renderAvatarDataUrl(image.source, g, AVATAR_THUMB_SIZE, MAX_AVATAR_THUMB_CHARS);
      const result = await onSave(full, thumb);
      if (result.ok) {
        onClose();
        return;
      }
      setError(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foto gagal diproses. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  const openFilePicker = () => fileInputRef.current?.click();

  const onFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // izinkan memilih file yang sama lagi
    if (file) void handleFile(file);
  };

  const goToCamera = () => {
    setError(null);
    setStage('camera');
  };

  const title =
    stage === 'camera' ? 'Ambil Foto' : stage === 'loading' ? 'Memuat Foto' : 'Sesuaikan Foto';
  const subtitle =
    stage === 'camera'
      ? 'Posisikan wajah di tengah bingkai, lalu ambil foto.'
      : stage === 'loading'
        ? 'Mohon tunggu sebentar...'
        : 'Geser dan perbesar foto agar wajah berada di dalam lingkaran.';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#171717]/70 p-0 sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-editor-title"
        className="flex max-h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none sm:max-h-[92vh] sm:rounded-2xl sm:pb-0"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E2E2] px-5 py-4">
          <div className="min-w-0">
            <h2 id="avatar-editor-title" className="text-base font-extrabold text-[#171717]">
              {title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#595959]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup"
            className="-mr-1.5 rounded-md p-2 text-[#595959] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#D92D20]/30 bg-[#FCE8EA] px-3.5 py-3 text-xs font-medium text-[#B42318]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* ── Kamera ── */}
          {stage === 'camera' && (
            <div>
              <div
                className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-xl bg-[#171717]"
                aria-live="polite"
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''} ${
                    cameraState === 'ready' ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {cameraState === 'ready' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_999px_rgba(23,23,23,0.45)]"
                    style={{ margin: '6%' }}
                  />
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                    <p className="text-xs font-medium">Membuka kamera...</p>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white">
                    <Camera className="h-7 w-7 text-white/70" aria-hidden="true" />
                    <p className="text-xs leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => setCameraAttempt((n) => n + 1)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-[#171717] transition-colors hover:bg-[#F3F3F3]"
                    >
                      <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Coba lagi
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E2E2E2] px-3.5 text-xs font-semibold text-[#171717] transition-colors hover:border-[#171717]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Galeri
                </button>

                <button
                  type="button"
                  onClick={handleCapture}
                  disabled={cameraState !== 'ready'}
                  aria-label="Ambil foto"
                  className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#E2E2E2] bg-white p-1 transition-colors hover:border-[#E60012] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="block h-full w-full rounded-full bg-[#E60012]" />
                </button>

                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                  disabled={!canSwitchCamera || cameraState === 'starting'}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E2E2E2] px-3.5 text-xs font-semibold text-[#171717] transition-colors hover:border-[#171717] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                  Balik
                </button>
              </div>
            </div>
          )}

          {/* ── Memuat ── */}
          {stage === 'loading' && (
            <div className="flex h-[288px] items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#595959]" aria-hidden="true" />
            </div>
          )}

          {/* ── Crop ── */}
          {stage === 'crop' && !image && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F3F3]">
                <ImagePlus className="h-6 w-6 text-[#595959]" aria-hidden="true" />
              </div>
              <p className="max-w-xs text-sm text-[#595959]">Pilih foto lain atau ambil foto baru dengan kamera.</p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#171717] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#E60012]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Pilih Foto
                </button>
                <button
                  type="button"
                  onClick={goToCamera}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E2E2E2] px-4 text-sm font-semibold text-[#171717] transition-colors hover:border-[#171717]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Buka Kamera
                </button>
              </div>
            </div>
          )}

          {stage === 'crop' && image && (
            <div>
              <div className="flex justify-center">
                <div
                  ref={cropBoxRef}
                  tabIndex={0}
                  role="group"
                  aria-label="Area pemotongan foto. Gunakan tombol panah untuk menggeser, plus dan minus untuk zoom."
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  onKeyDown={onCropKeyDown}
                  className="relative cursor-grab touch-none overflow-hidden rounded-xl bg-[#171717] outline-none focus-visible:ring-2 focus-visible:ring-[#E60012] active:cursor-grabbing"
                  style={{ width: BOX, height: BOX, maxWidth: '100%' }}
                >
                  <canvas
                    ref={canvasRef}
                    className="block select-none"
                    style={{ width: BOX, height: BOX }}
                    aria-hidden="true"
                  />
                  {/* Pemandu lingkaran + peredup di luar lingkaran */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_999px_rgba(23,23,23,0.5)]"
                    style={{ margin: '6%' }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#171717]/70 px-2.5 py-1 text-[10px] font-semibold text-white"
                  >
                    <Move className="h-3 w-3" />
                    Geser untuk mengatur
                  </div>
                </div>
              </div>

              {/* Zoom */}
              <div className="mx-auto mt-5 flex max-w-[288px] items-center gap-3">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.25)}
                  disabled={zoom <= MIN_ZOOM || isSaving}
                  aria-label="Perkecil"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E2E2] text-[#171717] transition-colors hover:border-[#171717] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => applyZoom(Number(e.target.value))}
                  disabled={isSaving}
                  aria-label="Tingkat zoom"
                  className="h-1.5 flex-1 cursor-pointer accent-[#E60012]"
                />
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.25)}
                  disabled={zoom >= MAX_ZOOM || isSaving}
                  aria-label="Perbesar"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E2E2] text-[#171717] transition-colors hover:border-[#171717] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={openFilePicker}
                  disabled={isSaving}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[#595959] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Ganti foto
                </button>
                <button
                  type="button"
                  onClick={goToCamera}
                  disabled={isSaving}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[#595959] transition-colors hover:bg-[#F3F3F3] hover:text-[#171717] disabled:opacity-50"
                >
                  <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Ambil ulang
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {stage === 'crop' && image && (
          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E2E2] bg-[#F7F7F7] px-5 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#E2E2E2] bg-white px-5 text-sm font-semibold text-[#171717] transition-colors hover:border-[#171717] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E60012] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#B8000E] disabled:opacity-70"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isSaving ? 'Menyimpan...' : 'Simpan Foto'}
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          onChange={onFileChosen}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
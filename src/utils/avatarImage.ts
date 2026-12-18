/**
 * Utilitas gambar untuk foto profil.
 * Bagian geometri (clampOffset, computeSourceRect, validateImageFile) berupa fungsi murni
 * tanpa DOM sehingga bisa diuji. Bagian render memakai Canvas milik peramban.
 */

export const AVATAR_FULL_SIZE = 256; // px, dipakai di halaman profil
export const AVATAR_THUMB_SIZE = 96; // px, dipakai di laporan/komentar (publik)

/** Batas panjang data URL (≈ 1.33 × ukuran byte) agar dokumen Firestore tetap kecil. */
export const MAX_AVATAR_FULL_CHARS = 80_000;
export const MAX_AVATAR_THUMB_CHARS = 20_000;

export const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB foto asli
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export interface CropGeometry {
  imgW: number;
  imgH: number;
  /** Sisi kotak crop (px layar). */
  boxSize: number;
  zoom: number;
  /** Pergeseran pusat gambar terhadap pusat kotak (px layar). */
  offsetX: number;
  offsetY: number;
}

export interface FileValidation {
  valid: boolean;
  message: string;
}

export function validateImageFile(file: { type: string; size: number; name?: string }): FileValidation {
  const typeOk =
    ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase()) ||
    // beberapa perangkat memberi type kosong untuk HEIC
    (file.type === '' && /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name ?? ''));
  if (!typeOk) {
    return { valid: false, message: 'Format tidak didukung. Gunakan foto JPG, PNG, atau WebP.' };
  }
  if (file.size > MAX_INPUT_BYTES) {
    return { valid: false, message: 'Ukuran foto terlalu besar. Maksimal 10 MB.' };
  }
  if (file.size === 0) {
    return { valid: false, message: 'File foto kosong atau rusak.' };
  }
  return { valid: true, message: '' };
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Skala dasar: gambar menutupi penuh kotak crop (mode "cover"). */
export function getBaseScale(g: Pick<CropGeometry, 'imgW' | 'imgH' | 'boxSize'>): number {
  return g.boxSize / Math.min(g.imgW, g.imgH);
}

/** Batasi pergeseran agar gambar selalu menutupi seluruh kotak (tidak ada sisi kosong). */
export function clampOffset(g: CropGeometry): { x: number; y: number } {
  const scale = getBaseScale(g) * clampZoom(g.zoom);
  const maxX = Math.max(0, (g.imgW * scale - g.boxSize) / 2);
  const maxY = Math.max(0, (g.imgH * scale - g.boxSize) / 2);
  return {
    // "+ 0" mengubah -0 menjadi 0
    x: Math.min(maxX, Math.max(-maxX, g.offsetX)) + 0,
    y: Math.min(maxY, Math.max(-maxY, g.offsetY)) + 0,
  };
}

/** Area persegi pada gambar sumber yang tampil di dalam kotak crop. */
export function computeSourceRect(g: CropGeometry): { sx: number; sy: number; size: number } {
  const zoom = clampZoom(g.zoom);
  const scale = getBaseScale(g) * zoom;
  const { x, y } = clampOffset({ ...g, zoom });
  const size = g.boxSize / scale;
  return {
    sx: g.imgW / 2 - size / 2 - x / scale,
    sy: g.imgH / 2 - size / 2 - y / scale,
    size,
  };
}

// ── Bagian peramban ─────────────────────────────────────────────────────────

export interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca gambar.'));
    img.src = url;
  });
}

/** Membaca file foto dengan orientasi EXIF yang benar (foto kamera HP tidak miring). */
export async function loadImageFromBlob(blob: Blob): Promise<LoadedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
    } catch {
      // lanjut ke fallback <img>
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(url);
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export async function loadImageFromUrl(url: string): Promise<LoadedImage> {
  const img = await loadHtmlImage(url);
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => {} };
}

/** Menggambar hasil crop ke canvas berukuran outSize × outSize. */
export function drawCrop(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  geometry: CropGeometry,
  outSize: number
): void {
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { sx, sy, size } = computeSourceRect(geometry);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outSize, outSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, size, size, 0, 0, outSize, outSize);
}

/** Render ke JPEG data URL, turunkan kualitas bertahap sampai muat di batas ukuran. */
export function renderAvatarDataUrl(
  source: CanvasImageSource,
  geometry: CropGeometry,
  outSize: number,
  maxChars: number
): string {
  const canvas = document.createElement('canvas');
  drawCrop(canvas, source, geometry, outSize);
  let quality = 0.9;
  let url = canvas.toDataURL('image/jpeg', quality);
  while (url.length > maxChars && quality > 0.4) {
    quality -= 0.1;
    url = canvas.toDataURL('image/jpeg', quality);
  }
  if (url.length > maxChars) {
    throw new Error('Foto terlalu kompleks untuk dikompres. Coba foto lain.');
  }
  return url;
}
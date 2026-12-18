export const MAX_EVIDENCE_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export interface ReportDraftCheckInput {
  locationName: string;
  content: string;
  evidenceNote: string;
  imageUrl: string | null;
}

/**
 * Returns true if the user has entered any text or attached a photo
 * in the report modal so closing triggers an accidental data-loss guard.
 */
export function isReportDraftDirty(draft: ReportDraftCheckInput): boolean {
  return (
    draft.locationName.trim().length > 0 ||
    draft.content.trim().length > 0 ||
    draft.evidenceNote.trim().length > 0 ||
    Boolean(draft.imageUrl)
  );
}

/**
 * Formats a Date into `YYYY-MM-DDTHH:mm` in local browser time for `<input type="datetime-local">`.
 */
export function formatDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Validates an uploaded photo file's MIME type and byte size before processing.
 */
export function validateImageFile(file: { type: string; size: number }): {
  ok: boolean;
  error?: string;
} {
  if (!file.type || !file.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'Berkas harus berupa gambar (JPG, PNG, atau WEBP).',
    };
  }
  if (file.size > MAX_EVIDENCE_FILE_BYTES) {
    return {
      ok: false,
      error: 'Ukuran berkas melebihi batas 8 MB. Pilih foto yang lebih kecil.',
    };
  }
  return { ok: true };
}

function drawCompressedCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  naturalWidth: number,
  naturalHeight: number,
  maxDimension = 960
): string {
  const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight, 1));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak dapat memproses gambar.');
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.78);
}

/**
 * Reads an image File via FileReader and compresses it for safe client-side
 * preview and localStorage persistence.
 */
export function processImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const validation = validateImageFile(file);
    if (!validation.ok) {
      reject(new Error(validation.error));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error('Gagal membaca berkas gambar dari perangkat.'));
    };
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Berkas gambar kosong atau rusak.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        // Fallback to raw data URL only if canvas decode fails for exotic formats
        resolve(rawUrl);
      };
      img.onload = () => {
        try {
          const compressed = drawCompressedCanvas(img, img.naturalWidth, img.naturalHeight);
          resolve(compressed);
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Captures the current frame from a live camera `<video>` element to a compressed JPEG data URL.
 */
export function captureVideoFrameToDataUrl(video: HTMLVideoElement): string {
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;
  return drawCompressedCanvas(video, width, height);
}

/**
 * Client-side raster image compression (WebP/JPEG only; strictly rejects SVG).
 * Stores compressed data URLs inside the single Firestore document on Spark tier.
 */

import { MAX_DATA_IMAGE_LENGTH, SAFE_DATA_IMAGE_RE, safeMediaSrc } from './shared.js';

export const ALLOWED_INPUT_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_BYTES = 10 * 1024 * 1024;
const TARGET_DATA_URL_LENGTH = 180000;

async function decodeImageSource(file) {
  if (typeof window.createImageBitmap === 'function') {
    const bitmap = await window.createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function encodeCanvas(canvas, quality) {
  const webp = canvas.toDataURL('image/webp', quality);
  // Browsers without WebP encoding silently return PNG; fall back to JPEG.
  if (webp.startsWith('data:image/webp;base64,')) {
    return { dataUrl: webp, mimeType: 'image/webp' };
  }
  return { dataUrl: canvas.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg' };
}

/**
 * Compresses a user-selected JPEG/PNG/WebP file into a bounded data URL.
 */
export async function compressImageFile(
  file,
  {
    maxWidth = 1200,
    maxHeight = 900,
    maxDataUrlLength = TARGET_DATA_URL_LENGTH,
  } = {},
) {
  if (!file || !ALLOWED_INPUT_MIME.has(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported (SVG uploads are blocked).');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Please choose an image smaller than 10 MB.');
  }

  const hardLimit = Math.min(maxDataUrlLength, MAX_DATA_IMAGE_LENGTH);
  const source = await decodeImageSource(file);
  try {
    const baseScale = Math.min(1, maxWidth / source.width, maxHeight / source.height);
    let width = Math.max(1, Math.round(source.width * baseScale));
    let height = Math.max(1, Math.round(source.height * baseScale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    const qualities = [0.84, 0.74, 0.64, 0.54, 0.45];
    for (let pass = 0; pass < 3; pass += 1) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      source.draw(ctx, width, height);

      for (const quality of qualities) {
        const { dataUrl, mimeType } = encodeCanvas(canvas, quality);
        if (dataUrl.length <= hardLimit && SAFE_DATA_IMAGE_RE.test(dataUrl)) {
          return {
            dataUrl,
            width,
            height,
            byteEstimate: Math.round((dataUrl.length * 3) / 4),
            mimeType,
          };
        }
      }

      width = Math.max(320, Math.round(width * 0.78));
      height = Math.max(240, Math.round(height * 0.78));
    }

    throw new Error('Image could not be compressed small enough for Firestore storage.');
  } finally {
    source.cleanup();
  }
}

function describeSource(src) {
  if (!src) return 'Empty';
  if (src.startsWith('data:image/')) {
    const kb = Math.round(((src.length * 3) / 4) / 1024);
    const mime = src.slice(5, src.indexOf(';'));
    return `Inline ${mime} (~${kb} KB)`;
  }
  return `Asset: ${src}`;
}

/**
 * Binds file upload, preview rendering, metadata readout, and reset controls.
 */
export function bindMediaSlot({
  inputEl,
  previewEl,
  metaEl,
  resetBtn,
  defaultSrc,
  getValue,
  onChange,
  onStatus,
}) {
  function refresh() {
    const src = safeMediaSrc(getValue(), defaultSrc);
    if (previewEl) previewEl.setAttribute('src', src);
    if (metaEl) metaEl.textContent = describeSource(src);
  }

  if (inputEl) {
    inputEl.addEventListener('change', async () => {
      const file = inputEl.files && inputEl.files[0];
      if (!file) return;
      try {
        const result = await compressImageFile(file);
        onChange(result.dataUrl);
        refresh();
        const kb = Math.max(1, Math.round(result.byteEstimate / 1024));
        onStatus('success', `Image compressed to ${result.width}x${result.height} (~${kb} KB).`);
      } catch (err) {
        onStatus('error', err instanceof Error ? err.message : 'Unable to process image.');
      } finally {
        inputEl.value = '';
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      onChange(defaultSrc);
      refresh();
      onStatus('info', 'Media slot reset to default placeholder illustration.');
    });
  }

  refresh();
  return { refresh };
}

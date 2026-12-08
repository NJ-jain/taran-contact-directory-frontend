// Image helpers: shrink photos in the browser before upload, and ask ImageKit
// for a resized copy when displaying them.

const IMAGEKIT_HOST = 'ik.imagekit.io';

/**
 * Return an ImageKit URL resized to the given width (and height, if given).
 * ImageKit generates and caches the resized copy and serves WebP/AVIF to
 * browsers that support it. Non-ImageKit URLs (blob: previews, other hosts)
 * are returned unchanged.
 */
export function ikUrl(url, { w, h, quality = 80 } = {}) {
  if (!url || typeof url !== 'string' || !w) return url;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.hostname !== IMAGEKIT_HOST || parsed.searchParams.has('tr')) return url;

  const tr = [`w-${Math.round(w)}`];
  if (h) tr.push(`h-${Math.round(h)}`);
  tr.push(`q-${quality}`);
  parsed.searchParams.set('tr', tr.join(','));
  return parsed.toString();
}

async function loadBitmap(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      // Applies the photo's EXIF rotation so phone pictures are not sideways
      return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Shrink an image so its longest side is at most `maxSize` pixels and
 * re-encode it as JPEG. Returns a File ready for FormData. If the image is
 * already small enough, or shrinking would not make it smaller, the original
 * is returned.
 */
export async function shrinkImage(file, { maxSize = 1200, quality = 0.82, fileName } = {}) {
  if (!file || !(file instanceof Blob)) return file;
  if (file.type && !file.type.startsWith('image/')) return file;
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;

  let source;
  try {
    source = await loadBitmap(file);
  } catch {
    return file; // unreadable format (e.g. HEIC on some browsers): upload as-is
  }

  const width = source.width;
  const height = source.height;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // transparent PNGs become white, not black, as JPEG
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, outW, outH);
  if (typeof source.close === 'function') source.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) return file;
  if (scale === 1 && blob.size >= file.size) return file;

  const baseName = (fileName || file.name || 'photo').replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

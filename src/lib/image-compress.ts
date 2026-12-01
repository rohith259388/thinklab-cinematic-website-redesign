/**
 * Resizes and re-encodes an image to WebP in the browser before it's uploaded.
 *
 * The server-side upload route tries to do this with sharp, but sharp is a native
 * Node.js binding that doesn't run on Cloudflare Workers — it silently fails there
 * and falls back to storing the original, uncompressed file. Doing it client-side
 * with the Canvas API has no such dependency.
 */
export async function compressImageForUpload(
  file: File,
  maxDimension = 2000,
  quality = 0.82,
): Promise<File> {
  if (typeof window === 'undefined' || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > maxDimension || height > maxDimension) {
      const scale = maxDimension / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    if (!blob || blob.size >= file.size) return file; // never ship something bigger than the original

    // A browser that can't encode WebP falls back to PNG rather than erroring — match the
    // filename/type to whatever it actually produced, so the server's format checks agree.
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    const name = `${file.name.replace(/\.[^/.]+$/, '')}.${ext}`;
    return new File([blob], name, { type: blob.type });
  } catch {
    return file; // any failure (unsupported format, decode error) ships the original
  }
}

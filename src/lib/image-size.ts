import sizes from './image-sizes.json';

/**
 * Pixel sizes of the site's images (see scripts/image-sizes.mjs), so each <img> can carry
 * width and height and the browser reserves its space before it loads (no layout shift).
 *
 * The list is only read on the server: withImageSizes() runs where content data enters
 * the app (bundled live content and the CMS snapshot, next to preferWebp) and stores the
 * size beside each image as `imageSize` (or `size` on an image block), so client
 * components get just the sizes they render instead of the whole list.
 */
export type ImageSize = [number, number];
const SIZES = sizes as unknown as Record<string, ImageSize>;

export function sizeOf(src: unknown): ImageSize | undefined {
  if (typeof src !== 'string' || !src) return undefined;
  return SIZES[src.split(/[?#]/)[0]];
}

/** Deep copy of plain data with `imageSize` added next to every known `image`, and `size` on image blocks. */
export function withImageSizes<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withImageSizes) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) out[k] = withImageSizes(v);
    const image = sizeOf(src.image);
    if (image) out.imageSize = image;
    if (src.type === 'img') {
      const block = sizeOf(src.text);
      if (block) out.size = block;
    }
    return out as T;
  }
  return value;
}


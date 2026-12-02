import converted from './webp-images.json';

/**
 * Swaps /images/live/*.png|jpg paths for their .webp copy (~76% smaller), but only for
 * files listed in webp-images.json, i.e. where scripts/convert-live-images.mjs actually
 * wrote one. Applied where content data enters the app (the bundled live content and
 * the cached CMS snapshot), so every consumer — gallery, card ↔ hero transition,
 * hero, rich text — sees the same URL, which the transition relies on to match images.
 */
const HAS_WEBP = new Set<string>(converted);
const LIVE_IMAGE = /\/images\/live\/([^"'\s)?#]+)\.(png|jpe?g)/gi;

function swap(s: string): string {
  if (!s.includes('/images/live/')) return s;
  return s.replace(LIVE_IMAGE, (m, name: string, ext: string) =>
    HAS_WEBP.has(`${name}.${ext}`) ? `/images/live/${name}.webp` : m,
  );
}

/** Deep copy of plain objects/arrays with image paths swapped; other objects (Dates etc.) kept as-is. */
export function preferWebp<T>(value: T): T {
  if (typeof value === 'string') return swap(value) as T;
  if (Array.isArray(value)) return value.map(preferWebp) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = preferWebp(v);
    return out as T;
  }
  return value;
}

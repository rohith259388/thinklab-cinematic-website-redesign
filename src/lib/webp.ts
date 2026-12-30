import converted from './webp-images.json';
import { brandSeoDescription, brandSeoTitle } from './brand';

/**
 * Swaps /images/live/*.png|jpg paths for their .webp copy (~76% smaller), but only for
 * files listed in webp-images.json, i.e. where scripts/convert-live-images.mjs actually
 * wrote one. Applied where content data enters the app (the bundled live content and
 * the cached CMS snapshot), so every consumer — gallery, card ↔ hero transition,
 * hero, rich text — sees the same URL, which the transition relies on to match images.
 */
const HAS_WEBP = new Set<string>(converted);
const LIVE_IMAGE = /\/images\/live\/([^"'\s)?#]+)\.(png|jpe?g)/gi;

// Cloudinary pictures were served as the original upload (two blog covers were 1.6 and 2 MB).
// A transformation segment makes Cloudinary send WebP/AVIF at a sensible quality, at most 1600px
// wide and never enlarged: the same pictures at 80–100 KB. Links that already carry a
// transformation (no `v<digits>/` straight after `upload/`) are left alone.
const CLOUDINARY = /(https:\/\/res\.cloudinary\.com\/[^/\s"'<>]+\/image\/upload\/)(v\d+\/)/g;

// The CMS copy of the PVR Group logo lost parts of its small lettering when its background was removed.
const PVR_LOGO = /\/images\/live\/pVXSUdvRv1Zo4iG2w0mkaRMhyYE_transparent\.(png|webp)/g;

function swap(s: string): string {
  if (s.includes('res.cloudinary.com/')) s = s.replace(CLOUDINARY, '$1f_auto,q_auto,c_limit,w_1600/$2');
  if (!s.includes('/images/live/')) return s;
  return s.replace(PVR_LOGO, '/images/live/bhaskara-homes-pvr_transparent.webp').replace(LIVE_IMAGE, (m, name: string, ext: string) =>
    HAS_WEBP.has(`${name}.${ext}`) ? `/images/live/${name}.webp` : m,
  );
}

/** Deep copy of plain objects/arrays with image paths swapped; other objects (Dates etc.) kept as-is. */
export function preferWebp<T>(value: T): T {
  if (typeof value === 'string') return swap(value) as T;
  if (Array.isArray(value)) return value.map(preferWebp) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] =
        typeof v === 'string' && k === 'seoTitle' ? brandSeoTitle(swap(v))
        : typeof v === 'string' && k === 'seoDescription' ? brandSeoDescription(swap(v))
        : preferWebp(v);
    }
    return out as T;
  }
  return value;
}

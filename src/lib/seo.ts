import type { Metadata } from 'next';

const SITE = 'https://www.thinklabdigitalsolutions.com';

/** "Jan 14, 2026" -> "2026-01-14", for schema.org date fields (Rich Results requires ISO 8601). */
export function isoDate(input: string | undefined): string | undefined {
  if (!input) return undefined;
  const d = new Date(input);
  if (isNaN(d.getTime())) return undefined;
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/**
 * Strips a redundant "— Thinklab Insights/Case Study/..." suffix baked into older CMS
 * entries' seoTitle: the root layout's "%s | Thinklab" template already brands every
 * title, so these entries were rendering the brand name twice.
 */
export function stripBrandSuffix(title: string): string {
  return title.replace(/\s*—\s*(Thinklab|Careers at Thinklab).*$/i, '').trim();
}

/** "DIGITAL MARKETING SERVICES" -> "Digital Marketing Services", for the <title> tag only. */
export function normalizeTitle(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Relative image paths aren't valid in JSON-LD; schema.org fields need an absolute URL. */
export function absoluteUrl(path: string | undefined): string | undefined {
  if (!path) return undefined;
  try {
    return new URL(path, SITE).href;
  } catch {
    return undefined;
  }
}

/**
 * Shared page metadata: keeps canonical and og:url in sync (they were drifting apart),
 * and keeps the sitewide default og:image — Next.js replaces the *entire* inherited
 * openGraph object (image included) as soon as a route sets its own openGraph key,
 * so every caller must repeat a fallback image or it silently disappears.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: [image] },
  };
}

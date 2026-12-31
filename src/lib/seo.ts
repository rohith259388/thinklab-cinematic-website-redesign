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
  return title.replace(/\s*[—|]\s*(Thinklab|Careers at Thinklab).*$/i, '').trim();
}

/**
 * Keeps a long headline-style title short for Google, which shows about 60 characters and
 * the " | Thinklab Digital Solutions" suffix takes 28 of them: "Best Video Editing Agency in
 * Vijayawada: Professional Video Editing Services for Businesses" becomes "Best Video Editing
 * Agency in Vijayawada". Only titles over `max` are touched, and only at a colon or dash so it
 * never stops mid-phrase (the first part must be 20 to `limit` characters, else the title stays).
 */
export function shortTitle(title: string, max = 32, limit = 49): string {
  if (title.length <= max) return title;
  const head = title.split(/\s*[:–—]\s+/)[0].trim();
  return head.length >= 20 && head.length <= limit ? head : title;
}

/** "DIGITAL MARKETING SERVICES" -> "Digital Marketing Services", for the <title> tag only. */
export function normalizeTitle(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** BreadcrumbList schema for a listing page -> its detail page. */
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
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
  image = '/images/og-default.png',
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

/**
 * Hand-shortened SEO titles for pages whose saved title is so long (70+ characters before the
 * " | Thinklab Digital Solutions" suffix) that Google would cut most of it. Keyed by page path.
 * Only used when the page's own title is longer than the replacement.
 */
export const TITLE_OVERRIDES: Record<string, string> = {
  '/blog/how-real-estate-businesses-in-vijayawada': 'Real Estate Leads in Vijayawada',
  '/blog/automobile-dealership-social-media-marketing-vijayawada': 'Social Media for Car Dealerships',
  '/blog/marketing-automation-business-growth': 'Marketing Automation for Leads',
  '/blog/digital-marketing-leads-vijayawada': 'Get More Leads in Vijayawada',
  '/blog/meta-ads-for-business-growth': 'Meta Ads for Business Growth',
  '/blog/digital-marketing-strategies-for-jewellery-businesses-in-vijayawada': 'Jewellery Marketing in Vijayawada',
  '/blog/trusted-website-design-agency-vijayawada': 'Website Design Agency in Vijayawada',
  '/blog/workflow-ai-automation-bengaluru': 'AI Workflow Automation in Bengaluru',
  '/blog/best-digital-marketing-services-in-vijayawada': 'Digital Marketing in Kolkata',
  '/blog/best-digital-marketing-services-in-bengaluru': 'Digital Marketing in Bengaluru',
  '/blog/best-digital-marketing-services-in-hyderabad': 'Digital Marketing in Hyderabad',
  '/blog/best-digital-marketing-services-in-ahmedabad': 'Digital Marketing in Ahmedabad',
  '/blog/best-digital-marketing-services-in-chennai': 'Digital Marketing in Chennai',
  '/blog/best-digital-marketing-services-in-delhi-for-measurable-results': 'Digital Marketing in Delhi',
  '/blog/best-digital-marketing-services-in-mumbai': 'Digital Marketing in Mumbai',
  '/blog/best-digital-marketing-services-in-pune': 'Digital Marketing in Pune',
  '/projects/amigo-ai': 'Amigo AI Interview Assistant',
  '/projects/geeta-home-appliances': 'Geeta Home Appliances Shopify Store',
  '/projects/clarins-australia-seo-ads': 'Clarins SEO & Marketing Case Study',
};

/** Unique descriptions for pages whose saved description is a copy of another page's, or too short to be useful. */
export const DESCRIPTION_OVERRIDES: Record<string, string> = {
  '/blog/best-digital-marketing-services-in-vijayawada':
    'Digital marketing services in Kolkata from Thinklab Digital Solutions: SEO, paid campaigns and strategy that bring in qualified customers and steady leads.',
  '/blog/best-digital-marketing-services-in-hyderabad':
    'Digital marketing services in Hyderabad from Thinklab Digital Solutions: SEO, paid campaigns and strategy that help you stand out and win more customers.',
  '/blog/best-digital-marketing-services-in-ahmedabad':
    'Digital marketing services in Ahmedabad from Thinklab Digital Solutions: SEO, paid campaigns and strategy to help your business grow and expand.',
  '/projects/impactgrad':
    'Case study: Thinklab Digital Solutions redesigned the website for Impact Grad, an education consultancy focused on finance and economics.',
  '/projects/clarins-australia-seo-ads':
    'Clarins case study: integrated SEO, social media marketing, product photography and video production for a premium skincare and cosmetics brand.',
};

/** Page title: a hand-shortened override wins only if it really is shorter than the saved title. */
export function pickTitle(path: string, title: string): string {
  const o = TITLE_OVERRIDES[path];
  return o && o.length < title.length ? o : title;
}

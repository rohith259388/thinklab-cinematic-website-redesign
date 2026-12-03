import { entries } from './cms/public';
import { serviceDetails, projectWork } from './live';
import { normalizeTitle } from './seo';

/**
 * Contextual internal links for a detail page: the most relevant service page, plus a few
 * related articles. Computed on the server (pages are cached), passed to DetailPage as
 * plain data. Matching is by the entry's category/tags/title text, so new CMS entries are
 * covered without any extra editing.
 */
export type RelatedLinks = {
  service?: { href: string; title: string };
  posts: { href: string; title: string; category: string }[];
};

// Service slug -> words that point an entry at it. Checked in order; first match wins.
const SERVICE_KEYWORDS: [string, RegExp][] = [
  ['crm-services', /\bcrm\b/i],
  ['workflow-automation', /automation|workflow|\bai\b|artificial intelligence/i],
  ['website-development', /web ?development|website|shopify|e-?commerce/i],
  ['brand-strategy', /brand/i],
  ['strategic-planning', /strateg(y|ic)|planning/i],
  ['pr-events', /\bpr\b|events?\b/i],
  ['digital-marketing', /marketing|\bseo\b|google ads|social media|lead/i],
];

// A service named outright in the title beats the CMS category (e.g. "Best Digital
// Marketing Agency in Vijayawada" is filed under Brand strategy).
const SERVICE_PHRASES: [string, RegExp][] = [
  ['digital-marketing', /digital marketing/i],
  ['website-development', /website development|web development/i],
  ['brand-strategy', /brand strategy/i],
  ['crm-services', /\bcrm\b/i],
  ['workflow-automation', /automation/i],
  ['strategic-planning', /strategic planning/i],
];

const CITY_POST = /-(in-)?(vijayawada|hyderabad|mumbai|delhi|pune|kolkata|chennai|bengaluru|bangalore|ahmedabad|sydney|india)(-|$)/i;

export function serviceFor(text: string): string | undefined {
  return SERVICE_KEYWORDS.find(([, re]) => re.test(text))?.[0];
}

export async function relatedLinks(
  kind: 'blog' | 'projects' | 'services',
  entry: { slug: string; title: string; category?: string; tags?: string },
): Promise<RelatedLinks> {
  const serviceSlug =
    kind === 'services'
      ? entry.slug
      : kind === 'projects'
        ? // Only the curated description of the work done counts for a project; its tags
          // and title describe the client's product, not what Thinklab delivered.
          serviceFor(projectWork(entry.slug) || '')
        : // A service named in the title first, then the category ("CRM", "Web
          // development"), then tags and the rest of the title.
          (SERVICE_PHRASES.find(([, re]) => re.test(entry.title))?.[0] ??
          serviceFor(entry.category || '') ??
          serviceFor(`${entry.tags || ''} ${entry.title}`));
  const svc = serviceSlug ? serviceDetails.find((s) => s.slug === serviceSlug && !s.archive) : undefined;

  const posts = (await entries('blog')).filter((p) => !p.archive && p.slug !== entry.slug);
  const sameService = posts.filter((p) => serviceFor(p.category || '') === serviceSlug);
  // Prefer general guides over near-identical city variants of the same template.
  const ranked = [...sameService.filter((p) => !CITY_POST.test(p.slug)), ...sameService.filter((p) => CITY_POST.test(p.slug))];
  const picks = (ranked.length ? ranked : posts).slice(0, 3);

  return {
    service: kind === 'services' || !svc ? undefined : { href: `/services/${svc.slug}`, title: normalizeTitle(svc.title) },
    posts: picks.map((p) => ({ href: `/blog/${p.slug}`, title: p.title, category: p.category })),
  };
}

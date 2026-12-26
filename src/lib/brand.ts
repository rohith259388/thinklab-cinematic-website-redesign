/**
 * Keeps the full company name in every SEO field. Content editors (or older CMS entries) sometimes
 * write just "Thinklab"; search results should always say "Thinklab Digital Solutions".
 * Applied where CMS/bundled content enters the app (see webp.ts), so every page benefits.
 */
const SHORT = /\bThinklab\b(?!\s+Digital Solutions)/gi; // any casing: articles also write 'ThinkLab'
const FULL = 'Thinklab Digital Solutions';

/** seoTitle: the root title template already appends " | Thinklab Digital Solutions", so a trailing brand is dropped. */
export function brandSeoTitle(title: string): string {
  return title
    .replace(/\s*[|—–]\s*(Careers at )?Thinklab\b.*$/i, '')
    .replace(SHORT, FULL)
    .trim();
}

export function brandSeoDescription(text: string): string {
  return text.replace(SHORT, FULL);
}

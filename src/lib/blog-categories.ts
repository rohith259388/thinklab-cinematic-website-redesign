/** The journal's topics, in the order the filter pills appear on /blog. */
export const BLOG_CATEGORIES = [
  'Strategy',
  'Marketing',
  'Digital marketing',
  'Web development',
  'Automation',
  'Brand strategy',
  'CRM',
] as const;

// Names the Studio dropdown used to offer that aren't just a different capitalisation.
const ALIASES: Record<string, string> = { 'ai & automation': 'Automation' };

/** "Brand Strategy" and "Brand strategy" are one topic: returns the official spelling, or the name as typed. */
export function blogCategory(name = ''): string {
  const key = name.trim().toLowerCase();
  return BLOG_CATEGORIES.find((c) => c.toLowerCase() === key) ?? ALIASES[key] ?? name.trim();
}

import raw from './live-content.json';
import { preferWebp } from './webp';
import { withImageSizes, type ImageSize } from './image-size';

// Image paths point at the smaller .webp copies where one exists (see webp.ts), and each
// image carries its pixel size so it renders with width/height (see image-size.ts).
const data = withImageSizes(preferWebp(raw)) as typeof raw;

export interface ContentBlock { type: string; text: string; size?: ImageSize }
export interface LiveEntry {
  slug: string; title: string; source: string; image: string; date: string;
  summary: string; category: string; archive: boolean; blocks: ContentBlock[]; apply: string;
  imageSize?: ImageSize;
}
export const projects: LiveEntry[] = data.projects;
export const articles: LiveEntry[] = data.articles;
export const careers: LiveEntry[] = data.careers;
export const serviceDetails: LiveEntry[] = data.services;
export const team = data.team as ((typeof raw.team)[number] & { imageSize?: ImageSize })[];
const projectTags: Record<string, string> = {
  hreemkarpapers: 'Corporate Website for Paper Manufacturing & Supply Company',
  'elevex-rentals': 'Website Redesign · Equipment-Focused Content · SEO · Conversion-Focused Design',
  'geeta-home-appliances': 'Shopify E-Commerce Website',
  'sandhatri-amaraone': 'Real Estate · Website · Marketing',
  'udyaan-projects': 'Real estate · Website development',
  'forge-arc-shopify-website-development': 'Shopify · E-commerce · Development',
  'avocado-brownies': 'Food & beverage · Digital marketing',
  'bliss-valley': 'Real estate · Digital marketing',
  'bhaskara-homes-by-pvr-group': 'Real estate · Digital marketing',
  'reform-studios': 'Fitness · Digital marketing',
  impactgrad: 'Website development · Digital strategy',
  clarins: 'Search Engine Optimisation · Social Media Marketing · Product Photography · Video Production',
  'clarins-australia-seo-ads': 'Search Engine Optimisation · Social Media Marketing · Product Photography · Video Production',
};
/** The hand-written description of the work done on a project, if there is one. */
export const projectWork = (slug: string): string | undefined => projectTags[slug];

export const projectCards = projects.map(p => ({
  slug: p.slug, title: p.title.replace(/ [—–] .*/, '').replace(/\s*\(.*\)/, ''), image: p.image, imageSize: p.imageSize,
  href: p.archive ? p.source : `/projects/${p.slug}`,
  tags: p.archive ? 'From the archive · Original case study' : projectTags[p.slug] || 'Design · Development · Strategy',
  archive: p.archive,
  summary: p.summary,
  category: p.category,
}));

export function toProjectCard(p: LiveEntry & { tags?: string; alt?: string }) {
  return {
    slug: p.slug,
    title: p.title.replace(/ [—–] .*/, '').replace(/\s*\(.*\)/, ''),
    image: p.image,
    imageSize: p.imageSize,
    alt: p.alt || undefined,
    href: p.archive ? p.source : `/projects/${p.slug}`,
    tags: p.tags || (p.archive ? 'From the archive · Original case study' : projectTags[p.slug] || 'Design · Development · Strategy'),
    archive: p.archive,
    summary: p.summary,
    category: p.category,
  };
}

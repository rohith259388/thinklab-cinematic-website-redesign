export const kinds = ['page', 'projects', 'blog', 'careers', 'global'] as const;
export type Kind = (typeof kinds)[number];
export const sectionTypes = [
  'hero',
  'text',
  'image',
  'imageText',
  'features',
  'stats',
  'faq',
  'testimonials',
  'gallery',
  'logos',
  'cta',
  'quote',
  'video',
  'contact',
  'divider',
] as const;
export type SectionType = (typeof sectionTypes)[number];
export type SectionItem = {
  title: string;
  body: string;
  image: string;
  href: string;
  /** FAQ category this question belongs to ('' = uncategorised). */
  group: string;
};
export type Section = {
  id: string;
  type: SectionType;
  kicker: string;
  image: string;
  alt: string;
  title: string;
  body: string;
  href: string;
  label: string;
  background: string;
  color: string;
  padding: number;
  align: 'left' | 'center';
  /** imageText: 'left' | 'right' (image side). features/gallery/stats: '2' | '3' | '4' columns. */
  layout: string;
  hidden: boolean;
  items: SectionItem[];
};
export const blockTypes = [
  'p',
  'h2',
  'h3',
  'h4',
  'h5',
  'li',
  'ol',
  'quote',
  'img',
  'faq',
  'faqs',
  'button',
  'divider',
] as const;
/**
 * Article block. `extra` holds the caption (img), answer (faq) or link (button).
 * A `faqs` block is a whole category FAQ: `text` is its heading, `items` its questions.
 */
export type Block = { type: string; text: string; extra?: string; items?: SectionItem[]; size?: [number, number] };
export type ArticleFaqData = { heading: string; items: SectionItem[] };
export type Content = {
  title: string;
  summary: string;
  image: string;
  /** Pixel size of `image`, added on the server when known (see image-size.ts). */
  imageSize?: [number, number];
  alt: string;
  category: string;
  tags: string;
  date: string;
  apply: string;
  source: string;
  archive: boolean;
  html?: string;
  /** Blog FAQ shown under the article (questions grouped by `group` category). */
  faq?: ArticleFaqData;
  blocks: Block[];
  fields: Record<string, string>;
  styles: Record<
    string,
    {
      color?: string;
      background?: string;
      fontSize?: number;
      fontFamily?: string;
      padding?: number;
    }
  >;
  sections: Section[];
  seoTitle: string;
  seoDescription: string;
  canonical: string;
};
export type Document = {
  id: string;
  kind: Kind;
  slug: string;
  draft: Content;
  published: Content | null;
  revision: number;
  deleted: boolean;
  updated: string;
};
export const emptyContent = (title = ''): Content => ({
  title,
  summary: '',
  image: '',
  alt: '',
  category: '',
  tags: '',
  date: '',
  apply: '',
  source: '',
  archive: false,
  html: '',
  blocks: [],
  fields: {},
  styles: {},
  sections: [],
  seoTitle: '',
  seoDescription: '',
  canonical: '',
});
export const documentPath = (d: Pick<Document, 'kind' | 'slug'>) =>
  d.kind === 'global'
    ? '/'
    : d.kind === 'page'
      ? d.slug === '/'
        ? '/'
        : `/${d.slug}`
      : `/${d.kind}/${d.slug}`;

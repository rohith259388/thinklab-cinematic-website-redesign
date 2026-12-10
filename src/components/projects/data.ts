import type { ProjectCard } from '@/components/home/ProjectGallery';
import { isProjectCover } from '@/components/transition/cardShader';

/**
 * Service lines the Projects page filters by. A project belongs to every line whose pattern
 * matches its tags, title or summary, so entries added in the CMS are sorted automatically.
 */
const SERVICE_LINES = [
  { key: 'web', label: 'Websites', test: /website|\bweb\b|redesign|landing page/i },
  { key: 'commerce', label: 'E-commerce', test: /shopify|e-?commerce|online store/i },
  { key: 'marketing', label: 'Marketing', test: /marketing|\bads\b|\bseo\b|social media|campaign/i },
  { key: 'brand', label: 'Branding', test: /\bbrand(ing)?\b|identity|positioning/i },
] as const;

export type WorkItem = ProjectCard & {
  /** Keys of the service lines this project belongs to. */
  lines: string[];
  /** Labels for those lines, in display order. */
  lineLabels: string[];
  year?: string;
  /** Full-bleed artwork (photo/cover) rather than a logo on a white sheet: see isProjectCover. */
  cover: boolean;
};

export type WorkFilter = { key: string; label: string; count: number };

export function toWorkItem(card: ProjectCard, date?: string): WorkItem {
  const text = `${card.tags} ${card.title} ${card.summary ?? ''}`;
  const matched = SERVICE_LINES.filter((l) => l.test.test(text));
  return {
    ...card,
    lines: matched.map((l) => l.key),
    lineLabels: matched.map((l) => l.label),
    year: date?.match(/\b(19|20)\d{2}\b/)?.[0],
    cover: isProjectCover(card.image, card.slug),
  };
}

/** "All work" first, then every service line that has at least one project. */
export function workFilters(items: WorkItem[]): WorkFilter[] {
  return [
    { key: 'all', label: 'All work', count: items.length },
    ...SERVICE_LINES.map((l) => ({
      key: l.key,
      label: l.label,
      count: items.filter((i) => i.lines.includes(l.key)).length,
    })).filter((f) => f.count > 0),
  ];
}

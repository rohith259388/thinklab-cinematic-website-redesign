import type { SectionItem } from './schema';

/** Converts a YouTube/Vimeo watch URL to its embed URL, or null if not recognised. */
export function videoEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || u.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.match(/\/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === 'player.vimeo.com') return url;
  } catch {}
  return null;
}

export type FaqGroup = { name: string; questions: { item: SectionItem; index: number }[] };

/**
 * Groups FAQ questions by category, in the order categories first appear.
 * `index` is the question's position in the section's flat item list.
 */
export function faqGroups(items: SectionItem[]): FaqGroup[] {
  const groups: FaqGroup[] = [];
  items.forEach((item, index) => {
    const name = item.group.trim();
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, questions: [] }));
    g.questions.push({ item, index });
  });
  return groups;
}

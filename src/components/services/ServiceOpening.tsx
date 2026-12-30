import type { CSSProperties } from 'react';
import { SplitWords } from '@/components/ui/Reveal';
import { PrimaryButton } from '@/components/ui/SiteButton';
import { LOCAL_SERVICES, SERVICES } from '@/lib/content';
import type { ServiceProject } from '@/lib/landing-pages';
import type { LiveEntry } from '@/lib/live';
import { normalizeTitle } from '@/lib/seo';
import { splitSummary } from '@/lib/service-copy';
import ServicesClients from './ServicesClients';
import ServicesRibbons from './ServicesRibbons';

/** A shorter name for a page whose own title is too long for one line. The browser tab and search results keep the full one. */
const SHORT_TITLE: Record<string, string> = { 'pr-events': 'PR Events Services' };

/** The opening of every service page: the Services page's ribbons, here one for each thing this service includes. */
export default function ServiceOpening({ entry, projects }: {
  entry: LiveEntry;
  /** Completed projects for this service; `matched: false` means every client. */
  projects?: { matched: boolean; items: ServiceProject[] };
}) {
  const local = LOCAL_SERVICES.find((s) => s.id === entry.slug);
  const index = SERVICES.findIndex((s) => s.id === entry.slug);
  const service = local ?? SERVICES[index];

  // "Digital Marketing | Services", "SEO Company | in Vijayawada"
  const title = SHORT_TITLE[entry.slug] ?? normalizeTitle(entry.title);
  const at = title.includes(' in ') ? title.lastIndexOf(' in ') : title.length > 34 ? title.indexOf(' ', title.length / 2 - 2) : title.lastIndexOf(' ');
  const [first, second] = [title.slice(0, at), title.slice(at + 1)];
  const twoLines = title.length > 31;
  const longest = twoLines ? Math.max(first.length, second.length) : title.length;

  const work = projects?.matched
    ? projects.items.map((p) => ({ id: p.slug.startsWith('clarins') ? 'clarins' : p.slug, href: p.href }))
        .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
    : undefined;

  return (
    <header key={entry.slug} className="sv-open section-pad" data-lines={twoLines ? 2 : 1} style={{ '--chars': longest } as CSSProperties}>
      <ServicesRibbons count={Math.max(4, service?.capabilities.length ?? 4)} seed={(index < 0 ? LOCAL_SERVICES.findIndex((s) => s.id === entry.slug) + SERVICES.length : index) + 1} />
      <h1>
        <span><SplitWords text={first} /></span>{' '}
        <span className="sv-accent"><SplitWords text={second} /></span>
      </h1>
      <p className="sv-open-lead">{service?.summary ?? splitSummary(entry.summary).lead}</p>
      <div className="sv-open-cta">
        <PrimaryButton href="#contact">{local?.cta ?? 'Get Your Growth Plan'}</PrimaryButton>
      </div>
      <ServicesClients work={work} />
    </header>
  );
}

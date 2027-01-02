import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import ArticleFaqSection from '@/components/content/ArticleFaqSection';
import type { WorkItem } from '@/components/projects/data';
import type { LiveEntry } from '@/lib/live';
import GrowBanner from '@/components/ui/GrowBanner';
import type { ArticleFaqData } from '@/lib/cms/schema';
import type { RelatedLinks } from '@/lib/related';
import { readCase, type Case, type Part } from './case';
import CaseHero from './CaseHero';
import CaseCopy from './CaseCopy';
import CaseNext from './CaseNext';
import CaseStatement from './CaseStatement';
import CaseWork from './CaseWork';
import './case-study.css';

type Entry = LiveEntry & { html?: string; alt?: string; faq?: ArticleFaqData };

/** What is known about the project, one row each. */
function factsOf(entry: Entry, current: WorkItem, { site, facts }: Case) {
  const [industry, place] = /selected work/i.test(entry.category) ? [] : entry.category.split(/\s*\|\s*/);
  const scope = /^Design · Development · Strategy$/.test(current.tags) || current.tags.length > 90 ? undefined : current.tags;
  const year = current.year ?? entry.date?.match(/\b20\d{2}\b/)?.[0];
  return ([
    ...(facts.length ? facts.map((f) => [f.label, f.value] as const) : [
      ['Industry', industry],
      ['Location', place],
      ['Project', scope],
      ['Services', current.lineLabels.join(' · ')],
      ['Year', year],
    ] as const),
    ['Website', site && <a href={site} target="_blank" rel="noreferrer">{new URL(site).hostname.replace(/^www\./, '')}<ArrowUpRight size={18} aria-hidden="true" /></a>],
  ] as const).filter(([, value]) => value);
}

/** The Reviews page's card, smaller. */
const Grow = () => (
  <GrowBanner
    person="solo"
    className="cs-grow"
    title="Your story could be next."
    text="Share your goals and we’ll map out a clear path to get there."
    button="Let’s build something together"
  />
);

const Panel = ({ part, tone, grow }: { part: Part; tone: string; grow: boolean }) => (
  <article className="cs-card" data-tone={tone}>
    <h2>{part.title}</h2>
    <CaseCopy bits={part.bits} />
    {grow && <Grow />}
  </article>
);

/** Roughly how tall a part's copy is, in characters: a list item takes a line of its own. */
const lengthOf = (part: Part) =>
  part.bits.reduce((sum, b) => sum + (b.kind === 'p' ? b.text.length + 40 : b.kind === 'list' ? b.items.reduce((n, i) => n + Math.max(90, i.title.length + (i.body?.length ?? 0)), 90) : 160), 0);

/**
 * A project page. The copy is sorted into its parts by readCase, and a part with nothing in it is
 * left out, so a short project and a long one both make a complete page.
 */
export default function CaseStudy({ entry, related, current, next }: { entry: Entry; related: RelatedLinks; current: WorkItem; next?: WorkItem }) {
  const study = readCase(entry);
  const [head, ...tail] = entry.title.split(/\s+[—–]\s+/);
  const name = head.replace(/\s*\(.*\)\s*$/, '');
  const { about, challenge, approach, outcome } = study;
  // Copy that opens with its own facts is a complete brief: its headings are used, not the page's.
  const own = study.facts.length > 0;
  // The "Your story could be next" card fills the shorter of the two panels, where the room is.
  const growIn = challenge && (!approach || lengthOf(challenge) < lengthOf(approach)) ? 'challenge' : 'approach';

  return (
    <div className="cs">
      <StageSetter page="projects" />
      <CaseHero slug={entry.slug} name={name} descriptor={tail.join(' — ') || undefined} image={entry.image} alt={entry.alt || `${name} logo`} study={study} />

      <div className="studio-content home-ink hx cs-body" data-occlude="">
        <section className="cs-brief" aria-label="About the project">
          <div>
            {own && about && <h2>{about.title}</h2>}
            {study.statement && <CaseStatement text={study.statement} />}
            {about && <CaseCopy bits={about.bits} />}
          </div>
          <dl className="cs-facts">
            {factsOf(entry, current, study).map(([label, value]) => <div key={label} data-wide={(typeof value === 'string' && value.length > 60) || undefined}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>

        {(challenge || approach) && (
          <section className="cs-pair" data-one={!challenge || !approach || undefined}>
            {challenge && <Panel part={challenge} tone="paper" grow={growIn === 'challenge'} />}
            {approach && <Panel part={approach} tone="lilac" grow={growIn === 'approach'} />}
          </section>
        )}

        {study.work.length > 0 && (
          <section className="cs-did" aria-label="What we did">
            {!own && <h2>What we did.</h2>}
            <CaseWork work={study.work} client={{ name, image: entry.image }} />
          </section>
        )}

        {!challenge && !approach && <Grow />}

        {(outcome || study.delivered.length > 0) && (
          <section className="cs-end">
            {outcome && <div className="cs-outcome"><h2>{outcome.title}</h2><CaseCopy bits={outcome.bits} /></div>}
            {study.delivered.map((d) => (
              <div key={d.title} className="cs-given"><h2>{d.title}</h2><ul>{d.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
            ))}
          </section>
        )}

        {study.more.map((part) => <section key={part.title} className="cs-end"><div className="cs-outcome"><h2>{part.title}</h2><CaseCopy bits={part.bits} /></div></section>)}
        {entry.faq && entry.faq.items.length > 0 && <section className="cs-end"><ArticleFaqSection faq={entry.faq} /></section>}

        {next && <CaseNext next={next} />}

        {(related.service || related.posts.length > 0) && (
          <nav className="cs-related" aria-label="Related pages">
            {related.service && <Link href={related.service.href}><small>Service</small>{related.service.title}<ArrowUpRight size={20} aria-hidden="true" /></Link>}
            {related.posts.map((p) => <Link key={p.href} href={p.href}><small>Insight</small>{p.title}<ArrowUpRight size={20} aria-hidden="true" /></Link>)}
          </nav>
        )}
      </div>
    </div>
  );
}

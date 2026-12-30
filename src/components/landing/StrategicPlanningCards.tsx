import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import ContactBook from '@/components/home/ContactBook';
import GrowBanner from '@/components/ui/GrowBanner';
import ServiceOpening from '@/components/services/ServiceOpening';
import SolutionPanels from '@/components/services/SolutionPanels';
import StageSteps from '@/components/services/StageSteps';
import WhyReasons from '@/components/services/WhyReasons';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { BRAND } from '@/lib/content';
import type { ServiceProject } from '@/lib/landing-pages';
import type { ContentBlock, LiveEntry } from '@/lib/live';
import '@/components/home/home-sections.css';
import '@/components/home/contact-book.css';
import '@/components/services/services.css';
import '@/components/services/service-page.css';
import './strategic-planning-cards.css';

export type Insight = { href: string; title: string; image?: string; date?: string };
type Item = { title: string; text: string };

/* ── Reading the CMS entry ── */

/** The blocks under the first h2 that matches, without the heading itself. */
function section(blocks: ContentBlock[], re: RegExp) {
  const start = blocks.findIndex((b) => b.type === 'h2' && re.test(b.text));
  if (start < 0) return undefined;
  const rest = blocks.slice(start + 1);
  const end = rest.findIndex((b) => b.type === 'h2');
  return { heading: blocks[start].text, body: (end < 0 ? rest : rest.slice(0, end)).filter((b) => b.text?.trim()) };
}

/** Title and text pairs. A title is a small heading, or a short line without a full stop. */
function items(body: ContentBlock[]) {
  const intro: string[] = [];
  const list: Item[] = [];
  body.forEach((b) => {
    const label = /^h[3-6]$/.test(b.type) || (b.type === 'p' && b.text.length <= 48 && !/[.!?:]$/.test(b.text.trim()));
    if (label) list.push({ title: b.text, text: '' });
    else if (list.length) list[list.length - 1].text = `${list[list.length - 1].text} ${b.text}`.trim();
    else intro.push(b.text);
  });
  return { intro, list };
}

/** Links written as [words](address) in the CMS. */
function rich(text: string): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)\s]+\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    return m ? <Link key={i} href={m[2]}>{m[1]}</Link> : part;
  });
}

/** The homepage's two-tone title: the last words are set in grey. */
function TwoTone({ text, tail }: { text: string; tail: number }) {
  const words = text.split(' ');
  return <>{words.slice(0, -tail).join(' ')} <span className="muted">{words.slice(-tail).join(' ')}</span></>;
}

/** Strategic Planning as a page of cards, made from the homepage's own pieces. Its opening,
    solutions, stages and reasons are the ones every service page has. */
export default function StrategicPlanningCards({ entry, projects, insights }: {
  entry: LiveEntry;
  projects: { matched: boolean; items: ServiceProject[] };
  insights: Insight[];
}) {
  const blocks = entry.blocks as ContentBlock[];
  const solutions = section(blocks, /solutions/i);
  const what = section(blocks, /what we do/i);
  const why = section(blocks, /^why\b/i);
  const process = section(blocks, /process/i);
  const brands = section(blocks, /brands that|testimonial/i);

  const offer = items(solutions?.body ?? []);
  const reasons = items(why?.body ?? []).list;
  const stages = items(process?.body ?? []).list;
  // Reviews are stored as three lines each: the quote, the name, the role.
  const lines = (brands?.body ?? []).filter((b) => b.type === 'li').map((b) => b.text);
  const voices = Array.from({ length: Math.floor(lines.length / 3) }, (_, i) => lines.slice(i * 3, i * 3 + 3));
  const work = projects.items.slice(0, 4);

  return (
    <div className="spc">
      <StageSetter page="services" />

      <div className="studio-content home-ink hx spc-sheet">
        <div className="hx sv sd spc-live">
          <ServiceOpening entry={entry} projects={projects} />
        </div>

        {what && (
          <section className="section-pad">
            <div className="spc-what">
              <h2><TwoTone text={`${what.heading}.`} tail={1} /></h2>
              <div>
                {what.body.map((b) => <p key={b.text}>{rich(b.text)}</p>)}
                <SecondaryButton href="/projects">See Our Work</SecondaryButton>
              </div>
            </div>
          </section>
        )}

        {/* As on every service page: films, stages and ribbons */}
        <div className="hx sv sd spc-live">
          {solutions && (
            <section id="solutions" className="section-pad">
              <header className="hx-process-intro sd-head">
                <h2><TwoTone text={solutions.heading} tail={2} /></h2>
                <div className="sd-copy">{offer.intro.map((t) => <p key={t}>{rich(t)}</p>)}</div>
              </header>
              <SolutionPanels items={offer.list} />
            </section>
          )}

          {process && (
            <section className="section-pad">
              <header className="hx-process-intro sd-head st-head">
                <h2><TwoTone text={process.heading} tail={1} /></h2>
                <div>
                  <p>From where you stand today to growth you can measure. Explore any stage for the full story.</p>
                  <div className="hx-ctas">
                    <PrimaryButton href="#contact">Start Your Project</PrimaryButton>
                    <SecondaryButton href="/projects">See Our Work</SecondaryButton>
                  </div>
                </div>
              </header>
              <StageSteps page="strategic-planning" steps={stages} />
            </section>
          )}

          {why && (
            <section className="wy section-pad">
              <header className="hx-process-intro sd-head wy-head">
                <h2><TwoTone text={why.heading} tail={3} /></h2>
              </header>
              <WhyReasons set="strategic-planning" items={reasons} />
            </section>
          )}
        </div>

        {work.length > 0 && (
          <section className="section-pad">
            <header className="spc-head">
              <h2>Strategy <span className="muted">in practice.</span></h2>
              <SecondaryButton href="/projects">View All Projects</SecondaryButton>
            </header>
            <div className="spc-work">
              {work.map((p) => (
                <Link key={p.slug} href={p.href}>
                  <div className="spc-logo" data-dark={p.dark || undefined} data-cover={p.cover || undefined}>
                    {p.logo ? <Image src={p.logo} alt="" fill sizes="(max-width: 699px) 90vw, 46vw" unoptimized={p.logo.endsWith('.svg')} /> : <b>{p.title}</b>}
                  </div>
                  <div className="spc-work-name">
                    <div><h3>{p.title}</h3><small>{p.tags}</small></div>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {brands && voices.length > 0 && (
          <section className="section-pad">
            <header className="spc-head"><h2><TwoTone text={brands.heading} tail={3} /></h2></header>
            <div className="spc-voices">
              {voices.map(([quote, name, role]) => (
                <figure key={name}>
                  <blockquote>“{quote}”</blockquote>
                  <figcaption><b>{name}</b><span>{role}</span></figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <div className="hx-banner-wrap">
          <GrowBanner
            className="grow-banner--home"
            title="Are you ready to grow?"
            text="Book a session with the team and leave with a clear next step for your business."
            button="Book Now"
          />
        </div>

        {insights.length > 0 && (
          <section className="section-pad">
            <header className="spc-head">
              <h2>Planning <span className="muted">guides.</span></h2>
              <SecondaryButton href="/blog">Read Blogs</SecondaryButton>
            </header>
            <div className="spc-posts">
              {insights.slice(0, 3).map((p) => (
                <Link key={p.href} href={p.href}>
                  <div className="spc-cover">
                    {p.image && <Image src={p.image} alt="" fill sizes="(max-width: 699px) 90vw, 31vw" unoptimized={p.image.startsWith('/api/') || p.image.startsWith('http')} />}
                  </div>
                  <div className="spc-post-body">
                    {p.date && <small>{p.date}</small>}
                    <h3>{p.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="home-contact hx-enquiry" aria-label="Contact Thinklab Digital Solutions">
          <ContactBook source="services/strategic-planning" service="Strategic Planning">
            <h2>Let’s plan it <span className="muted">together.</span></h2>
            <p>Share a few details about your goals and we’ll take it from there.</p>
            <ul className="home-contact-lines">
              <li><a href={`mailto:${BRAND.email}`}><span className="home-contact-icon"><Mail size={16} /></span>{BRAND.email}</a></li>
              {BRAND.phones.map((p) => (
                <li key={p.href}><a href={p.href}><span className="home-contact-icon"><Phone size={16} /></span>{p.label} <span className="micro-label">{p.region}</span></a></li>
              ))}
            </ul>
          </ContactBook>
        </section>
      </div>
    </div>
  );
}

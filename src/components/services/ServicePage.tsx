import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Mail, Phone, Plus } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import BookTestimonials from '@/components/home/BookTestimonials';
import ContactBook from '@/components/home/ContactBook';
import Accordion from '@/components/ui/Accordion';
import GrowBanner from '@/components/ui/GrowBanner';
import { Reveal, SplitWords } from '@/components/ui/Reveal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { BRAND, LOCAL_SERVICES, SERVICES } from '@/lib/content';
import type { ServiceProject } from '@/lib/landing-pages';
import type { LiveEntry } from '@/lib/live';
import type { RelatedLinks } from '@/lib/related';
import { COPY_NOTES, readServiceCopy, splitBullets, splitLi, splitSummary, type Block, type Item } from '@/lib/service-copy';
import ServiceOpening from './ServiceOpening';
import SolutionPanels from './SolutionPanels';
import StageSteps from './StageSteps';
import WhyReasons from './WhyReasons';
import { LOCAL_SHOW, SHOW } from './show';
import '@/components/home/home-sections.css';
import '@/components/home/contact-book.css';
import './services.css';
import './service-page.css';

/** Copy may carry links as [label](/path); this turns them into real links. */
function rich(text: string): ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
  if (parts.length === 1) return text;
  return parts.map((part, k) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    return m ? <Link key={k} href={m[2]} className="sd-link">{m[1]}</Link> : part;
  });
}

/** Paragraphs, with any run of list items as one list. */
function Copy({ blocks }: { blocks: Block[] }) {
  const out: ReactNode[] = [];
  for (let k = 0; k < blocks.length; k++) {
    if (blocks[k].type !== 'li') {
      const { lead, bullets, tail } = splitBullets(blocks[k].text);
      out.push(<p key={blocks[k].i}>{rich(lead)}</p>);
      if (bullets.length) out.push(<ul key={`${blocks[k].i}-list`} className="sd-plus">{bullets.map((x) => <li key={x}>{x}</li>)}</ul>);
      if (tail) out.push(<p key={`${blocks[k].i}-end`}>{rich(tail)}</p>);
      continue;
    }
    const run: Block[] = [];
    while (k < blocks.length && blocks[k].type === 'li') run.push(blocks[k++]);
    k--;
    out.push(<ul key={run[0].i} className="sd-plus">{run.map((li) => <li key={li.i}>{rich(li.text)}</li>)}</ul>);
  }
  return <>{out}</>;
}

/** The site's two-tone heading for any wording: the second half turns grey, from a natural pause if there is one. */
function TwoTone({ text }: { text: string }) {
  const words = text.split(' ');
  const mid = Math.ceil(words.length / 2);
  const pause = words.findIndex((w, i) => i >= 2 && i < words.length - 1 && /^(for|that|with|in|to|of|from|our|your|across)$/i.test(w));
  let cut = pause > 0 && Math.abs(pause - mid) <= 2 ? pause : mid;
  if (/^\d+$/.test(words[cut - 1])) cut++; // "Our 4 Stage | Process"
  return (
    <>
      <SplitWords text={words.slice(0, cut).join(' ')} />{' '}
      <span className="muted"><SplitWords text={words.slice(cut).join(' ')} /></span>
    </>
  );
}

/** The services whose solutions, stages and reasons have their own films and graphics, and how each sums up its stages. */
const PLAYED = {
  'digital-marketing': 'From the first research to steady growth. Explore any stage for the full story.',
  'website-development': 'From the first conversation to a live website. Explore any stage for the full story.',
  'brand-strategy': 'From the first research to a brand people recognise. Explore any stage for the full story.',
  'crm-services': 'From how you sell today to a CRM your team can rely on. Explore any stage for the full story.',
  'pr-events': 'From the first idea to a brand people remember. Explore any stage for the full story.',
  'workflow-automation': 'From how you work today to work that runs itself. Explore any stage for the full story.',
};

const nameOf = (it: Item) => it.title?.text ?? it.fallbackTitle ?? '';

/** Large names on the left, what each one means on the right. Long ones fold: one opens at a time. */
function Rows({ items, name }: { items: Item[]; name: string }) {
  const fold = items.some((it) => it.body.length > 1);
  return (
    <ul className="sd-rows">
      {items.map((it, k) => (
        <li key={k}>
          {fold ? (
            <details name={name} open={k === 0}>
              <summary><h3>{nameOf(it)}</h3><i><Plus size={20} aria-hidden="true" /></i></summary>
              <div className="sd-copy"><Copy blocks={it.body} /></div>
            </details>
          ) : (
            <Reveal y={24}>
              <h3>{nameOf(it)}</h3>
              <div className="sd-copy"><Copy blocks={it.body} /></div>
            </Reveal>
          )}
        </li>
      ))}
    </ul>
  );
}

function Head({ text, intro, children }: { text: string; intro?: Block[]; children?: ReactNode }) {
  return (
    <header className="hx-process-intro sd-head">
      <h2><TwoTone text={text} /></h2>
      {(intro?.length || children) && (
        <div className="sd-copy">
          {intro && <Copy blocks={intro} />}
          {children}
        </div>
      )}
    </header>
  );
}

/**
 * A /services/[slug] page, in the design of the Services page. One layout for every service;
 * the sections a service has no copy for are left out.
 */
export default function ServicePage({ entry, related, projects }: {
  entry: LiveEntry;
  related?: RelatedLinks;
  /** Completed projects for this service; `matched: false` means every client. */
  projects?: { matched: boolean; items: ServiceProject[] };
}) {
  const local = LOCAL_SERVICES.find((s) => s.id === entry.slug);
  const service = local ?? SERVICES.find((s) => s.id === entry.slug);
  const place = LOCAL_SHOW[entry.slug];
  const photo = place?.photo ?? entry.slug;
  const show = SHOW[photo];
  const word = place?.word ?? show?.word ?? 'this.';
  const doc = readServiceCopy(entry.blocks, entry.summary, COPY_NOTES[entry.slug]?.untitled, Boolean(local));

  const summary = splitSummary(entry.summary);
  const overview = [...(doc.what?.body ?? []), ...(local ? [] : doc.opening)].filter((b) => b.type === 'p');
  // The main services show the first paragraph; one that only introduces a list ends before it.
  const about = local ? overview : overview.slice(0, 1).map((b) => ({ ...b, text: b.text.replace(/\s+[^.!?]+:\s*$/, '').trim() || b.text }));
  // The Services page's reviews cover the first client; the second is quoted beside "Why choose us".
  const voice = doc.voices?.items[1];
  const faq = doc.extra.find((g) => /frequently asked/i.test(g.heading.text));
  const extra = doc.extra.filter((g) => g !== faq);
  const others = SERVICES.filter((s) => s.id !== entry.slug);
  const formService = SERVICES.find((s) => s.id === (place?.service ?? entry.slug))?.title;
  const posts = related?.posts ?? [];
  const steps = doc.process?.items ?? [];
  // Twelve reasons that are six said twice, once in general and once for this service: each pair becomes one.
  const reasons = (doc.why?.items ?? []).map((it) => ({ title: nameOf(it), text: it.body.map((b) => b.text).join(' ') }));
  const whys = reasons.length === 12 ? reasons.slice(6).map((r, k) => ({ title: r.title, text: `${reasons[k].text} ${r.text}` })) : reasons;
  const page = entry.slug in PLAYED ? (entry.slug as keyof typeof PLAYED) : undefined;

  return (
    <>
      <StageSetter page="services" />
      <div className="studio-content home-ink hx sv sd">
        <ServiceOpening entry={entry} projects={projects} />

        {/* WHAT WE DO — heading top left, photo under it, the words beside it */}
        <section id="service-overview" className="sd-do section-pad">
          <h2>We do <span className="sv-accent">{word}</span></h2>
          <div className="sd-do-grid">
            <div className="sv-photo" style={{ '--at': photo === 'team' ? '22% 50%' : show?.at } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
              <img
                src={`/images/services/studio/${photo}-full.webp`}
                srcSet={photo === 'team' ? undefined : `/images/services/studio/${photo}-640.webp 640w, /images/services/studio/${photo}-full.webp 896w`}
                sizes="(max-width: 700px) 90vw, 40vw"
                alt={photo === 'team' ? 'Team and client talking around a table in a bright office' : show?.alt ?? ''}
                loading="lazy"
                decoding="async"
              />
            </div>
            <Reveal className="sd-do-words">
              <h3>{local ? doc.what?.heading?.text : service?.tagline}</h3>
              <div className="sd-copy">
                <p>{summary.lead}</p>
                {about.map((b) => <p key={b.i}>{rich(b.text)}</p>)}
              </div>
              <ul className="sd-plus">{service?.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
              <SecondaryButton href="/projects">See Our Work</SecondaryButton>
            </Reveal>
          </div>
        </section>

        {/* A longer introduction, where the copy has one */}
        {local && doc.opening.length > 0 && (
          <section className="sd-say section-pad">
            <Reveal><p className="sd-big">{rich(doc.opening[doc.opening.length - 1].text)}</p></Reveal>
            {doc.opening.length > 1 && <Reveal className="sd-copy"><Copy blocks={doc.opening.slice(0, -1)} /></Reveal>}
          </section>
        )}

        {/* WHAT'S INCLUDED */}
        {(doc.detail || doc.solutions) && (
          <section className="section-pad">
            {doc.solutions ? (
              <>
                <Head text={doc.solutions.heading.text} intro={doc.solutions.intro} />
                {page
                  ? <SolutionPanels items={doc.solutions.items.map((it) => ({ title: nameOf(it), text: it.body.map((b) => b.text).join(' ') }))} />
                  : <Rows items={doc.solutions.items} name="included" />}
              </>
            ) : (
              <>
                <Head text="What’s included." />
                <Rows items={doc.detail!.items} name="included" />
              </>
            )}
          </section>
        )}

        {/* HOW IT WORKS — the home page's big silk figures, one for each stage */}
        {doc.process && page && (
          <section className="section-pad">
            <header className="hx-process-intro sd-head st-head">
              <h2><TwoTone text={doc.process.heading.text} /></h2>
              <div>
                <p>{PLAYED[page]}</p>
                <div className="hx-ctas">
                  <PrimaryButton href="#contact">Start Your Project</PrimaryButton>
                  <SecondaryButton href="/projects">See Our Work</SecondaryButton>
                </div>
              </div>
            </header>
            <StageSteps page={page} steps={steps.map((it) => ({ title: nameOf(it), text: it.body.map((b) => b.text.replace(/\.\.$/, '.')).join(' ') }))} />
          </section>
        )}
        {doc.process && !page && (
          <section className="section-pad">
            <Head text={doc.process.heading.text} intro={doc.process.intro}>
              <PrimaryButton href="#contact">Start Your Project</PrimaryButton>
            </Head>
            <ol className="hx-steps sd-steps" data-count={steps.length}>
              {steps.map((it, k) => (
                <li key={k} className="hx-step">
                  <span className="hx-step-num" aria-hidden="true">{k + 1}</span>
                  <div>
                    <h3>{nameOf(it)}</h3>
                    {it.body.map((b) => <p key={b.i}>{rich(b.text.replace(/\.\.$/, '.'))}</p>)}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* WHY US — a sheet of paper, with a client's own words beside the reasons */}
        {doc.why && page && (
          <section className="wy section-pad">
            <header className="hx-process-intro sd-head wy-head">
              <h2><TwoTone text={doc.why.heading.text} /></h2>
              {voice && (
                <div>
                  <figure>
                    <blockquote>“{voice.quote.text}”</blockquote>
                    <figcaption>{voice.name}<span>{voice.role}</span></figcaption>
                  </figure>
                </div>
              )}
            </header>
            <WhyReasons set={page} items={whys} />
          </section>
        )}
        {doc.why && !page && (
          <section className="sd-why section-pad">
            <div className="sd-why-side">
              <h2><TwoTone text={doc.why.heading.text} /></h2>
              {doc.why.intro.length > 0 && <div className="sd-copy"><Copy blocks={doc.why.intro} /></div>}
              {voice && (
                <figure>
                  <blockquote>“{voice.quote.text}”</blockquote>
                  <figcaption>{voice.name}<span>{voice.role}</span></figcaption>
                </figure>
              )}
            </div>
            <ul>
              {doc.why.items.map((it, k) => (
                <li key={k}>
                  <h3>{nameOf(it)}</h3>
                  <div className="sd-copy"><Copy blocks={it.body} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Any other sections the copy has: projects, industries, platforms, cost */}
        {extra.map((g) => {
          const short = g.items.some((it) => it.li);
          return (
            <section key={g.heading.i} className="section-pad">
              {g.items.length ? (
                <>
                  <Head text={g.heading.text} intro={g.intro} />
                  {short ? (
                    <ul className="sd-short">
                      {g.items.map((it, j) => {
                        const [label, rest] = it.li ? splitLi(it.li.text) : ['', nameOf(it)];
                        return <li key={j}><h3>{label || rest}</h3>{label && <p>{rich(rest)}</p>}</li>;
                      })}
                    </ul>
                  ) : <Rows items={g.items} name={`section-${g.heading.i}`} />}
                  {g.outro.length > 0 && <div className="sd-copy sd-end"><Copy blocks={g.outro} /></div>}
                </>
              ) : (
                <div className="sd-prose">
                  <h2><TwoTone text={g.heading.text} /></h2>
                  <Reveal className="sd-copy"><Copy blocks={g.intro} /></Reveal>
                </div>
              )}
            </section>
          );
        })}

        {/* REVIEWS — as on the Services page */}
        <section className="hx-reviews section-pad">
          <header className="hx-reviews-head">
            <h2><SplitWords text="In their" /> <span className="muted"><SplitWords text="own words." /></span></h2>
          </header>
          <BookTestimonials cta={<SecondaryButton href="/reviews">View All Reviews</SecondaryButton>} />
        </section>

        <div className="sv-cta-wrap">
          <GrowBanner
            person="solo"
            className="sv-cta"
            title="Not sure where to start?"
            text="Book a session with the team. We’ll look at your business and tell you what to do first."
            button="Book Now"
          />
        </div>

        {faq && (
          <section className="hx-faq section-pad">
            <header className="hx-head">
              <h2>Questions,<br /><span className="muted">answered.</span></h2>
              <div className="hx-head-aside"><SecondaryButton href="#contact">Have another one?</SecondaryButton></div>
            </header>
            <div className="hx-faq-list">
              <Accordion items={faq.items.map((it) => ({ q: nameOf(it), a: it.body.map((b, i) => <span key={b.i}>{i ? ' ' : ''}{rich(b.text)}</span>) }))} />
            </div>
          </section>
        )}

        {/* THE OTHER SERVICES — swipe or scroll sideways */}
        <nav className="sd-more section-pad" aria-label="Other services">
          <h2>We also <span className="muted">do this.</span></h2>
          <ul>
            {others.map((s) => (
              <li key={s.id}>
                <Link href={`/services/${s.id}`}>
                  <span className="sv-photo" style={{ '--at': SHOW[s.id].at } as CSSProperties}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
                    <img src={`/images/services/studio/${s.id}-640.webp`} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span>{s.title.replace('Workflow/AI', 'Workflow & AI')}<ArrowUpRight size={20} aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {posts.length > 0 && (
          <nav className="sd-read section-pad" aria-label="Related reading">
            <div>
              <h2>Related <span className="muted">reading.</span></h2>
              <SecondaryButton href="/blog">All Insights</SecondaryButton>
            </div>
            <ul>
              {posts.map((p) => (
                <li key={p.href}>
                  <Link href={p.href}><span>{p.title}</span><i><ArrowUpRight size={20} aria-hidden="true" /></i></Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* CONTACT — as on the Services page, with this service already chosen */}
        <section id="contact" className="home-contact hx-enquiry" aria-label="Contact Thinklab Digital Solutions">
          <ContactBook source={`services/${entry.slug}`} service={formService}>
            {doc.closing ? (
              <>
                <h2 className="sd-closing"><TwoTone text={doc.closing.heading!.text} /></h2>
                {doc.closing.body.map((b) => <p key={b.i}>{rich(b.text)}</p>)}
              </>
            ) : (
              <>
                <h2><SplitWords text="Tell us your goal." /><br /><span className="muted"><SplitWords text="We’ll plan it." /></span></h2>
                <p>Share a few details and we’ll tell you what will help first.</p>
              </>
            )}
            <ul className="home-contact-lines">
              <li>
                <a href={`mailto:${BRAND.email}`}><span className="home-contact-icon"><Mail size={16} /></span>{BRAND.email}</a>
              </li>
              {BRAND.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href}><span className="home-contact-icon"><Phone size={16} /></span>{p.label} <span className="micro-label">{p.region}</span></a>
                </li>
              ))}
            </ul>
            <div className="home-contact-next">
              <h3>What happens next</h3>
              <ol>
                <li>We reply within one business day.</li>
                <li>We get to know your goals on an introductory call.</li>
                <li>We propose the right scope of work for you.</li>
              </ol>
            </div>
          </ContactBook>
        </section>
      </div>
    </>
  );
}

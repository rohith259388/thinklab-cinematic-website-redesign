'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import RichContent, { type RichBlock } from '@/components/content/RichContent';
import ContentToc from '@/components/content/ContentToc';
import ArticleFaqSection from '@/components/content/ArticleFaqSection';
import { GalleryBackLink } from '@/components/transition/ProjectTransition';
import ProjectsMarquee from '@/components/projects/ProjectsMarquee';
import ProjectsCta from '@/components/projects/ProjectsCta';
import type { WorkItem } from '@/components/projects/data';
import { CountUp } from '@/components/ui/Reveal';
import { watchInView } from '@/lib/inview';
import type { LiveEntry } from '@/lib/live';
import type { ArticleFaqData } from '@/lib/cms/schema';
import type { Section, StructuredDoc, TocEntry } from '@/lib/cms/structure';
import type { RelatedLinks } from '@/lib/related';
import CaseHero from './CaseHero';
import CaseRail from './CaseRail';
import CaseNext from './CaseNext';
import './case-study.css';

export type Metric = { value: string; label: string };
export type CaseProject = { current?: WorkItem; next?: WorkItem; items: WorkItem[]; index: number };

const NONE: string[] = [];
const CHAPTER = /^(\d{1,2})\s*[—–-]\s+(\S.*)$/;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** "01 — Website Redesign" headings become numbered chapters (big display number + title). */
function chapterize(sections: Section<RichBlock>[]): Section<RichBlock>[] {
  return sections.map((s) => {
    if (s.kind !== 'h' || s.num) return s;
    const m = s.c.text.match(CHAPTER);
    if (!m) return s;
    const html = s.c.html?.replace(/^(\s*(?:<[^>]+>\s*)*)\d{1,2}\s*[—–-]\s+/, '$1');
    return { ...s, num: m[1].padStart(2, '0'), c: { ...s.c, text: m[2], html } };
  });
}

type Sec = Section<RichBlock>;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
const textOf = (s: Sec) => (s.kind === 'h' || s.kind === 'p' ? s.c.text.trim() : '');
const isShort = (s: Sec) => (s.kind === 'h' || s.kind === 'p') && textOf(s).length <= 70 && !/[.!?]$/.test(textOf(s));

/**
 * Shapes the editor's copy into case-study visuals (published view only; the Studio editor keeps
 * the plain structure so every line stays click-to-edit):
 * - an opening heading that just repeats the client's name is dropped (the hero already says it);
 * - "Product → Order → Payment" lines become a numbered flow;
 * - "We delivered:" followed by a run of short lines becomes a deliverables grid.
 */
function shapeStory(sections: Sec[], name: string, descriptor?: string): Sec[] {
  const words = [name, descriptor].flatMap((t) => (t ? [t.split(/\s+/)[0].toLowerCase()] : [])).filter((w) => w.length > 2);
  let out = sections;
  // A title + subtitle pair opening the copy ("Amaraone — Website & Digital Marketing for
  // Sandhatri Group" / "Building the digital presence…"): only a lead paragraph may precede it.
  const h = out.findIndex((s) => !(s.kind === 'p' && s.lead));
  const title = textOf(out[h] ?? out[0]).toLowerCase();
  if (out[h]?.kind === 'h' && out[h + 1]?.kind === 'h' && words.some((w) => title.includes(w))) out = out.filter((_, i) => i !== h);

  const shaped: Sec[] = [];
  for (let i = 0; i < out.length; i++) {
    const s = out[i];
    const text = textOf(s);
    const steps = text.split(/\s*→\s*/).filter(Boolean);
    if (steps.length >= 3 && text.length <= 180) {
      const html = steps
        .map((t, k) => `${k ? '<i aria-hidden="true"></i>' : ''}<span role="listitem"><b>${String(k + 1).padStart(2, '0')}</b>${esc(t)}</span>`)
        .join('');
      shaped.push({ kind: 'raw', html: `<div class="cs-flow" role="list">${html}</div>` });
      continue;
    }
    if (s.kind === 'h' && /:$/.test(text)) {
      let j = i + 1;
      while (j < out.length && isShort(out[j]) && !/:$/.test(textOf(out[j]))) j++;
      if (j - i - 1 >= 3) {
        const list = out.slice(i + 1, j).map((x) => `<li>${esc(textOf(x))}</li>`).join('');
        shaped.push({
          kind: 'raw',
          html: `<div class="cs-deliver"><p class="cs-deliver-intro">${esc(text.replace(/:$/, ''))}</p><ul>${list}</ul></div>`,
        });
        i = j - 1;
        continue;
      }
    }
    shaped.push(s);
  }
  return shaped;
}

/** Words in the story, for the reading-time estimate. */
function countWords(sections: Section<RichBlock>[]): number {
  const n = (t?: string) => (t ? t.split(/\s+/).filter(Boolean).length : 0);
  return sections.reduce((sum, s) => {
    switch (s.kind) {
      case 'p':
      case 'h':
      case 'note':
        return sum + n(s.c.text);
      case 'checklist':
        return sum + s.items.reduce((a, c) => a + n(c.text), 0);
      case 'cards':
      case 'steps':
        return sum + s.items.reduce((a, c) => a + n(c.title.text) + n(c.body?.text), 0);
      case 'stats':
        return sum + s.items.reduce((a, c) => a + n(c.label.text) + n(c.body?.text), 0);
      case 'facts':
        return sum + s.rows.reduce((a, r) => a + n(r.key) + n(r.value.text), 0);
      case 'quotes':
        return sum + s.items.reduce((a, q) => a + n(q.quote.text), 0);
      case 'callout':
        return sum + n(s.title.text) + n(s.body?.text);
      default:
        return sum;
    }
  }, 0);
}

/** "30%" → prefix "", 30, suffix "%" so the number can count up; anything else stays as written. */
function parseMetric(value: string) {
  const m = value.trim().match(/^([^\d]*)(\d{1,6})([^\d]*)$/);
  return m ? { prefix: m[1], end: Number(m[2]), suffix: m[3] } : null;
}

/** Scroll reveals for everything marked [data-reveal] and every top-level story block. */
function useCaseReveal(root: React.RefObject<HTMLElement | null>, off: boolean, deps: unknown) {
  useEffect(() => {
    const el = root.current;
    if (!el || off) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-reveal], .cs-content > .rich-copy > *'));
    // Back from a case study / reduced motion: everything is simply there.
    if (document.documentElement.dataset.pt || reducedMotion()) return;
    const stops = items.map((item) => {
      item.dataset.rv = 'armed';
      let stop = () => {};
      stop = watchInView(item, 8, () => {
        stop();
        item.dataset.rv = 'in';
      });
      return () => stop();
    });
    return () => {
      stops.forEach((s) => s());
      items.forEach((item) => delete item.dataset.rv);
    };
  }, [root, off, deps]);
}

/** The lead paragraph, word by word: words light up from grey to ink as it scrolls through. */
function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>('[data-w]'));
    if (reducedMotion()) {
      spans.forEach((s) => s.setAttribute('data-lit', ''));
      return;
    }
    let raf = 0;
    let lit = -1;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(p * spans.length);
      if (n === lit) return;
      for (let i = 0; i < spans.length; i++) spans[i].toggleAttribute('data-lit', i < n);
      lit = n;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [text]);

  return (
    <p ref={ref} className="cs-statement">
      {words.map((w, i) => (
        <span key={i} data-w="">
          {w}{' '}
        </span>
      ))}
    </p>
  );
}

export default function CaseStudy({
  entry,
  alt,
  doc,
  metrics,
  faq,
  faqData,
  related,
  editing,
  html,
  back,
  label,
  project,
}: {
  entry: LiveEntry;
  alt: string;
  doc: StructuredDoc<RichBlock>;
  metrics: Metric[];
  faq?: ArticleFaqData;
  faqData: string | null;
  related?: RelatedLinks;
  editing: boolean;
  html?: string;
  back: string;
  label: string;
  project?: CaseProject;
}) {
  const root = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLElement>(null);
  const current = project?.current;
  const items = project?.items ?? [];

  const [name, descriptor] = useMemo(() => {
    const [head, ...tail] = entry.title.split(/\s+[—–]\s+/);
    return [head.replace(/\s*\(.*\)\s*$/, ''), tail.join(' — ') || undefined];
  }, [entry.title]);

  // The lead paragraph becomes the overview statement; numbered headings become chapters.
  const { statement, storyDoc, toc, minutes } = useMemo(() => {
    const sections = editing ? chapterize(doc.sections) : shapeStory(chapterize(doc.sections), name, descriptor);
    const leadAt = editing
      ? -1
      : sections.findIndex((s, i) => s.kind === 'p' && s.lead && !sections.slice(0, i).some((x) => x.kind === 'h'));
    const lead = leadAt >= 0 ? (sections[leadAt] as Extract<Section<RichBlock>, { kind: 'p' }>).c.text : undefined;
    const rest = leadAt >= 0 ? sections.filter((_, i) => i !== leadAt) : sections;
    const toc: TocEntry[] = rest.flatMap((s) =>
      s.kind === 'h' && s.level === 2 && !/[:→]/.test(s.c.text) ? [{ id: s.id, title: s.c.text, num: s.num }] : [],
    );
    const words = countWords(sections) + (lead ? 0 : entry.summary.split(/\s+/).length);
    return {
      statement: lead ?? entry.summary,
      storyDoc: { sections: rest, toc },
      toc,
      minutes: Math.max(1, Math.round(words / 220)),
    };
  }, [doc, editing, entry.summary, name, descriptor]);

  useCaseReveal(root, editing, storyDoc);
  // One chapter isn't worth a navigation rail: the story is then centred on its own.
  const rail = toc.length >= 2;

  const lines = current?.lineLabels ?? NONE;
  const scope = current?.tags && !/^Design · Development · Strategy$/.test(current.tags) ? current.tags : undefined;
  const year = current?.year ?? entry.date?.match(/\b(19|20)\d{2}\b/)?.[0];
  const marquee = useMemo(() => {
    const base = [name, ...lines, 'Case study'];
    return base.join('').length < 60 ? [...base, ...base] : base;
  }, [name, lines]);

  return (
    <div ref={root} className="cs" data-case={entry.slug}>
      <StageSetter page="projects" />
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqData }} />}

      <CaseHero
        slug={entry.slug}
        name={name}
        descriptor={descriptor}
        summary={entry.summary}
        image={entry.image}
        imageSize={entry.imageSize}
        alt={alt}
        year={year}
        lines={lines}
        metrics={metrics}
        back={back}
        label={label}
      />

      <div className="cs-body pj-page" data-occlude>
        {/* ── Overview ── */}
        <section className="cs-intro" aria-label="Overview">
          <div className="cs-intro-main">
            <Statement text={statement} />
          </div>
          <aside className="cs-facts" data-reveal aria-label="Project facts">
            <dl>
              <div>
                <dt>Client</dt>
                <dd>{name}</dd>
              </div>
              {lines.length > 0 && (
                <div>
                  <dt>Services</dt>
                  <dd className="cs-chips">
                    {lines.map((l) => (
                      <span key={l}>{l}</span>
                    ))}
                  </dd>
                </div>
              )}
              {scope && (
                <div>
                  <dt>Scope</dt>
                  <dd>{scope}</dd>
                </div>
              )}
              {year && (
                <div>
                  <dt>Year</dt>
                  <dd>{year}</dd>
                </div>
              )}
              <div>
                <dt>Read</dt>
                <dd>
                  {minutes} min{toc.length > 1 ? ` · ${toc.length} chapters` : ''}
                </dd>
              </div>
            </dl>
            <Link href="/contact" className="cs-facts-cta">
              Start a similar project <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        </section>

        {/* ── Results ── */}
        {metrics.length > 0 && (
          <section className="cs-results" aria-label="Results" data-reveal>
            <div className="cs-results-grid" style={{ '--n': metrics.length } as CSSProperties}>
              {metrics.map((m) => {
                const parsed = parseMetric(m.value);
                return (
                  <div key={m.label} className="cs-metric">
                    <strong>
                      {parsed ? <CountUp end={parsed.end} prefix={parsed.prefix} suffix={parsed.suffix} duration={1.8} /> : m.value}
                    </strong>
                    <span className="cs-metric-label">{m.label}</span>
                  </div>
                );
              })}
            </div>
            <span className="cs-results-ring" aria-hidden="true" />
          </section>
        )}

        {/* ── Story ── */}
        <section ref={story} id="story" className={`cs-story${rail ? '' : ' cs-story--solo'}`} aria-label="Case study">
          <CaseRail toc={rail ? toc : []} story={story} />
          <div className="cs-content">
            {toc.length >= 3 && <ContentToc toc={toc} mobile />}
            <RichContent doc={storyDoc} editable={editing} html={html} />
            {faq && faq.items.length > 0 && <ArticleFaqSection faq={faq} editable={editing} />}

            {related && (related.service || related.posts.length > 0) && (
              <nav className="cs-related" aria-label="Related pages" data-reveal>
                {related.service && (
                  <Link href={related.service.href} className="cs-related-service">
                    <span className="micro-label">Related service</span>
                    <strong>{related.service.title}</strong>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </Link>
                )}
                {related.posts.length > 0 && (
                  <div className="cs-related-posts">
                    <span className="micro-label">Related reading</span>
                    <ul>
                      {related.posts.map((p) => (
                        <li key={p.href}>
                          <Link href={p.href}>
                            {p.title}
                            <ArrowUpRight size={15} aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </nav>
            )}
            <GalleryBackLink href={back} className="cs-backlink">
              <ArrowLeft size={15} /> Back to all {label.toLowerCase()}
            </GalleryBackLink>
          </div>
        </section>

        <ProjectsMarquee words={marquee} />
        {items.length > 0 && <ProjectsCta items={items} cms={false} />}
        {project?.next && <CaseNext next={project.next} position={((project.index + 1) % items.length) + 1} total={items.length} />}
      </div>
    </div>
  );
}

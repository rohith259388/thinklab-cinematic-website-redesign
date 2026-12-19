'use client';
import { useCanvasContent } from '@/components/cms/Canvas';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ensureGsap } from '@/lib/gsap';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import RichContent, { faqJsonLd, structureEntry } from './RichContent';
import { type LiveEntry } from '@/lib/live';
import type { PageKey } from '@/lib/motion';
import { Reveal } from '@/components/ui/Reveal';
import CareerApplyForm from '@/components/ui/CareerApplyForm';
import GrowCtaCard from '@/components/ui/GrowCtaCard';
import DetailVisualCharts from './DetailVisualCharts';
import ProjectHero from './ProjectHero';
import { dims } from '@/lib/dims';
import ArticleFaqSection from './ArticleFaqSection';
import type { ArticleFaqData } from '@/lib/cms/schema';
import { GalleryBackLink } from '@/components/transition/ProjectTransition';
import type { RelatedLinks } from '@/lib/related';
import CaseStudy, { type CaseProject } from '@/components/case-study/CaseStudy';
import { PrimaryButton } from '@/components/ui/SiteButton';
import { CAREERS_OPEN } from '@/lib/content';

export default function DetailPage({ entry: originalEntry, page, back, label, related, project }: { entry: LiveEntry; page: PageKey; back: string; label: string; related?: RelatedLinks; project?: CaseProject }) {
  const canvas=useCanvasContent();
  const entry=canvas.previewId && canvas.page ? {...originalEntry,...canvas.page} : originalEntry;
  const isJob = back === '/careers';
  const unifiedLayout = page === 'services' || page === 'blog' || isJob;
  const chartKind = isJob ? 'careers' : page === 'services' ? 'services' : 'blog';
  const destination = isJob ? '#apply' : '/contact';
  const cta = isJob ? 'Apply for this role' : 'Let’s talk about your project';
  const { metrics, blocks } = useMemo(() => {
    const metrics: { value: string; label: string }[] = [];
    if (back === '/projects') { for (let i = 0; i < 4; i += 2) { if (/^[0-9#]/.test(entry.blocks[i]?.text || '') && entry.blocks[i + 1]) metrics.push({ value: entry.blocks[i].text, label: entry.blocks[i + 1].text }); } }
    const metricText = new Set(metrics.flatMap(m => [m.value, m.label]));
    const blocks = entry.blocks.map((b, i) => ({ ...b, i })).filter(b => !['p', 'h2', 'h3', 'h4', 'h5'].includes(b.type) || (!metricText.has(b.text) && b.text !== entry.summary && b.text !== 'Visit our events page'));
    return { metrics, blocks };
  }, [entry.blocks, entry.summary, back]);
  const faq = 'faq' in entry ? (entry.faq as ArticleFaqData | undefined) : undefined;
  const faqItems = (faq?.items ?? []).filter((it) => it.title.trim() && it.body.trim());
  // FAQ structured data covers FAQ blocks inside the body and the article's own FAQ section.
  const faqData = faqJsonLd(faqItems.length ? [...blocks, { type: 'faqs', text: faq!.heading, items: faqItems }] : blocks);
  const altText = 'alt' in entry && typeof entry.alt === 'string' ? entry.alt : entry.title;
  const projectHero = page === 'projects' && Boolean(entry.image);
  const body = useRef<HTMLDivElement>(null);
  const editing = Boolean(canvas.previewId);
  const html = 'html' in entry ? (entry.html as string | undefined) : undefined;
  // Published HTML arrives sanitized from the server (lib/cms/safe-html.ts). Admin Studio's
  // live preview sends draft HTML straight to the browser, so only there is the sanitizer
  // loaded, on demand, keeping it out of every visitor's JavaScript.
  const [sanitize, setSanitize] = useState<((h: string) => string) | null>(null);
  useEffect(() => {
    if (!editing) return;
    let live = true;
    import('@/lib/cms/sanitize').then((m) => live && setSanitize(() => m.sanitizeArticleHtml));
    return () => { live = false; };
  }, [editing]);
  // Auto-layout: the editor's copy is read for lists, facts, steps, quotes… (lib/cms/structure).
  // While editing, draft HTML is held back until the sanitizer has loaded.
  const doc = useMemo(
    () => (editing ? structureEntry(blocks, sanitize ? html : undefined, sanitize ?? undefined) : structureEntry(blocks, html)),
    [blocks, html, editing, sanitize],
  );

  // Case-study content rises into the expanded page block by block as it scrolls in.
  useEffect(() => {
    const root = body.current;
    if (editing || !root) return;
    const { gsap, ScrollTrigger } = ensureGsap();
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll<HTMLElement>(
        projectHero
          ? '.detail-aside, .project-metrics > div, .rich-copy > *, .detail-end > *'
          : '.rx-cards > *, .rx-prose-card, .rx-visual-card, .rx-stats > *, .rx-steps > li, .rx-quotes > *, .rx-checklist, .rx-facts, .rx-note, .rx-callout, .rx-heading--num',
      );
      gsap.set(items, { y: 56, autoAlpha: 0 });
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.09, ease: 'power3.out', overwrite: true }),
      });
    }, root);
    return () => ctx.revert();
  }, [projectHero, editing, entry.slug, doc]);
  // Project case studies have their own cinematic template (it keeps the card → hero transition's end frame).
  if (projectHero) {
    return (
      <CaseStudy
        entry={entry}
        alt={altText}
        doc={doc}
        metrics={metrics}
        faq={faq}
        faqData={faqData}
        related={related}
        editing={editing}
        html={html}
        back={back}
        label={label}
        project={project}
      />
    );
  }
  return <><StageSetter page={page} />{projectHero && <ProjectHero slug={entry.slug} title={entry.title} summary={entry.summary} category={entry.category} date={entry.date} image={entry.image} imageSize={entry.imageSize} alt={altText} back={back} label={label} />}<div ref={body} className={projectHero ? 'project-detail-body' : 'ink-surface'} {...(projectHero ? { 'data-light-surface': '' } : {})}>{!projectHero && <header className="detail-header"><GalleryBackLink href={back} className="text-link"><ArrowLeft size={15} /> {label}</GalleryBackLink>{unifiedLayout ? (
    <div className={`detail-header-grid mt-6${isJob ? ' detail-header-grid--solo' : ''}`}>
      <div className="detail-header-main">
        <Reveal>
          <h1 data-cms-entry="title">{entry.title}</h1>
          <p className="micro-label">{entry.category}{entry.date && ` / ${entry.date}`}</p>
          <p data-cms-entry="summary" className="detail-deck mt-7">{entry.summary}</p>
          {isJob && (
            <div className="mt-7">
              {CAREERS_OPEN ? (
                <PrimaryButton href="#apply">
                  {cta}
                </PrimaryButton>
              ) : (
                <PrimaryButton type="button" disabled>
                  Applications closed
                </PrimaryButton>
              )}
            </div>
          )}
        </Reveal>
      </div>
      {/* Job pages keep their own "Apply" call to action; no growth-session card there. */}
      {!isJob && (
        <div className="detail-header-aside">
          <Reveal delay={0.2}>
            <GrowCtaCard />
          </Reveal>
        </div>
      )}
    </div>
  ) : (
    <Reveal><h1 data-cms-entry="title">{entry.title}</h1><p className="micro-label">{entry.category}{entry.date && ` / ${entry.date}`}</p><p data-cms-entry="summary" className="detail-deck mt-7">{entry.summary}</p></Reveal>
  )}</header>}
    <div className={`detail-layout${projectHero ? ' detail-layout--after-hero' : ''}${unifiedLayout ? ' detail-layout--centered' : ''}`}>{!unifiedLayout && <aside className="detail-aside"><span className="micro-label">{label}</span><p>Ideas, expertise and a shared ambition.<br />Thinklab Digital Solutions.</p><Link href={destination}>{cta}<ArrowUpRight size={16} /></Link><GalleryBackLink href={back}>Explore more<ArrowUpRight size={16} /></GalleryBackLink></aside>}<article>
      {entry.image && !projectHero && (
        <div data-cms-entry="image" className="detail-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={entry.image}
            alt={altText}
            {...dims(entry.imageSize)}
            loading="eager"
            decoding="async"
            className="detail-adaptive-img"
          />
        </div>
      )}
      {metrics.length > 0 && <div className="project-metrics">{metrics.map(m => <div key={m.label}><strong>{m.value}</strong><span>{m.label}</span></div>)}</div>}
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqData }} />}
      {unifiedLayout && <DetailVisualCharts doc={doc} kind={chartKind} title={entry.title} category={entry.category} />}
      <RichContent doc={doc} editable={editing} html={html} cardProse={unifiedLayout} />
      {faq && faq.items.length > 0 && <ArticleFaqSection faq={faq} editable={editing} />}
      {page === 'blog' && /vijayawada/i.test(`${entry.slug} ${entry.title} ${entry.category}`) && (
        <div className={unifiedLayout ? 'rx-prose-card mt-6' : 'mt-6'}>
          <p className="m-0 text-sm text-[#c6c2d2]">
            Looking for digital marketing in Vijayawada? See our{' '}
            <Link href="/services/digital-marketing" className="text-[#c5b0ff] underline underline-offset-4">
              Digital Marketing services
            </Link>.
          </p>
        </div>
      )}
      {isJob && CAREERS_OPEN && <CareerApplyForm role={entry.title} roleSlug={entry.slug} />}
      {isJob && !CAREERS_OPEN && (
        <div id="apply" className="job-closed-box glass mt-12">
          <span className="micro-label">Inactive role</span>
          <h3>Applications are closed.</h3>
          <p>This role is currently inactive and we are not accepting applications right now.</p>
        </div>
      )}
      {related && (related.service || related.posts.length > 0) && (
        <nav className="related-links" aria-label="Related pages">
          {related.service && (
            <p className="related-service">
              <span className="micro-label">Related service</span>
              <Link href={related.service.href}>{related.service.title}<ArrowUpRight size={16} /></Link>
            </p>
          )}
          {related.posts.length > 0 && (
            <>
              <h2 className="micro-label">Related reading</h2>
              <ul>
                {related.posts.map((p) => (
                  <li key={p.href}><Link href={p.href}>{p.title}<ArrowUpRight size={15} /></Link></li>
                ))}
              </ul>
            </>
          )}
        </nav>
      )}
      <div className="detail-end">{!isJob && <><PrimaryButton href={destination}>{cta}</PrimaryButton><p className="mt-6 text-xs text-[#aaa6b2]">Have a different challenge in mind? We’d love to hear it.</p></>}<GalleryBackLink href={back} className="text-link mt-7"><ArrowLeft size={15} /> Back to {label.toLowerCase()}</GalleryBackLink></div>
    </article></div></div></>;
}

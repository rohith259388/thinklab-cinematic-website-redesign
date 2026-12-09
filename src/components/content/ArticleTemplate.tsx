'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import { GalleryBackLink } from '@/components/transition/ProjectTransition';
import GrowCtaCard from '@/components/ui/GrowCtaCard';
import { dims } from '@/lib/dims';
import type { LiveEntry } from '@/lib/live';
import type { RelatedLinks } from '@/lib/related';
import RichContent from './RichContent';
import ArticleTalkCta from './ArticleTalkCta';
import ContentToc from './ContentToc';
import ArticleFaqSection from './ArticleFaqSection';
import { useDetailDoc } from './useDetailDoc';
import { ReadingProgress, ShareRow, useBlockReveal } from './ReadKit';

/**
 * Insights article, in the homepage theme: a dark editorial header (category, date,
 * reading time, title, deck, byline + share), the cover image straddling onto the
 * paper panel, then a sticky "On this page" rail beside a calm reading column,
 * the article FAQ, a dark call-to-action card and "Keep reading".
 */
export default function ArticleTemplate({ entry: original, related }: { entry: LiveEntry; related?: RelatedLinks }) {
  const { entry, editing, html, doc, toc, faq, faqData, altText, minutes } = useDetailDoc(original);
  const paper = useRef<HTMLDivElement>(null);
  useBlockReveal(paper, [entry.slug, doc], editing);

  const vijayawada = /vijayawada/i.test(`${entry.slug} ${entry.title} ${entry.category}`);

  return (
    <>
      <StageSetter page="blog" />
      <ReadingProgress target={paper} />

      <header className={`art-hero${entry.image ? ' art-hero--cover' : ''}`}>
        <GalleryBackLink href="/blog" className="art-back">
          <ArrowLeft size={15} /> Insights
        </GalleryBackLink>
        <div className="art-hero-grid">
          <div className="art-hero-main">
            <div className="art-meta">
              {entry.category && <span className="art-chip">{entry.category}</span>}
              {entry.date && <span>{entry.date}</span>}
              <span>{minutes} min read</span>
            </div>
            <h1 data-cms-entry="title">{entry.title}</h1>
          </div>
          {/* "Ready to grow?" booking card beside the title. */}
          <aside className="art-hero-aside" aria-label="Book a growth session">
            <GrowCtaCard />
          </aside>
        </div>
        <div className="art-byline">
          <span className="art-avatar" aria-hidden="true">T</span>
          <span className="art-byline-text">
            <strong>Thinklab Digital Solutions</strong>
            <small>Strategy · Design · Technology</small>
          </span>
          <ShareRow title={entry.title} />
        </div>
      </header>

      <div ref={paper} className="studio-content read-paper art-paper">
        {entry.image && (
          <figure data-cms-entry="image" className="art-cover">
            {dims(entry.imageSize).width ? (
              // Resized per device (a phone gets ~400px, not the full upload).
              <Image
                src={entry.image}
                alt={altText}
                {...(dims(entry.imageSize) as { width: number; height: number })}
                sizes="(max-width: 700px) calc(100vw - 28px), min(1240px, 91vw)"
                priority
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={entry.image} alt={altText} loading="eager" decoding="async" />
            )}
          </figure>
        )}

        <div className={`art-layout${toc.length ? '' : ' art-layout--solo'}`}>
          {toc.length > 0 && (
            <aside className="art-aside">
              <ContentToc toc={toc} />
              <div className="art-aside-share">
                <span className="micro-label">Share this article</span>
                <ShareRow title={entry.title} compact />
              </div>
            </aside>
          )}

          <article className="art-body">
            {toc.length > 0 && <ContentToc toc={toc} mobile />}
            {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqData }} />}
            {entry.summary && (
              <p data-cms-entry="summary" className="art-lead">
                {entry.summary}
              </p>
            )}
            <RichContent doc={doc} editable={editing} html={html} midInsert={<ArticleTalkCta />} midInsertCount={3} />
            {faq && faq.items.length > 0 && <ArticleFaqSection faq={faq} editable={editing} />}

            {vijayawada && (
              <p className="art-local">
                Looking for digital marketing in Vijayawada? See our{' '}
                <Link href="/services/digital-marketing">Digital Marketing services</Link>.
              </p>
            )}

            {related?.service && (
              <Link href={related.service.href} className="art-service">
                <span className="micro-label">Related service</span>
                <strong>{related.service.title}</strong>
                <span className="round-arrow" aria-hidden="true">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            )}
          </article>
        </div>

        <section className="art-cta" aria-label="Work with us">
          <div>
            <span className="micro-label">Put this into practice</span>
            <h2>
              Turn this insight
              <br />
              <span>into results.</span>
            </h2>
            <p>Tell us where your business is today. We’ll come back with a clear, honest growth plan.</p>
          </div>
          <Link href="/contact" className="hero-cta">
            <span className="hero-cta-spark" aria-hidden="true" />
            <span className="hero-cta-label">Get Your Growth Plan</span>
            <span className="hero-cta-icon" aria-hidden="true">
              <ArrowUpRight size={18} />
            </span>
          </Link>
        </section>

        {related && related.posts.length > 0 && (
          <nav className="art-more" aria-label="Keep reading">
            <div className="art-more-head">
              <h2>
                Keep <span className="muted">reading.</span>
              </h2>
              <Link href="/blog" className="round-link">
                All insights{' '}
                <span className="round-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            </div>
            <ul>
              {related.posts.map((p, n) => (
                <li key={p.href}>
                  <Link href={p.href}>
                    <span className="art-more-num">{String(n + 1).padStart(2, '0')}</span>
                    <span className="art-more-title">{p.title}</span>
                    <ArrowUpRight size={22} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}

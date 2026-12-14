'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ensureGsap } from '@/lib/gsap';
import { SecondaryButton } from '@/components/ui/SiteButton';
import { GalleryBackLink } from '@/components/transition/ProjectTransition';
import { isDarkLogoCard, isProjectCover } from '@/components/transition/cardShader';
import { dims } from '@/lib/dims';
import type { Metric } from './CaseStudy';

/**
 * Case-study hero. At rest it is exactly the end frame of the card → hero transition (the
 * `.project-hero` / `.ph-logo` / `.ph-scrim` frame, see ProjectTransition's heroInset), so the
 * morph dissolves into it invisibly. On top: the name, what we did, the summary, the CTA and
 * glass metric chips.
 *
 * It is sticky: the story panel slides up over it like a curtain while the artwork slowly
 * zooms, the copy lifts away and a veil darkens the frame.
 */
export default function CaseHero({
  slug,
  name,
  descriptor,
  summary,
  image,
  imageSize,
  alt,
  year,
  lines,
  metrics,
  back,
  label,
}: {
  slug: string;
  name: string;
  descriptor?: string;
  summary: string;
  image: string;
  imageSize?: [number, number];
  alt: string;
  year?: string;
  lines: string[];
  metrics: Metric[];
  back: string;
  label: string;
}) {
  const hero = useRef<HTMLElement>(null);
  const isCover = isProjectCover(image, slug);
  const isDark = !isCover && isDarkLogoCard(slug);

  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    const { gsap } = ensureGsap();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      // Direct visits (no card transition) still get a composed entrance.
      if (!document.documentElement.dataset.pt && !reduced) {
        gsap.fromTo(
          '[data-pt-copy] > *',
          { y: 42, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.95, stagger: 0.08, ease: 'power3.out', delay: 0.3 },
        );
        gsap.fromTo('.ph-logo img', { scale: 1.08 }, { scale: 1, duration: 2, ease: 'expo.out' });
      }
      if (reduced) return;
      // The curtain: scrubbed over the first screen of scrolling, while the story covers the hero.
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${window.innerHeight}`,
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        })
        .to('.ph-logo', isCover ? { scale: 1.16, yPercent: -5 } : { scale: 0.82, yPercent: -16 }, 0)
        .to('.cs-hero-copy', { y: -110, autoAlpha: 0, ease: 'power1.in' }, 0)
        .to('.cs-hero-metrics', { y: -170, autoAlpha: 0, ease: 'power1.in' }, 0)
        .to('.cs-hero-veil', { opacity: 1 }, 0);
    }, el);
    return () => ctx.revert();
  }, [isCover]);

  return (
    <section
      ref={hero}
      className={`project-hero cs-hero${isCover ? ' project-hero--cover' : ''}${isDark ? ' project-hero--dark' : ''}`}
      data-project-hero={slug}
      data-project-cover={isCover ? '1' : undefined}
      data-project-dark={isDark ? '1' : undefined}
      {...(!isCover && !isDark ? { 'data-light-surface': '' } : {})}
    >
      <div className="ph-frame">
        <div className="ph-logo" data-cms-entry="image">
          {image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={image} alt={alt} {...dims(imageSize)} decoding="async" loading="eager" fetchPriority="high" />
          )}
        </div>
        {isCover && <div className="ph-scrim" aria-hidden="true" />}
        <div className="cs-hero-veil" aria-hidden="true" />

        <div className="ph-copy cs-hero-copy" data-pt-copy>
          <div className="cs-hero-meta">
            <GalleryBackLink href={back} className="cs-back">
              <ArrowLeft size={14} /> All {label.toLowerCase()}
            </GalleryBackLink>
            <span className="cs-hero-sep" aria-hidden="true" />
            <span className="micro-label">
              Case study{year ? ` · ${year}` : ''}
            </span>
            {lines.length > 0 && (
              <span className="cs-hero-lines">
                {lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </span>
            )}
          </div>
          <h1 data-cms-entry="title" className="cs-title">
            <span className="cs-title-name">{name}</span>
            {descriptor && (
              <>
                <span className="sr-only"> — </span>
                <span className="cs-title-desc">{descriptor}</span>
              </>
            )}
          </h1>
          <p data-cms-entry="summary" className="ph-summary cs-summary">
            {summary}
          </p>
          <div className="cs-hero-actions">
            <Link href="/contact" className="hero-cta ph-cta">
              <span className="hero-cta-spark" aria-hidden="true" />
              <span className="hero-cta-label">Start a similar project</span>
              <span className="hero-cta-icon" aria-hidden="true">
                <ArrowUpRight size={18} />
              </span>
            </Link>
            <SecondaryButton href="#story" icon={<ArrowDown className="h-4 w-4" aria-hidden="true" />}>
              Read the case study
            </SecondaryButton>
          </div>
        </div>

        {metrics.length > 0 && (
          <ul className="cs-hero-metrics" data-pt-copy aria-label="Results">
            {metrics.slice(0, 2).map((m) => (
              <li key={m.label}>
                <strong>{m.value}</strong>
                <span>{m.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

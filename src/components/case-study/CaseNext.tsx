'use client';

import Link from 'next/link';
import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { secondaryButtonClass } from '@/components/ui/SiteButton';
import { ensureGsap } from '@/lib/gsap';
import { useProjectTransition } from '@/components/transition/ProjectTransition';
import { isDarkLogoCard } from '@/components/transition/cardShader';
import { dims } from '@/lib/dims';
import type { WorkItem } from '@/components/projects/data';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * "Next project": the next case study's card grows into place as it scrolls in, leans toward
 * the pointer, and on click opens straight into that case study with the shared card → hero
 * transition (and closes back into this card on Back).
 */
export default function CaseNext({ next, position, total }: { next: WorkItem; position: number; total: number }) {
  const pt = useProjectTransition();
  const section = useRef<HTMLElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  useEffect(() => {
    const el = section.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Returning from the next case study: the closing card must land on a settled frame.
    if (document.documentElement.dataset.pt) return;
    const { gsap } = ensureGsap();
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: 0.6 },
        })
        .fromTo('.cs-next-frame', { scale: 0.82, yPercent: 8 }, { scale: 1, yPercent: 0 }, 0)
        // Phones have no spare room on the right: the slide would start past the screen edge.
        .fromTo('.cs-next-title > span', { xPercent: matchMedia('(max-width: 767px)').matches ? 0 : 6 }, { xPercent: 0 }, 0);
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const t = tilt.current;
    const v = visual.current;
    if (e.pointerType !== 'mouse' || !t || !v) return;
    const r = t.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      t.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
      t.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
      v.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      v.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
  };

  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    tilt.current?.style.setProperty('--rx', '0deg');
    tilt.current?.style.setProperty('--ry', '0deg');
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const v = visual.current;
    if (!pt || !v || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    cancelAnimationFrame(raf.current);
    tilt.current?.classList.add('is-flat');
    pt.open(v, { slug: next.slug, href: next.href, image: next.image, bent: false, cover: next.cover, dark: isDarkLogoCard(next.slug) });
  };

  return (
    <section ref={section} className="cs-next" aria-label="Next project">
      <div className="cs-next-top">
        <span className="micro-label">
          <span className="status-dot" />
          Next project
        </span>
        <span className="micro-label cs-next-count">
          {pad(position)} / {pad(total)}
        </span>
      </div>
      <Link
        href={next.href}
        className="cs-next-link"
        onPointerEnter={() => pt?.prefetch(next.href, next.image)}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={onClick}
        aria-label={`Next project: ${next.title}`}
      >
        <div className="cs-next-text">
          <h2 className="cs-next-title">
            <span>{next.title}</span>
          </h2>
          <p className="cs-next-tags">{next.tags}</p>
          {next.lineLabels.length > 0 && (
            <ul className="cs-next-lines">
              {next.lineLabels.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
          <span className={secondaryButtonClass('cs-next-go')}>
            View case study
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="cs-next-frame">
          <div ref={tilt} className="cs-next-tilt">
            <div
              ref={visual}
              className={`cs-next-visual${next.cover ? ' is-cover' : isDarkLogoCard(next.slug) ? ' is-dark' : ''}`}
              data-pt-card={next.slug}
              data-pt-cover={next.cover ? '1' : undefined}
              data-pt-dark={isDarkLogoCard(next.slug) ? '1' : undefined}
            >
              {next.cover ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img className="cs-next-img" src={next.image} alt={next.alt || next.title} {...dims(next.imageSize)} loading="lazy" decoding="async" />
              ) : (
                <span className="cs-next-logo" data-pt-logo>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={next.image} alt={next.alt || next.title} {...dims(next.imageSize)} loading="lazy" decoding="async" />
                </span>
              )}
              <span className="cs-next-glare" aria-hidden="true" />
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}

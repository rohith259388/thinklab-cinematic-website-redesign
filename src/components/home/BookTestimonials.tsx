'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Star } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { TESTIMONIALS } from '@/lib/content';
import { ensureGsap } from '@/lib/gsap';
import type { ProjectCard } from '@/components/home/ProjectGallery';
import { isDarkLogoCard, isProjectCover } from '@/components/transition/cardShader';

type Review = (typeof TESTIMONIALS)[number];

/** Flip length and pause between flips, in timeline units. */
const FLIP = 1;
const STEP = 1.35;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Testimonials as a book, the same on every screen size. The section pins; scrolling opens the
 * cover and then turns one page per review. Each spread: the client on the left page (their
 * project's image when we have one, otherwise a monogram) and their review on the right.
 *
 * Leaves: leaf 0 is the cover (front: cover art, back: client 0). Leaf k (k ≥ 1) has review
 * k-1 on its front and client k on its back. The last review lies on the base page beneath.
 */
export default function BookTestimonials({ projects = [] }: { projects?: ProjectCard[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const total = TESTIMONIALS.length;

  useEffect(() => {
    const stage = stageRef.current;
    const book = bookRef.current;
    if (!stage || !book) return;
    const { gsap, ScrollTrigger } = ensureGsap();
    const leaves = Array.from(book.querySelectorAll<HTMLElement>('[data-leaf]'));
    const pinTarget = stage.closest<HTMLElement>('.tb-section') ?? stage;
    const meta = stage.querySelector<HTMLElement>('.tb-meta');

    // Size the book to the space actually left under the heading, so heading, button,
    // book and counter always share one screen. Pages are 1.28× (phones 1.6×) taller than wide.
    const fit = () => {
      const narrow = window.innerWidth < 900;
      const ratio = narrow ? 1.6 : 1.28;
      const gap = parseFloat(getComputedStyle(stage).rowGap) || 16;
      const availH = stage.clientHeight - (meta?.offsetHeight ?? 0) - gap - 12;
      const byHeight = availH / ratio;
      const byWidth = (Math.min(window.innerWidth, document.documentElement.clientWidth) * 0.94) / 2;
      const pw = Math.max(120, Math.min(byHeight, byWidth, narrow ? 300 : 500));
      stage.style.setProperty('--pw', `${pw.toFixed(1)}px`);
    };
    fit();

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: {
          // Pin the whole section, so its heading and button stay on screen with the book.
          trigger: pinTarget,
          pin: pinTarget,
          start: 'top top',
          end: () => `+=${window.innerHeight * (leaves.length * 0.75 + 0.6)}`,
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
        // On the timeline, not the trigger: the scrub keeps turning pages after scrolling stops.
        onUpdate: () => {
          // A page counts as turned once it passes the spine.
          const t = tl.time();
          const turned = leaves.filter((_, k) => t > k * STEP + FLIP / 2).length;
          setActive(Math.max(0, Math.min(total - 1, turned - 1)));
        },
      });

      // Closed book, centred on its cover, tilted back: it slides to centre as the cover opens.
      tl.fromTo(
        book,
        { xPercent: -25, rotateX: 18, scale: 0.92 },
        { xPercent: 0, rotateX: 7, scale: 1, duration: FLIP, ease: 'power2.inOut' },
        0,
      );

      leaves.forEach((leaf, k) => {
        const at = k * STEP;
        const zFlat = 100 - k;
        const zTurned = 10 + k;
        leaf.style.zIndex = String(zFlat);
        tl.fromTo(
          leaf,
          { rotateY: 0 },
          {
            rotateY: -180,
            duration: FLIP,
            onUpdate() {
              const r = Number(gsap.getProperty(leaf, 'rotateY'));
              leaf.style.zIndex = String(r < -90 ? zTurned : zFlat);
            },
          },
          at,
        );
        // Light across the turning page: darkens as it lifts, clears as it lands.
        const front = leaf.querySelector('[data-shade="front"]');
        const back = leaf.querySelector('[data-shade="back"]');
        if (front) tl.fromTo(front, { opacity: 0 }, { opacity: 0.5, duration: FLIP / 2, ease: 'power1.in' }, at);
        if (back) tl.fromTo(back, { opacity: 0.5 }, { opacity: 0, duration: FLIP / 2, ease: 'power1.out' }, at + FLIP / 2);
      });

      // Rest on the last spread before the page moves on.
      tl.to({}, { duration: 0.6 });
    }, stage);

    // Sections above (the journey, the project gallery) load after this one and change the
    // page height; re-measure so the pin starts exactly when the section reaches the top.
    let pending = 0;
    let lastH = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      window.clearTimeout(pending);
      pending = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);
    ScrollTrigger.addEventListener('refreshInit', fit);
    // Others may have created their triggers first: measure once everything is in place.
    const settle = window.setTimeout(() => ScrollTrigger.refresh(), 400);

    return () => {
      ro.disconnect();
      window.clearTimeout(pending);
      window.clearTimeout(settle);
      ScrollTrigger.removeEventListener('refreshInit', fit);
      ctx.revert();
    };
  }, [total]);

  // Match a reviewer to one of our projects by company name, for the left-page image.
  const projectFor = (r: Review) => {
    const c = norm(r.company);
    if (!c) return undefined;
    return projects.find((p) => {
      const t = norm(p.title);
      return p.image && t && (t.includes(c) || c.includes(t));
    });
  };

  const clientPage = (r: Review, i: number) => {
    const p = projectFor(r);
    const cover = p?.image ? isProjectCover(p.image, p.slug) : false;
    const dark = p ? isDarkLogoCard(p.slug) : false;
    return (
      <div className="tb-page tb-page--left">
        {p?.image ? (
          <div className={`tb-photo${cover ? ' is-cover' : ''}${dark ? ' is-dark' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image} alt={p.alt || r.company} loading="lazy" decoding="async" />
          </div>
        ) : (
          <div className="tb-monogram" aria-hidden="true">
            <span>{initials(r.name)}</span>
          </div>
        )}
        <div className="tb-client">
          <span className="tb-client-company">{r.company}</span>
          <span className="tb-client-kicker">Client story</span>
        </div>
        <span className="tb-folio">{String(i * 2 + 1).padStart(2, '0')}</span>
      </div>
    );
  };

  const reviewPage = (r: Review, i: number) => (
    <div className="tb-page tb-page--right">
      <div className="tb-stars" aria-label="5 out of 5 stars">
        {[0, 1, 2, 3, 4].map((s) => (
          <Star key={s} size={14} fill="currentColor" stroke="none" />
        ))}
      </div>
      <blockquote className="tb-quote">
        “<CmsText field={`home.review.${i}.quote`}>{r.quote}</CmsText>”
      </blockquote>
      <figcaption className="tb-by">
        <span className="tb-by-name">
          <CmsText field={`home.review.${i}.name`}>{r.name}</CmsText>
        </span>
        <span className="tb-by-role">
          <CmsText field={`home.review.${i}.role`}>{r.role}</CmsText>
          {' · '}
          <CmsText field={`home.review.${i}.company`}>{r.company}</CmsText>
        </span>
      </figcaption>
      <span className="tb-folio">{String(i * 2 + 2).padStart(2, '0')}</span>
    </div>
  );

  const last = total - 1;

  return (
    <div ref={stageRef} className="tb-stage">
      <div className="tb-scene">
        <div ref={bookRef} className="tb-book">
          {/* Base page: the last review, under every leaf. */}
          <figure className="tb-base">{reviewPage(TESTIMONIALS[last]!, last)}</figure>

          {/* Cover */}
          <div data-leaf className="tb-leaf">
            <div className="tb-face tb-face--front tb-cover">
              <Image
                src="/images/thinklab-logo-white.png"
                alt="Thinklab Digital Solutions"
                width={913}
                height={292}
                sizes="220px"
                className="tb-cover-logo"
              />
              <span className="tb-cover-title">
                In their
                <br />
                own words.
              </span>
              <span className="tb-cover-foot">Client stories · Vol. 01</span>
              <span data-shade="front" className="tb-shade" />
            </div>
            <div className="tb-face tb-face--back">
              {clientPage(TESTIMONIALS[0]!, 0)}
              <span data-shade="back" className="tb-shade" />
            </div>
          </div>

          {/* One leaf per page turn: review k-1 on the front, client k on the back. */}
          {TESTIMONIALS.slice(1).map((client, j) => {
            const k = j + 1;
            return (
              <div key={client.name} data-leaf className="tb-leaf">
                <figure className="tb-face tb-face--front">
                  {reviewPage(TESTIMONIALS[k - 1]!, k - 1)}
                  <span data-shade="front" className="tb-shade" />
                </figure>
                <div className="tb-face tb-face--back">
                  {clientPage(client, k)}
                  <span data-shade="back" className="tb-shade" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="tb-meta" aria-hidden="true">
        <span className="tb-count">
          <b key={active}>{String(active + 1).padStart(2, '0')}</b> / {String(total).padStart(2, '0')}
        </span>
        <span className="tb-hint">Scroll to turn the page</span>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { CmsText } from '@/components/cms/Canvas';
import { TESTIMONIALS } from '@/lib/content';

const two = (n: number) => String(n).padStart(2, '0');

/** The one testimonial card: company logo on the left, review on the right (stacked on phones). */
function TestimonialCard({ index, clone }: { index: number; clone: boolean }) {
  const r = TESTIMONIALS[index]!;
  const field = `home.review.${index}`;
  return (
    <li className="tp-page" aria-hidden={clone || undefined}>
      <div className="tp-brand" style={{ background: r.logoBg }}>
        <div>
          <Image
            src={r.logo}
            alt={clone ? '' : `${r.company} logo`}
            fill
            sizes="260px"
            draggable={false}
          />
        </div>
      </div>
      <figure>
        <svg className="tp-mark" viewBox="0 0 40 30" aria-hidden="true">
          <path
            fill="currentColor"
            d="M17 1C7 3 0 10 0 20a9 9 0 1 0 9-9c1-3 4-5 8-6zM39 1C29 3 22 10 22 20a9 9 0 1 0 9-9c1-3 4-5 8-6z"
          />
        </svg>
        <blockquote>
          <CmsText field={`${field}.quote`}>{r.quote}</CmsText>”
        </blockquote>
        <figcaption>
          <b><CmsText field={`${field}.name`}>{r.name}</CmsText></b>
          <span><CmsText field={`${field}.role`}>{r.role}</CmsText></span>
          <span><CmsText field={`${field}.company`}>{r.company}</CmsText></span>
        </figcaption>
        <span className="tp-count" aria-hidden="true">
          {two(index + 1)} / {two(TESTIMONIALS.length)}
        </span>
      </figure>
    </li>
  );
}

/**
 * Seamless infinite horizontal auto-scrolling testimonial cards (desktop and mobile).
 * Uses a subpixel-accumulated rAF scroll loop over a doubled list so manual drag/swipe
 * and continuous auto-scrolling work together without snapping or jumping at the seam.
 * It stops under the mouse and carries on when the mouse leaves.
 */
export default function BookTestimonials() {
  const trackRef = useRef<HTMLUListElement>(null);
  const loopItems = [...TESTIMONIALS, ...TESTIMONIALS];

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const pages = Array.from(track.querySelectorAll<HTMLElement>('.tp-page'));
    if (pages.length < 2) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = false;
    let paused = false;
    let hovering = false;
    let dragging = false;
    let raf = 0;
    let last = 0;
    let carry = 0;
    let resumeTimer: number | undefined;

    const getHalfWidth = () => {
      const mid = pages[TESTIMONIALS.length];
      return mid ? mid.offsetLeft - pages[0]!.offsetLeft : track.scrollWidth / 2;
    };

    const step = (now: number) => {
      raf = 0;
      if (!inView || paused || reduced) return;
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const half = getHalfWidth();
      if (half > 0 && track.scrollWidth > track.clientWidth + 4) {
        carry += 70 * dt;
        const px = Math.trunc(carry);
        if (px >= 1) {
          carry -= px;
          let next = track.scrollLeft + px;
          if (next >= half) next -= half;
          track.scrollLeft = next;
        }
      }
      raf = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (raf || !inView || paused || reduced) return;
      last = 0;
      carry = 0;
      raf = requestAnimationFrame(step);
    };

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const onPause = () => {
      paused = true;
      if (resumeTimer !== undefined) {
        window.clearTimeout(resumeTimer);
        resumeTimer = undefined;
      }
      stopLoop();
    };

    const resumeAfter = (delay: number) => {
      if (resumeTimer !== undefined) window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        if (hovering) return; // stays stopped until the mouse leaves
        paused = false;
        startLoop();
      }, delay);
    };

    // Mouse only: a tap on a phone also fires "enter", but never a matching "leave".
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      hovering = true;
      onPause();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      hovering = false;
      if (!dragging) resumeAfter(150);
    };

    const onResume = () => resumeAfter(1200);

    // Keyboard focus pauses it; focus from a mouse click does not.
    const onFocus = () => {
      if (track.matches(':focus-visible')) onPause();
    };

    const wrapOnManualScroll = () => {
      if (!paused) return;
      const half = getHalfWidth();
      if (half <= 0) return;
      if (track.scrollLeft >= half) track.scrollLeft -= half;
      else if (track.scrollLeft <= 1) track.scrollLeft += half;
    };

    let dragStartX = 0;
    let dragStartLeft = 0;
    const onMouseDown = (e: MouseEvent) => {
      dragging = true;
      dragStartX = e.pageX;
      dragStartLeft = track.scrollLeft;
      track.classList.add('is-dragging');
      onPause();
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      e.preventDefault();
      const half = getHalfWidth();
      let next = dragStartLeft - (e.pageX - dragStartX) * 1.3;
      if (half > 0) {
        while (next < 0) next += half;
        while (next >= half) next -= half;
      }
      track.scrollLeft = next;
    };
    const onMouseUp = () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      onResume();
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0.15 },
    );
    io.observe(track);

    track.addEventListener('pointerenter', onEnter);
    track.addEventListener('pointerleave', onLeave);
    track.addEventListener('touchstart', onPause, { passive: true });
    track.addEventListener('touchend', onResume, { passive: true });
    // Sent instead of touchend once the browser takes the swipe over as a native scroll.
    track.addEventListener('touchcancel', onResume, { passive: true });
    track.addEventListener('scroll', wrapOnManualScroll, { passive: true });
    track.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    track.addEventListener('focusin', onFocus);
    track.addEventListener('focusout', onResume);

    return () => {
      io.disconnect();
      stopLoop();
      if (resumeTimer !== undefined) window.clearTimeout(resumeTimer);
      track.removeEventListener('pointerenter', onEnter);
      track.removeEventListener('pointerleave', onLeave);
      track.removeEventListener('touchstart', onPause);
      track.removeEventListener('touchend', onResume);
      track.removeEventListener('touchcancel', onResume);
      track.removeEventListener('scroll', wrapOnManualScroll);
      track.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      track.removeEventListener('focusin', onFocus);
      track.removeEventListener('focusout', onResume);
    };
  }, []);

  return (
    <ul ref={trackRef} className="tp-track" aria-label="Client reviews" tabIndex={0}>
      {loopItems.map((r, idx) => (
        <TestimonialCard
          key={`${r.name}-${idx}`}
          index={idx % TESTIMONIALS.length}
          clone={idx >= TESTIMONIALS.length}
        />
      ))}
    </ul>
  );
}

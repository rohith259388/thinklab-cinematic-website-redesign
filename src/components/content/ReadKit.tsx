'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { Check, Link2 } from 'lucide-react';
import { ensureGsap } from '@/lib/gsap';
import { REVEAL_SELECTOR } from './useDetailDoc';

/** Thin lavender bar along the top of the screen that fills as the reader moves through `target`. */
export function ReadingProgress({ target }: { target: RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = target.current;
      if (!el || !bar.current) return;
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight * 0.6);
      const p = Math.min(1, Math.max(0, -r.top / total));
      bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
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
  }, [target]);
  return (
    <div className="read-progress" aria-hidden="true">
      <span ref={bar} />
    </div>
  );
}

/** Share to LinkedIn, visit Instagram, or copy the link. */
export function ShareRow({ compact = false }: { title?: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const open = (make: (url: string) => string) => {
    const url = window.location.href.split('#')[0];
    window.open(make(url), '_blank', 'noopener,noreferrer,width=640,height=560');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <div className={`share-row${compact ? ' share-row--compact' : ''}`}>
      <button
        type="button"
        onClick={() => open((u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`)}
        aria-label="Share on LinkedIn"
      >
        in
      </button>
      <a
        href="https://www.instagram.com/thinklab_digital_solutions?lqvp=MTdlMHVpZ3V4bDRjbg=="
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Thinklab Digital Solutions on Instagram"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      </a>
      <button type="button" onClick={copy} aria-label={copied ? 'Link copied' : 'Copy link'} className={copied ? 'is-done' : undefined}>
        {copied ? <Check size={15} /> : <Link2 size={15} />}
      </button>
    </div>
  );
}

/** Structured content blocks rise in as they scroll into view. */
export function useBlockReveal(root: RefObject<HTMLElement | null>, deps: unknown[], disabled: boolean) {
  useEffect(() => {
    const el = root.current;
    if (disabled || !el) return;
    const { gsap, ScrollTrigger } = ensureGsap();
    const ctx = gsap.context(() => {
      const items = el.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
      gsap.set(items, { y: 46, autoAlpha: 0 });
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.08, ease: 'power3.out', overwrite: true }),
      });
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, ...deps]);
}

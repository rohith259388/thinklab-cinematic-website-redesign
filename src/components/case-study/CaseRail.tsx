'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { TocEntry } from '@/lib/cms/structure';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Sticky chapter rail beside the story: the current chapter is lit, a filament fills as you
 * read, and a thin bar across the top of the window tracks the same progress.
 * Progress is written straight to the DOM (no re-render per scroll frame).
 */
export default function CaseRail({ toc, story }: { toc: TocEntry[]; story: React.RefObject<HTMLElement | null> }) {
  const [active, setActive] = useState(toc[0]?.id ?? '');
  const fill = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const count = useRef<HTMLElement>(null);
  // Numbered chapters mixed with plain sections ("The Challenge", "Our Approach" → 01, 02…):
  // the plain ones read as group titles and the chapters sit under them with their own numbers.
  const mixed = toc.some((t) => t.num) && toc.some((t) => !t.num);

  useEffect(() => {
    const root = story.current;
    if (!root) return;
    const heads = toc.map((t) => document.getElementById(t.id)).filter((el): el is HTMLElement => Boolean(el));
    let raf = 0;
    let last = '';
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.32;
      const r = root.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height - line)));
      if (fill.current) fill.current.style.transform = `scaleY(${p.toFixed(4)})`;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (count.current) count.current.textContent = `${Math.round(p * 100)}%`;
      let current = heads[0]?.id ?? '';
      for (const h of heads) if (h.getBoundingClientRect().top <= line) current = h.id;
      if (current !== last) {
        last = current;
        setActive(current);
      }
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
  }, [toc, story]);

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const y = el.getBoundingClientRect().top + window.scrollY - 130;
    if (window.__lenis) window.__lenis.scrollTo(y, { force: true, duration: 1.1 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
    history.replaceState(null, '', `#${id}`);
  };

  return (
    <>
      <span className="cs-progress" aria-hidden="true">
        <i ref={bar} />
      </span>
      {toc.length > 0 && (
        <nav className="cs-rail" aria-label="Chapters">
          <div className="cs-rail-head">
            <span className="micro-label">Chapters</span>
            <span ref={count} className="cs-rail-count" aria-hidden="true">
              0%
            </span>
          </div>
          <div className="cs-rail-body">
            <span className="cs-rail-line" aria-hidden="true">
              <i ref={fill} />
            </span>
            <ol>
              {toc.map((t, i) => (
                <li key={t.id} className={[t.id === active && 'is-active', mixed && (t.num ? 'is-sub' : 'is-group')].filter(Boolean).join(' ') || undefined}>
                  <a href={`#${t.id}`} onClick={(e) => go(e, t.id)} aria-current={t.id === active ? 'location' : undefined}>
                    <span className="cs-rail-num">{t.num ?? (mixed ? '' : pad(i + 1))}</span>
                    <span className="cs-rail-title">{t.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
          <Link href="/contact" className="cs-rail-cta">
            Start a similar project <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      )}
    </>
  );
}

'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { SERVICES } from '@/lib/content';
import { SHOW } from './show';

const ALL = SERVICES.map((s) => ({ ...s, ...SHOW[s.id], title: s.title.replace('Workflow/AI', 'Workflow & AI') }));

/** Of each service's share of the scroll, how much it simply stays on screen before the next rises. */
const REST = 0.34;

/**
 * The services, one at a time: the section holds still while each photo is pulled up over
 * the last one by the scroll itself; the words and the heading's last word follow. On touch screens a sideways swipe does the same.
 * The home page shows the first few (`limit`) with a button to the rest (`cta`).
 */
export default function ServicesShow({ limit, cta }: { limit?: number; cta?: ReactNode }) {
  const items = ALL.slice(0, limit);
  /** The scroll in service-lengths; the last service only rests. */
  const lengths = items.length - 1 + REST;
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const touch = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(0);

  /** How far the pinned section travels; 0 when it is the swiped version. */
  const travel = () => {
    // Null once the page has been left, while a queued scroll frame can still run.
    const section = root.current;
    const stage = section?.querySelector<HTMLElement>('.sv-stage');
    return section && stage ? Math.max(0, section.offsetHeight - stage.offsetHeight) : 0;
  };

  useEffect(() => {
    const ul = list.current!;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const run = travel();
      const last = Math.floor(lengths);
      if (run > 1) {
        const at = Math.min(lengths, Math.max(0, (-root.current!.getBoundingClientRect().top / run) * lengths));
        const i = Math.min(last, Math.floor(at));
        const rise = i === last ? 0 : Math.min(1, Math.max(0, (at - i - REST) / (1 - REST)));
        [...ul.children].forEach((li, n) => (li as HTMLElement).style.setProperty('--rise', String(n <= i ? 1 : n === i + 1 ? rise : 0)));
        setActive(rise > 0.5 ? i + 1 : i);
        return;
      }
      setActive(Math.min(last, Math.max(0, ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4 && ul.scrollLeft > 0
        ? last
        : Math.round(ul.scrollLeft / ((ul.children[1] as HTMLElement).offsetLeft - (ul.children[0] as HTMLElement).offsetLeft || 1)))));
    };
    const schedule = () => { raf ||= requestAnimationFrame(sync); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    ul.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ul.removeEventListener('scroll', schedule);
    };
  }, [lengths]);

  /** Scrolls the page to a service: when it is tabbed to, or swiped to. */
  const show = (i: number, glide = false) => {
    const run = travel();
    if (run <= 1 || i === active) return;
    requestAnimationFrame(() => {
      if (!root.current) return;
      const top = window.scrollY + root.current.getBoundingClientRect().top + ((i + REST / 3) / lengths) * run;
      if (window.__lenis) window.__lenis.scrollTo(top, glide ? { duration: 1.1, force: true } : { immediate: true, force: true });
      else window.scrollTo({ top, behavior: glide ? 'smooth' : 'instant' });
    });
  };

  return (
    <section ref={root} className="sv-show" style={{ '--lengths': lengths } as CSSProperties} aria-label="Our services">
      <span id="services" aria-hidden="true" />
      <div className="sv-stage">
        <header className="sv-top">
          <h2>
            <span className="sr-only">What we do</span>
            <span className="sv-do" aria-hidden="true">
              We do{' '}
              <span className="sv-word">
                {items.map((s, i) => <span key={s.id} data-at={i === active ? 'now' : i < active ? 'past' : 'next'}>{s.word}</span>)}
              </span>
            </span>
          </h2>
          <div className="sv-aside">
            <p><CmsText field="services.list.body">Pick one, or let them work together. One team looks after all of it.</CmsText></p>
            {cta}
          </div>
        </header>

        <ul
          ref={list}
          className="sv-list"
          onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const x = e.changedTouches[0].clientX - touch.current.x;
            const y = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.5) show(Math.min(items.length - 1, Math.max(0, active - Math.sign(x))), true);
          }}
        >
          {items.map((s, i) => (
            <li key={s.id} data-at={i === active ? 'now' : i < active ? 'past' : 'next'} style={{ '--at': s.at, '--rise': i ? 0 : 1, zIndex: i } as CSSProperties}>
              <Link href={`/services/${s.id}`} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(i); }}>
                <span className="sv-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already sized and optimised */}
                  <img
                    src={`/images/services/studio/${s.id}-640.webp`}
                    srcSet={`/images/services/studio/${s.id}-640.webp 640w, /images/services/studio/${s.id}-full.webp 896w`}
                    sizes="(orientation: portrait) 92vw, 50vw"
                    alt={s.alt}
                    width={896}
                    height={1152}
                    decoding="async"
                    fetchPriority="low"
                  />
                </span>
                <span className="sv-words">
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <span className="sv-foot">
                    <ul>{s.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
                    <span className="sv-orb" aria-hidden="true">
                      <svg viewBox="0 0 120 120">
                        <defs><path id={`sv-orb-${s.id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
                        <text><textPath href={`#sv-orb-${s.id}`} textLength="287" lengthAdjust="spacingAndGlyphs">EXPLORE SERVICE · EXPLORE SERVICE ·</textPath></text>
                      </svg>
                      <i><ArrowUpRight size={24} /></i>
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

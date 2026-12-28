'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SERVICES } from '@/lib/content';
import { SplitWords } from '@/components/ui/Reveal';
import { ensureGsap } from '@/lib/gsap';
import OrbitButton from './OrbitButton';

const STATEMENT =
  'Your ads, your website and your follow-up should all tell the same story. So we plan them together, build them together, and stay to make them better.';

const ITEMS: { id: string; body: string; alt: string }[] = [
  { id: 'strategic-planning', body: 'Know what to do first, what it costs and what it should bring back.', alt: 'Strategist pinning notes to a white wall' },
  { id: 'brand-strategy', body: 'A clear position, look and voice that people remember and trust.', alt: 'Hands choosing colour samples beside blank packaging boxes' },
  { id: 'digital-marketing', body: 'Search, ads and social that reach people when they’re ready to buy.', alt: 'Two people filming a ceramic vase in a daylight studio' },
  { id: 'website-development', body: 'Fast, beautiful websites that turn visits into enquiries and sales.', alt: 'Designer sketching page layouts at a desk by a window' },
  { id: 'workflow-automation', body: 'Replies, reminders and routine work that take care of themselves.', alt: 'Shop owner smiling at a message on a phone behind the counter' },
  { id: 'crm-services', body: 'Every lead and conversation in one place, so no one is forgotten.', alt: 'Account manager on a call, taking notes by a window' },
  { id: 'pr-events', body: 'Launches and stories that get people in the room, and talking after.', alt: 'Guests laughing together at a daytime launch event' },
];

/** The seven services. Desktop: one large photo that changes as you read. Phone and tablet: swipe. */
export default function ServiceShowcase() {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  // Photos download before the section arrives; each one wipes in only once it can be drawn.
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState<string[]>([]);

  useEffect(() => {
    // The service at the middle of the screen owns the photo. Read from the layout on every
    // scroll, so a fast jump can never leave the photo and the text out of step.
    const rows = Array.from(list.current!.children);
    let raf = 0;
    const sync = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      setActive(Math.max(0, rows.findLastIndex((r) => r.getBoundingClientRect().top <= mid)));
    };
    const schedule = () => { raf ||= requestAnimationFrame(sync); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    const early = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); early.disconnect(); } }, { rootMargin: '250% 0px' });
    early.observe(root.current!);

    const { gsap } = ensureGsap();
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(root.current!.querySelectorAll('.sx-statement span'), { opacity: 0.16 }, {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: '.sx-statement', start: 'top 78%', end: 'bottom 48%', scrub: true },
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      early.disconnect();
      mm.revert();
    };
  }, []);

  const swipe = (dir: number) => {
    const el = list.current!;
    el.scrollBy({ left: dir * (el.firstElementChild as HTMLElement).offsetWidth, behavior: 'smooth' });
  };

  return (
    <section ref={root} className="sx-show" aria-label="What we do">
      <p className="sx-statement">
        {STATEMENT.split(' ').map((w, i) => <span key={i} className={/together/.test(w) ? 'sx-hl' : undefined}>{w} </span>)}
      </p>

      <header id="what-we-do">
        <h2><SplitWords text="What we do." /></h2>
        <div className="sx-arrows">
          <button type="button" aria-label="Previous service" onClick={() => swipe(-1)}><ArrowLeft size={20} aria-hidden="true" /></button>
          <button type="button" aria-label="Next service" onClick={() => swipe(1)}><ArrowRight size={20} aria-hidden="true" /></button>
        </div>
      </header>

      <div className="sx-show-grid">
        <div className="sx-screen" aria-hidden="true">
          <div>
            {near && ITEMS.map((s, i) => (
              <img
                key={s.id}
                src={`/images/services/studio/${s.id}-full.webp`}
                alt=""
                data-on={i <= active && (i === 0 || ready.includes(s.id))}
                ref={(img) => {
                  // decode() resolves once the photo is ready to paint, cached or not.
                  if (img && !ready.includes(s.id)) img.decode().then(() => setReady((r) => (r.includes(s.id) ? r : [...r, s.id])), () => {});
                }}
              />
            ))}
          </div>
        </div>

        <ol ref={list}>
          {ITEMS.map((s) => {
            const service = SERVICES.find((x) => x.id === s.id)!;
            const title = service.title.replace('Workflow/AI', 'Workflow & AI');
            return (
              <li key={s.id}>
                <Link href={`/services/${s.id}`}>
                  <img
                    src={`/images/services/studio/${s.id}-640.webp`}
                    srcSet={`/images/services/studio/${s.id}-640.webp 640w, /images/services/studio/${s.id}-full.webp 896w`}
                    sizes="(max-width: 700px) 80vw, 44vw"
                    alt={s.alt}
                    width={896}
                    height={1152}
                    loading="lazy"
                    decoding="async"
                  />
                  <h3>{title}</h3>
                  <p>{s.body}</p>
                  <div className="sx-foot">
                    <ul>{service.capabilities.slice(0, 3).map((c) => <li key={c}>{c}</li>)}</ul>
                    <OrbitButton id={s.id} text="EXPLORE SERVICE" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

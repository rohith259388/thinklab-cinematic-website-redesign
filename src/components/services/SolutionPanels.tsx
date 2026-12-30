'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';
import './solution-panels.css';

/**
 * Film and page for each solution, found by its name in the copy. Each film is a rendered 3D loop:
 * /videos/solutions/<film>.mp4, its first frame as <film>.webp, and <film>-still.webp, the same
 * objects on a clear background for the closed panel. Cached for 30 days: raise V when they change.
 */
const V = 9;
// The first match counts, so "Content & Messaging" comes before "Content Marketing", and "System Integration" before "Integration"
const KINDS: { name: RegExp; film: string; href: string; link: string }[] = [
  { name: /positioning/i, film: 'positioning', href: '#contact', link: 'Find Your Position' },
  { name: /messaging/i, film: 'messaging', href: '/content-marketing', link: 'See Content Marketing' },
  { name: /brand campaigns/i, film: 'campaign', href: '/services/digital-marketing', link: 'See Digital Marketing' },
  { name: /visual identity/i, film: 'identity', href: '/projects', link: 'See Our Work' },
  { name: /workflow design/i, film: 'workflow', href: '#contact', link: 'Plan Your Workflow' },
  { name: /process automation/i, film: 'process', href: '#contact', link: 'Automate Your Work' },
  { name: /market analysis/i, film: 'market-analysis', href: '#contact', link: 'Analyse Your Market' },
  { name: /business roadmap/i, film: 'business-roadmap', href: '#contact', link: 'Get Your Roadmap' },
  { name: /performance strategy/i, film: 'performance-strategy', href: '#contact', link: 'Set Your Goals' },
  { name: /growth planning/i, film: 'growth-planning', href: '#contact', link: 'Plan Your Growth' },
  { name: /event promotion/i, film: 'event-promotion', href: '#contact', link: 'Promote Your Event' },
  { name: /event registration/i, film: 'event-registration', href: '#contact', link: 'Set Up Registrations' },
  { name: /audience engagement/i, film: 'event-audience', href: '#contact', link: 'Plan Your Event' },
  { name: /crm setup/i, film: 'crm-setup', href: '#contact', link: 'Plan Your CRM' },
  { name: /sales pipeline/i, film: 'pipeline', href: '#contact', link: 'Build Your Pipeline' },
  { name: /workflow automation/i, film: 'crm-automation', href: '/services/workflow-automation', link: 'See Workflow Automation' },
  { name: /system integration/i, film: 'crm-sync', href: '#contact', link: 'Connect Your Tools' },
  { name: /integration/i, film: 'integration', href: '/services/crm-services', link: 'See CRM Services' },
  { name: /monitoring/i, film: 'monitoring', href: '/projects', link: 'See Our Work' },
  { name: /content/i, film: 'content', href: '/content-marketing', link: 'See Content Marketing' },
  { name: /social/i, film: 'social', href: '/social-media-marketing', link: 'See Social Media Marketing' },
  { name: /seo/i, film: 'seo', href: '/services/seo-company-vijayawada', link: 'See SEO Services' },
  { name: /email/i, film: 'mail', href: '#contact', link: 'Ask About Email Marketing' },
  { name: /ui\/ux/i, film: 'uiux', href: '/projects', link: 'See Our Work' },
  { name: /journey/i, film: 'journey', href: '#contact', link: 'Plan Your Journey' },
  { name: /business website/i, film: 'mobile', href: '/projects', link: 'See Our Websites' },
  { name: /hosting/i, film: 'hosting', href: '#contact', link: 'Ask About Hosting' },
];

/** Phones: the panels sit side by side and are swiped (as in solution-panels.css). */
const PHONE = '(max-width: 700px)';
const watchPhone = (tell: () => void) => {
  const media = window.matchMedia(PHONE);
  media.addEventListener('change', tell);
  return () => media.removeEventListener('change', tell);
};
const isPhone = () => window.matchMedia(PHONE).matches;

/** The film loads when its panel is first opened on screen, and plays only while it is. */
function Film({ name, playing }: { name: string; playing: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const src = `/videos/solutions/${name}.mp4?v=${V}`;

  useEffect(() => {
    const v = video.current!;
    if (!playing || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!v.getAttribute('src')) v.src = src;
    v.play().catch(() => {});
    return () => v.pause();
  }, [playing, src]);

  return (
    <div className="so-film" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
      <img src={`/videos/solutions/${name}-still.webp?v=${V}`} alt="" width={840} height={630} loading="lazy" decoding="async" />
      <video ref={video} poster={`/videos/solutions/${name}.webp?v=${V}`} width={1120} height={840} preload="none" muted loop playsInline disablePictureInPicture tabIndex={-1} />
    </div>
  );
}

/**
 * A service's solutions (for the services in ServicePage's PLAYED): four panels, one open at a time (hover, tap or
 * keyboard). A closed panel shows its objects as a still; opening it dims the light and rolls the film.
 * On a phone they are cards to swipe through, all of one height, and the one in view rolls its film.
 */
export default function SolutionPanels({ items }: { items: { title: string; text: string }[] }) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(0);
  const [live, setLive] = useState(false);
  const swipe = useSyncExternalStore(watchPhone, isPhone, () => false);

  // Films rest while the section is off screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.15 });
    io.observe(list.current!);
    return () => io.disconnect();
  }, []);

  // The card nearest the left edge is the open one.
  useEffect(() => {
    if (!swipe) return;
    const el = list.current!;
    let raf = 0;
    const settle = () => {
      raf = 0;
      const cards = [...el.children] as HTMLElement[];
      const atEnd = el.scrollLeft > el.scrollWidth - el.clientWidth - 4;
      setOpen(atEnd ? cards.length - 1 : Math.round(el.scrollLeft / (cards[1].offsetLeft - cards[0].offsetLeft)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(settle); };
    settle();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('scroll', onScroll);
    };
  }, [swipe]);

  const slideTo = (i: number) => {
    const cards = [...list.current!.children] as HTMLElement[];
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.current!.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  };

  // Stacked on a tablet, the panel above folding away can carry this one off the top of the screen.
  const choose = (i: number, panel: Element) => {
    if (swipe) return slideTo(i);
    setOpen(i);
    window.setTimeout(() => {
      if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 820);
  };

  return (
    <>
      <ul ref={list} className="so" data-long={items.some((it) => it.title.lastIndexOf(' ') > 13) || undefined} style={{ '--cols': items.map((_, i) => (i === open ? '2.3fr' : '1fr')).join(' ') } as CSSProperties}>
        {items.map((it, i) => {
          const kind = KINDS.find((k) => k.name.test(it.title));
          const cut = it.title.lastIndexOf(' ');
          return (
            <li key={it.title}>
              <Reveal className="so-rise" delay={i * 0.08} y={56}>
                <div className="so-panel" data-open={i === open || undefined} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(i); }}>
                  {kind && <Film name={kind.film} playing={live && i === open} />}
                  <h3>
                    <button type="button" aria-expanded={swipe ? undefined : i === open} aria-controls={swipe ? undefined : `${id}-${i}`} onClick={(e) => choose(i, e.currentTarget.closest('.so-panel')!)}>
                      <span>{it.title.slice(0, cut)}</span> <span>{it.title.slice(cut + 1)}</span>
                    </button>
                  </h3>
                  <div id={`${id}-${i}`} className="so-more">
                    <div>
                      <p>{it.text}</p>
                      {kind && <Link href={kind.href}>{kind.link}<ArrowUpRight size={18} aria-hidden="true" /></Link>}
                    </div>
                  </div>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
      {/* Phones only: where you are, and a tap to go elsewhere */}
      <div className="so-marks">
        {items.map((it, i) => <button key={it.title} type="button" aria-label={it.title} aria-current={i === open || undefined} onClick={() => slideTo(i)} />)}
      </div>
    </>
  );
}

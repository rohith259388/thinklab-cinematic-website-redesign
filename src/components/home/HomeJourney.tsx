'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { CmsText } from '@/components/cms/Canvas';
import { SecondaryButton } from '@/components/ui/SiteButton';
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Compass,
  Database,
  Gauge,
  Layers,
  LayoutTemplate,
  Mail,
  MessagesSquare,
  Monitor,
  Palette,
  PenLine,
  Plug,
  Search,
  Share2,
  ShoppingCart,
  Sparkles,
  Target,
  TrendingUp,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { ensureGsap } from '@/lib/gsap';
import { motion, sampleHomeJourney, type SceneState } from '@/lib/motion';
import { SERVICES } from '@/lib/content';

// Scroll windows of the four service chapters. The bulb melts into the globe before the first.
const CHAPTERS = [
  { at: 0.16, out: 0.3 },
  { at: 0.36, out: 0.5 },
  { at: 0.54, out: 0.68 },
  { at: 0.74, out: 0.92 },
];

type Offering = { title: string; description: string; href?: string; icon?: LucideIcon };

// The four offerings that orbit the globe for each featured service.
const OFFERINGS: Record<string, Offering[]> = {
  'digital-marketing': [
    { icon: PenLine, title: 'Content Marketing', description: 'Strategic content that attracts, engages and converts your ideal audience.', href: '/content-marketing' },
    { icon: Share2, title: 'Social Media Marketing', description: 'Results-driven social campaigns that boost brand visibility and engagement.', href: '/social-media-marketing' },
    { icon: Search, title: 'SEO Services', description: 'Data-backed SEO that strengthens your presence and organic rankings.' },
    { icon: Mail, title: 'Email Marketing', description: 'Targeted campaigns that nurture high-quality leads into loyal customers.' },
  ],
  'website-development': [
    { icon: Monitor, title: 'Business Websites', description: 'Fast, responsive sites that present your business with clarity and credibility.' },
    { icon: ShoppingCart, title: 'E-Commerce Platforms', description: 'Online stores built for smooth browsing, secure checkout and repeat sales.' },
    { icon: LayoutTemplate, title: 'Landing Pages', description: 'Focused, conversion-led pages that turn campaign traffic into enquiries.' },
    { icon: Gauge, title: 'CRO & Speed', description: 'Performance tuning and testing that lift load speed and conversion rates.' },
  ],
  'brand-strategy': [
    { icon: Target, title: 'Brand Positioning', description: 'A clear market position that sets you apart from competitors.' },
    { icon: Palette, title: 'Visual Identity', description: 'Logo, colour and type systems that make your brand instantly recognisable.' },
    { icon: MessagesSquare, title: 'Messaging', description: 'A consistent voice and key messages that communicate your value clearly.' },
    { icon: BookOpen, title: 'Brand Guidelines', description: 'Practical rules that keep every touchpoint professional and on-brand.' },
  ],
  'workflow-automation': [
    { icon: Workflow, title: 'Process Automation', description: 'Automated workflows that take repetitive manual work off your team.' },
    { icon: Layers, title: 'Marketing Workflows', description: 'Lead capture, follow-ups and nurturing that run on their own.' },
    { icon: Plug, title: 'System Integrations', description: 'Your CRM, forms, payments and tools connected into one flow.' },
    { icon: Bot, title: 'AI Assistants', description: 'AI chat assistants that answer customers around the clock.' },
  ],
};

const JOURNEY_SERVICES = SERVICES.slice(0, CHAPTERS.length).map((s) => ({
  ...s,
  title: s.title.replace('Workflow/AI', 'Workflow / AI'),
  offerings: (OFFERINGS[s.id] ?? s.capabilities.map((c) => ({ title: c, description: '' }))).slice(0, 4),
}));
const SERVICE_ICONS: Record<string, LucideIcon> = {
  'digital-marketing': TrendingUp,
  'website-development': Monitor,
  'brand-strategy': Palette,
  'workflow-automation': Workflow,
  'crm-services': Database,
  'strategic-planning': Compass,
  'pr-events': Sparkles,
};
const ALL_SERVICES: Offering[] = SERVICES.map((s) => ({
  icon: SERVICE_ICONS[s.id] ?? Sparkles,
  title: s.title.replace('Workflow/AI', 'Workflow / AI'),
  description: s.summary,
  href: `/services/${s.id}`,
}));
const ORBIT_SLOTS = Array.from({ length: Math.max(4, ALL_SERVICES.length) }, (_, i) => i);
const FINALE_FACE = JOURNEY_SERVICES.length;
const TOTAL = String(SERVICES.length).padStart(2, '0');

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const TAU = Math.PI * 2;
// The ring crosses the globe at a slant, like a planet's ring.
const TILT = (-16 * Math.PI) / 180; // rises to the right, dips to the left
const GLYPHS = '!<>-_/[]{}=+*^?#01';

/** Reveal `text` left→right, unrevealed tail rendered as signal noise. */
function decode(text: string, k: number, seed: number) {
  if (k >= 1) return text;
  if (k <= 0) return '';
  const shown = Math.floor(text.length * k);
  let out = text.slice(0, shown);
  const noise = Math.min(text.length - shown, 6);
  for (let i = 0; i < noise; i++) {
    out += text[shown + i] === ' ' ? ' ' : GLYPHS[(seed + i * 7 + shown * 3) % GLYPHS.length];
  }
  return out;
}

const scratch: SceneState = { ...motion.target };

/**
 * SCENE 01→04 — the pinned cinematic journey of the homepage.
 * The bulb melts into a globe; four cards orbit it on a tilted ring, showing the active
 * service's offerings. The WebGL organism lives behind; this conducts it with scroll.
 */
export default function HomeJourney() {
  const wrap = useRef<HTMLDivElement>(null);
  const heroIn = useRef<HTMLDivElement>(null);
  const prog = useRef<HTMLDivElement>(null);
  const serviceRefs = useRef<HTMLDivElement[]>([]);
  const slotRefs = useRef<HTMLDivElement[]>([]);
  const lockRef = useRef<HTMLDivElement>(null);
  const finale = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { gsap, ScrollTrigger } = ensureGsap();
    const el = wrap.current;
    if (!el) return;

    // Hero entrance — triggered when preloader finishes and opens the home page.
    let intro: gsap.core.Timeline | null = null;
    const playHero = () => {
      if (intro) return;
      intro = gsap.timeline();
      // Position-only reveal: content is visible in server HTML (no JS/slow load never
      // shows a blank hero), GSAP only slides it into place — it never sets opacity to 0.
      intro
        .fromTo('[data-hero-badge]', { y: 26 }, { y: 0, duration: 0.9, ease: 'power3.out' })
        .fromTo(
          '[data-hero-line]',
          { yPercent: 112, rotate: 3 },
          { yPercent: 0, rotate: 0, duration: 1.25, stagger: 0.12, ease: 'power4.out' },
          '-=0.5',
        )
        .fromTo('[data-hero-ui]', { y: 26 }, { y: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out' }, '-=0.7');
    };

    const onReady = () => playHero();

    // When the intro was skipped (already shown this session — see layout.tsx/IntroLoader.tsx),
    // the hero is already in its final server-rendered position.
    const introSkipped = !document.documentElement.classList.contains('js');
    if (!introSkipped) {
      if (motion.ready) playHero();
      else window.addEventListener('thinklab:ready', onReady, { once: true });
    }

    const serviceCards = serviceRefs.current;
    const slots = slotRefs.current;
    const lock = lockRef.current!;
    const rail = lock.querySelector<HTMLElement>('[data-rail]')!;
    const railItems = Array.from(rail.querySelectorAll<HTMLElement>('[data-rail-item]'));
    const ringSvgs = Array.from(lock.querySelectorAll<SVGSVGElement>('[data-ring-svg]'));
    const ringLines = Array.from(lock.querySelectorAll<SVGEllipseElement>('[data-ring-line]'));
    const ringDust = Array.from(lock.querySelectorAll<SVGEllipseElement>('[data-ring-dust]'));
    const ringClips = Array.from(lock.querySelectorAll<SVGRectElement>('[data-ring-clip]'));
    const ringTilts = Array.from(lock.querySelectorAll<SVGGElement>('[data-ring-tilt]'));
    const globeMask = lock.querySelector<SVGCircleElement>('[data-globe-mask]')!;
    const parts = serviceCards.map((card) => ({
      chars: Array.from(card.querySelectorAll<HTMLElement>('[data-char]')),
      fades: Array.from(card.querySelectorAll<HTMLElement>('[data-fade]')),
      caps: Array.from(card.querySelectorAll<HTMLElement>('[data-decode]')).map((n) => ({
        n,
        text: n.dataset.decode ?? '',
        last: '',
      })),
      ring: card.querySelector<HTMLElement>('[data-ring]'),
    }));
    const faces = slots.map((slot) => Array.from(slot.querySelectorAll<HTMLElement>('[data-face]')));

    const hero = heroIn.current!;
    const progEl = prog.current!;
    const narrow = window.matchMedia('(max-width: 700px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fin = finale.current!;
    const finItems = Array.from(fin.querySelectorAll<HTMLElement>('[data-fin]'));

    // Orbit geometry, re-measured on resize.
    let W = 0;
    let H = 0;
    const measure = () => {
      W = lock.clientWidth;
      H = lock.clientHeight;
      ringSvgs.forEach((r) => r.setAttribute('viewBox', `0 0 ${W} ${H}`));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(lock);

    // The orbit turns at one steady speed, like moons round a planet, and scrolling
    // carries it further round: cards pass behind the globe and come back out.
    const SPEED = reduced ? 0 : 0.18; // radians per second
    let drift = 0;
    let scrollRot = 0;
    let slotStep = 4;
    let finaleBlend = 0;
    let last = performance.now();
    let raf = 0;
    let lockOn = false;
    let activeFace = -1;

    const placeOrbit = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      drift += dt * SPEED;
      const rot = -Math.PI / 2 + drift + scrollRot;
      const inFinale = activeFace === FINALE_FACE;
      const targetCount = inFinale ? ALL_SERVICES.length : 4;
      const lerp = Math.min(1, dt * 8);
      slotStep += (targetCount - slotStep) * lerp;
      finaleBlend += ((inFinale ? 1 : 0) - finaleBlend) * lerp;

      const small = narrow.matches;
      const stickyShift = Math.max(0, H - el.getBoundingClientRect().bottom);
      const cx = W / 2;
      const cy = H * (small ? (inFinale ? 0.34 : 0.56) : 0.5) + stickyShift;
      // Approximate on-screen radius of the globe (camera framing in motion.ts).
      const R = small ? Math.min(W * 0.36, H * 0.2) : H * 0.3;
      // A tilted ring: wide and flat, so its far side passes behind the globe.
      // Expands slightly in the finale so all 7 services have clean breathing room.
      const rxBase = Math.min(W * 0.26, R * 1.7);
      const rxWide = Math.min(W * 0.34, R * 2.15);
      const rx = small ? W * 0.44 : rxBase + (rxWide - rxBase) * finaleBlend;
      const ry = rx * (small ? 0.42 : 0.28 + 0.04 * finaleBlend);

      const tc = Math.cos(TILT);
      const ts = Math.sin(TILT);
      slots.forEach((card, j) => {
        if (!inFinale && j >= 4) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          return;
        }
        const th = rot + (j * TAU) / slotStep;
        const sin = Math.sin(th);
        const lx = rx * Math.cos(th);
        const ly = ry * sin;
        const x = cx + lx * tc - ly * ts;
        const y = cy + lx * ts + ly * tc;
        const depth = (sin + 1) / 2; // 0 = far side, 1 = near side
        const s = 0.8 + 0.2 * depth;
        // On the far side a card fades out as the globe passes in front of it,
        // and fades back in as it comes out the other side.
        // Desktop badges ride the ring by their icon (label trailing); phone cards by their centre.
        const icon = card.querySelector<HTMLElement>('[data-active] .orbit-card-icon');
        const iconW = icon?.offsetWidth ?? 0;
        const half = ((iconW || card.offsetWidth) * s) / 2;
        const anchor = iconW ? `${(-iconW / 2).toFixed(1)}px` : '-50%';
        const behind = smooth(clamp01(-sin * 1.6));
        const cover = smooth(clamp01((R + half * 0.9 - Math.hypot(x - cx, (y - cy) * 0.6)) / (half * 2.2)));
        const vis = (0.6 + 0.4 * depth) * (1 - behind * cover);
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(${anchor}, -50%) scale(${s.toFixed(3)})`;
        card.style.transformOrigin = iconW ? `${(iconW / 2).toFixed(1)}px 50%` : '';
        card.style.opacity = vis.toFixed(3);
        card.style.visibility = vis < 0.02 ? 'hidden' : 'visible';
        card.style.zIndex = String(2 + Math.round(depth * 10));
      });

      // Ring: far half (masked by the globe) behind the cards, near half in front of the globe.
      // Its particles travel at the cards' angular speed, so the ring turns with them.
      const perim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
      const dustOffset = -((rot / TAU) * perim) % perim;
      [...ringLines, ...ringDust].forEach((e) => {
        e.setAttribute('cx', cx.toFixed(1));
        e.setAttribute('cy', cy.toFixed(1));
        e.setAttribute('rx', rx.toFixed(1));
        e.setAttribute('ry', ry.toFixed(1));
      });
      ringDust.forEach((d) => (d.style.strokeDashoffset = dustOffset.toFixed(1)));
      // Clip rects live in the ring's tilted frame: far half above its long axis, near half below.
      ringTilts.forEach((g) =>
        g.setAttribute('transform', `rotate(${((TILT * 180) / Math.PI).toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})`),
      );
      ringClips.forEach((c, k) => {
        c.setAttribute('x', (cx - W).toFixed(1));
        c.setAttribute('width', String(W * 2));
        c.setAttribute('y', (k === 0 ? cy - H : cy).toFixed(1));
        c.setAttribute('height', String(H));
      });
      globeMask.setAttribute('cx', cx.toFixed(1));
      globeMask.setAttribute('cy', cy.toFixed(1));
      globeMask.setAttribute('r', (R * 0.95).toFixed(1));
    };

    // The cards keep orbiting; only their text swaps to the active service.
    const showFace = (i: number) => {
      if (i === activeFace) return;
      const first = activeFace < 0;
      activeFace = i;
      faces.forEach((list) => list.forEach((f) => f.toggleAttribute('data-active', Number(f.dataset.face) === i)));
      if (first) return;
      // Make the change obvious: each card glows and flips its new text in, one after another.
      slots.forEach((slot, j) => {
        slot.style.setProperty('--swap-delay', `${j * 90}ms`);
        slot.classList.remove('is-swapping');
        void slot.offsetWidth; // restart the animation
        slot.classList.add('is-swapping');
      });
    };
    showFace(0);

    const loop = (now: number) => {
      raf = 0;
      placeOrbit(now);
      if (lockOn) raf = requestAnimationFrame(loop);
    };
    const setLockOn = (on: boolean) => {
      if (on === lockOn) return;
      lockOn = on;
      if (on && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onStageScroll = () => {
      const active = lock.style.visibility !== 'hidden' && el.getBoundingClientRect().bottom > 0;
      setLockOn(active);
      if (active) placeOrbit(performance.now());
    };
    window.addEventListener('scroll', onStageScroll, { passive: true });

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress;
        scrollRot = p * TAU * 1.5;
        // Conduct the organism.
        sampleHomeJourney(p, scratch);
        Object.assign(motion.target, scratch);

        // Hero lifts away as the melt begins.
        const heroOut = Math.min(1, p / 0.13);
        hero.style.transform = `translate3d(0, ${(-heroOut * 90).toFixed(2)}px, 0)`;
        hero.style.opacity = String(1 - heroOut);
        hero.style.visibility = heroOut >= 1 ? 'hidden' : 'visible';

        CHAPTERS.forEach((c, i) => {
          const enter = clamp01((p - c.at + 0.01) / 0.07);
          const exit = clamp01((p - c.out + 0.01) / 0.05);

          // The service heading: title rises letter by letter, copy fades in.
          const card = serviceCards[i];
          const pt = parts[i];
          if (!card || !pt) return;
          const live = enter > 0 && exit < 1;
          card.style.visibility = live ? 'visible' : 'hidden';

          const n = pt.chars.length;
          const stIn = Math.min(0.035, 0.42 / n);
          const stOut = Math.min(0.03, 0.5 / n);
          pt.chars.forEach((ch, j) => {
            const inK = smooth(clamp01((enter - 0.25 - j * stIn) / 0.3));
            const outK = smooth(clamp01((exit - j * stOut) / 0.5));
            ch.style.transform = `translate3d(0, ${((1 - inK) * 108 - outK * 108).toFixed(1)}%, 0)`;
          });

          const body = clamp01((enter - 0.55) / 0.35) * (1 - exit);
          pt.fades.forEach((f) => {
            f.style.opacity = body.toFixed(3);
            f.style.transform = `translate3d(0, ${((1 - body) * 14).toFixed(1)}px, 0)`;
          });

          pt.caps.forEach((cap, j) => {
            const k = exit > 0 ? 1 - exit * 1.6 : clamp01((enter - 0.62 - j * 0.07) / 0.22);
            const next = decode(cap.text, k, i * 11 + j * 5);
            if (next !== cap.last) {
              cap.n.textContent = next || '\u00a0';
              cap.last = next;
            }
          });

          if (pt.ring) pt.ring.style.transform = `rotate(${(p * 900).toFixed(1)}deg)`;
        });

        // Phones show no globe: past the hero the canvas fades out and stops drawing.
        const noGlobe = narrow.matches && p > 0.11;
        if (noGlobe !== (document.documentElement.dataset.noglobe === '1')) {
          if (noGlobe) document.documentElement.dataset.noglobe = '1';
          else delete document.documentElement.dataset.noglobe;
        }
        const span = clamp01((p - CHAPTERS[0].at + 0.02) / 0.04);
        lock.style.visibility = span <= 0.001 ? 'hidden' : 'visible';
        lock.style.opacity = span.toFixed(3);
        const visible = span > 0.001 && el.getBoundingClientRect().bottom > 0;
        setLockOn(visible);
        if (!visible) placeOrbit(performance.now());

        const railVis = 1 - clamp01((p - CHAPTERS[3].out) / 0.04);
        rail.style.opacity = railVis.toFixed(3);
        rail.style.visibility = railVis <= 0.001 ? 'hidden' : 'visible';

        let idx = 0;
        for (let i = 1; i < CHAPTERS.length; i++) idx += smooth(clamp01((p - CHAPTERS[i].at + 0.03) / 0.05));

        const finaleAt = clamp01((p - CHAPTERS[3].out + 0.005) / 0.03);
        const active = finaleAt >= 0.5 ? FINALE_FACE : Math.round(idx);
        showFace(active);
        railItems.forEach((item, i) => {
          const from = CHAPTERS[i].at;
          const to = CHAPTERS[i + 1]?.at ?? CHAPTERS[i].out;
          item.style.setProperty('--fill', clamp01((p - from) / (to - from)).toFixed(3));
          item.toggleAttribute('data-active', i === active);
        });

        // Finale: kicker -> brand name -> CTA, rising one after another over the rotating 7-service orbit.
        let any = 0;
        finItems.forEach((item, i) => {
          const a = smooth(clamp01((p - 0.93 - i * 0.012) / 0.03));
          any = Math.max(any, a);
          item.style.opacity = a.toFixed(3);
          item.style.transform = `translate3d(0, ${((1 - a) * 34).toFixed(2)}px, 0)`;
        });
        fin.style.visibility = any <= 0.001 ? 'hidden' : 'visible';

        progEl.style.transform = `scaleX(${p.toFixed(4)})`;
      },
    });

    // Seed the scene immediately (deep links, remounts).
    sampleHomeJourney(st.progress, scratch);
    Object.assign(motion.target, scratch);
    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('thinklab:ready', onReady);
      window.removeEventListener('scroll', onStageScroll);
      st.kill();
      ro.disconnect();
      lockOn = false;
      if (raf) cancelAnimationFrame(raf);
      if (intro) intro.kill();
      delete document.documentElement.dataset.noglobe;
    };
  }, []);

  return (
    <section ref={wrap} className="journey" aria-label="The Living Idea">
      <div className="journey-stage">
        <div ref={heroIn} className="hero-composition">
          <div data-hero-badge className="hero-eyebrow">
            <span className="status-dot" />{' '}
            <CmsText field="hero.badge">Helping Brands Grow Faster Online.</CmsText>
          </div>
          <h1 className="hero-title">
            <span className="hero-title-left">
              <span data-hero-line className="block">
                <CmsText field="hero.title.left">The Right Partner</CmsText>
              </span>
            </span>
            <span className="hero-title-right">
              <span data-hero-line className="block">
                <CmsText field="hero.title.right">For Digital <em>Growth.</em></CmsText>
              </span>
            </span>
          </h1>
          <div data-hero-ui className="hero-description">
            <span className="micro-label">
              <CmsText field="hero.kicker">SMALL SPARK. BIG IMPACT.</CmsText>
            </span>
            <p>
              <CmsText field="hero.body">
                We grow your business with SEO, digital marketing, high converting websites, and performance campaigns that bring real leads and sales.
              </CmsText>
            </p>
            <Link href="/contact" className="hero-cta">
              <span className="hero-cta-spark" aria-hidden="true" />
              <span className="hero-cta-label">
                <CmsText field="hero.button">Get Your Growth Plan</CmsText>
              </span>
              <span className="hero-cta-icon" aria-hidden="true">
                <ArrowUpRight size={18} />
              </span>
            </Link>
          </div>
        </div>

        <div ref={lockRef} className="journey-lock" style={{ visibility: 'hidden', opacity: 0 }}>
          {/* Far half of the ring: behind the cards, hidden where the globe covers it. */}
          <svg data-ring-svg className="journey-ring journey-ring--back" aria-hidden="true">
            <defs>
              <clipPath id="ring-clip-back">
                <rect data-ring-clip />
              </clipPath>
              {/* Soft fade, not a hard edge: the globe tapers top and bottom, so a hard circle
                  left the far ring cut off in empty space before it reached the globe. */}
              <radialGradient id="ring-globe-fade">
                <stop offset="0.55" stopColor="#000" />
                <stop offset="0.8" stopColor="#000" stopOpacity="0.7" />
                <stop offset="1" stopColor="#000" stopOpacity="0" />
              </radialGradient>
              <mask id="ring-globe-mask" maskUnits="userSpaceOnUse" x="-10000" y="-10000" width="20000" height="20000">
                <rect x="-10000" y="-10000" width="20000" height="20000" fill="#fff" />
                <circle data-globe-mask r="0" fill="url(#ring-globe-fade)" />
              </mask>
            </defs>
            <g mask="url(#ring-globe-mask)">
              <g data-ring-tilt clipPath="url(#ring-clip-back)">
                <ellipse data-ring-line className="journey-ring-band" rx="0" ry="0" />
                <ellipse data-ring-line className="journey-ring-line" rx="0" ry="0" />
                <ellipse data-ring-dust className="journey-ring-dust" rx="0" ry="0" />
                <ellipse data-ring-dust className="journey-ring-dust journey-ring-dust--fine" rx="0" ry="0" />
              </g>
            </g>
          </svg>
          {/* Near half of the ring: passes in front of the globe. */}
          <svg data-ring-svg className="journey-ring journey-ring--front" aria-hidden="true">
            <defs>
              <clipPath id="ring-clip-front">
                <rect data-ring-clip />
              </clipPath>
            </defs>
            <g data-ring-tilt clipPath="url(#ring-clip-front)">
              <ellipse data-ring-line className="journey-ring-band" rx="0" ry="0" />
              <ellipse data-ring-line className="journey-ring-line" rx="0" ry="0" />
              <ellipse data-ring-dust className="journey-ring-dust" rx="0" ry="0" />
              <ellipse data-ring-dust className="journey-ring-dust journey-ring-dust--fine" rx="0" ry="0" />
            </g>
          </svg>

          <nav data-rail className="journey-rail" aria-label="Featured services">
            <span className="micro-label journey-rail-label">What we do</span>
            {JOURNEY_SERVICES.map((s) => (
              <Link key={s.id} data-rail-item href={`/services/${s.id}`} className="journey-rail-item">
                <span className="journey-rail-index">{s.index}</span>
                <span className="journey-rail-name">{s.title}</span>
                <span className="journey-rail-fill" aria-hidden="true" />
              </Link>
            ))}
            <Link href="/services" className="journey-rail-all">
              All {TOTAL} services <ArrowUpRight size={12} />
            </Link>
          </nav>

          {/* Orbiting slots: 4 show the active service's offerings in chapters 0..3; all 7 show every service in the finale. */}
          {ORBIT_SLOTS.map((j) => (
            <div
              key={j}
              ref={(n) => {
                if (n) slotRefs.current[j] = n;
              }}
              className="orbit-card"
            >
              {j < 4 && JOURNEY_SERVICES.map((s, i) => {
                const o = s.offerings[j];
                if (!o) return null;
                return (
                  <Link
                    key={s.id}
                    data-face={i}
                    data-active={i === 0 ? '' : undefined}
                    href={o.href ?? `/services/${s.id}`}
                    className="orbit-card-face"
                  >
                    <span className="orbit-card-dot" aria-hidden="true" />
                    {o.icon && (
                      <span className="orbit-card-icon" aria-hidden="true">
                        <o.icon size={26} strokeWidth={1.6} />
                      </span>
                    )}
                    <span className="orbit-card-title">
                      <CmsText field={`hero.service.${i}.offer.${j}.title`}>{o.title}</CmsText>
                    </span>
                    {o.description && (
                      <span className="orbit-card-desc">
                        <CmsText field={`hero.service.${i}.offer.${j}.desc`}>{o.description}</CmsText>
                      </span>
                    )}
                  </Link>
                );
              })}
              {ALL_SERVICES[j] && (() => {
                const svc = ALL_SERVICES[j]!;
                return (
                  <Link
                    key={`service-${svc.title}`}
                    data-face={FINALE_FACE}
                    href={svc.href ?? '/services'}
                    className="orbit-card-face"
                  >
                    <span className="orbit-card-dot" aria-hidden="true" />
                    {svc.icon && (
                      <span className="orbit-card-icon" aria-hidden="true">
                        <svc.icon size={26} strokeWidth={1.6} />
                      </span>
                    )}
                    <span className="orbit-card-title">{svc.title}</span>
                    {svc.description && <span className="orbit-card-desc">{svc.description}</span>}
                  </Link>
                );
              })()}
            </div>
          ))}

          {JOURNEY_SERVICES.map((s, i) => (
            <div
              key={s.id}
              ref={(n) => {
                if (n) serviceRefs.current[i] = n;
              }}
              className="journey-service"
              style={{ visibility: 'hidden' }}
            >
              {/* Phones only (no globe or orbit there): hidden + lazy, so desktop never downloads it. */}
              <div data-fade className="journey-service-visual" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/services/${s.id}-phone.webp`} alt="" width={960} height={681} loading="lazy" decoding="async" />
              </div>
              <h2 className="journey-service-title" aria-label={s.title}>
                {s.title.split(' ').map((word, w) => (
                  <span key={w} className="journey-word" aria-hidden="true">
                    {Array.from(word).map((ch, j) => (
                      <span key={j} className="journey-char-mask">
                        <span data-char className="journey-char">{ch}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </h2>
              <p data-fade className="journey-service-summary">
                <CmsText field={`hero.service.${i}.summary`}>{s.summary}</CmsText>
              </p>
              <div className="journey-service-foot">
                <ul className="journey-service-caps">
                  {s.capabilities.slice(0, 3).map((cap) => (
                    <li key={cap}>
                      <span className="journey-cap-tick">+</span>
                      <span data-decode={cap} aria-label={cap}>{cap}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  data-fade
                  href={`/services/${s.id}`}
                  className="journey-orbit-cta"
                  aria-label={`Explore ${s.title}`}
                >
                  <svg data-ring className="journey-orbit-ring" viewBox="0 0 120 120" aria-hidden="true">
                    <defs>
                      <path id={`orbit-${s.id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                    </defs>
                    <text>
                      <textPath href={`#orbit-${s.id}`} textLength="287" lengthAdjust="spacingAndGlyphs">
                        EXPLORE SERVICE · EXPLORE SERVICE ·
                      </textPath>
                    </text>
                  </svg>
                  <span className="journey-orbit-label">Explore {s.title}</span>
                  <span className="journey-orbit-core">
                    <ArrowUpRight size={22} />
                  </span>
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div ref={finale} className="journey-finale" style={{ visibility: 'hidden' }}>
          <span data-fin className="micro-label journey-finale-kicker" style={{ opacity: 0 }}>
            <CmsText field="hero.finale.kicker">ONE IDEA. INFINITE POSSIBILITIES.</CmsText>
          </span>
          <span data-fin className="journey-finale-name" style={{ opacity: 0 }}>
            <CmsText field="hero.finale.name">Thinklab Digital Solutions</CmsText>
          </span>
          <span data-fin className="journey-finale-action" style={{ opacity: 0 }}>
            <SecondaryButton href="/services" className="journey-finale-cta">
              <CmsText field="hero.finale.cta">View all services</CmsText>
            </SecondaryButton>
          </span>
        </div>
        <div className="journey-progress">
          <div ref={prog} className="energy-line h-full origin-left scale-x-0" />
        </div>
      </div>
    </section>
  );
}

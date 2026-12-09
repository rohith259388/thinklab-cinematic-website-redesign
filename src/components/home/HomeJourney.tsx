'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { CmsText } from '@/components/cms/Canvas';
import { ArrowUpRight } from 'lucide-react';
import { ensureGsap } from '@/lib/gsap';
import { motion, sampleHomeJourney, type SceneState } from '@/lib/motion';
import { SERVICES } from '@/lib/content';

// Scroll windows of the four scene chapters (reverse gravity → diaspora → blueprint → ecosystem).
const CHAPTERS = [
  { at: 0.16, out: 0.3 },
  { at: 0.36, out: 0.5 },
  { at: 0.54, out: 0.68 },
  { at: 0.74, out: 0.93 },
];

// One service "locks on" to the organism at each chapter of the journey.
const JOURNEY_SERVICES = SERVICES.slice(0, CHAPTERS.length).map((s) => ({
  ...s,
  title: s.title.replace('Workflow/AI', 'Workflow / AI'),
}));
const TOTAL = String(SERVICES.length).padStart(2, '0');
const GLYPHS = '!<>-_/[]{}=+*^?#01';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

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
 * The WebGL organism lives behind; this conducts it with scroll.
 */
export default function HomeJourney() {
  const wrap = useRef<HTMLDivElement>(null);
  const heroIn = useRef<HTMLDivElement>(null);
  const prog = useRef<HTMLDivElement>(null);
  const serviceRefs = useRef<HTMLDivElement[]>([]);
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

    // When the intro was skipped (already shown this
    // session — see layout.tsx/IntroLoader.tsx), the hero is already sitting in its
    // final server-rendered position; sliding it in from off-position would be a
    // pointless animation with nothing having been hidden first.
    const introSkipped = !document.documentElement.classList.contains('js');

    if (!introSkipped) {
      if (motion.ready) {
        playHero();
      } else {
        window.addEventListener('thinklab:ready', onReady, { once: true });
      }
    }

    const serviceCards = serviceRefs.current;
    const lock = lockRef.current!;
    const reticle = lock.querySelector<HTMLElement>('[data-reticle]')!;
    const odo = lock.querySelector<HTMLElement>('[data-odo]')!;
    const rail = lock.querySelector<HTMLElement>('[data-rail]')!;
    const railItems = Array.from(rail.querySelectorAll<HTMLElement>('[data-rail-item]'));
    const lines = Array.from(lock.querySelectorAll<SVGPathElement>('[data-lead]'));
    const ticks = Array.from(lock.querySelectorAll<SVGCircleElement>('[data-lead-tick]'));
    const svg = lock.querySelector<SVGSVGElement>('[data-leads]')!;
    const parts = serviceCards.map((card) => ({
      chars: Array.from(card.querySelectorAll<HTMLElement>('[data-char]')),
      fades: Array.from(card.querySelectorAll<HTMLElement>('[data-fade]')),
      caps: Array.from(card.querySelectorAll<HTMLElement>('[data-decode]')).map((n) => ({
        n,
        text: n.dataset.decode ?? '',
        last: '',
      })),
      ring: card.querySelector<HTMLElement>('[data-ring]'),
      title: card.querySelector<HTMLElement>('[data-title]'),
    }));
    const lens: number[] = [];

    // Leader lines: an elbow from the organism's core out to each service title.
    const layoutLeads = () => {
      const w = lock.clientWidth;
      const h = lock.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const cx = w / 2;
      const cy = h / 2;
      parts.forEach((pt, i) => {
        const card = serviceCards[i];
        const line = lines[i];
        if (!card || !line || !pt.title) return;
        const tx = card.offsetLeft - 18;
        const ty = card.offsetTop + pt.title.offsetTop + pt.title.offsetHeight * 0.42;
        const dy = ty - cy;
        const ex = Math.min(cx + Math.abs(dy), tx - 40);
        const ey = cy + Math.sign(dy) * Math.max(0, ex - cx);
        line.setAttribute('d', `M ${cx} ${cy} L ${ex} ${ey} L ${tx} ${ty}`);
        ticks[i]?.setAttribute('cx', String(tx));
        ticks[i]?.setAttribute('cy', String(ty));
        lens[i] = line.getTotalLength();
        line.style.strokeDasharray = String(lens[i]);
      });
    };
    layoutLeads();
    const ro = new ResizeObserver(layoutLeads);
    ro.observe(lock);
    const hero = heroIn.current!;
    const progEl = prog.current!;
    const narrow = window.matchMedia('(max-width: 700px)');
    const fin = finale.current!;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress;
        // Conduct the organism.
        sampleHomeJourney(p, scratch);
        Object.assign(motion.target, scratch);

        // Hero lifts away as the melt begins.
        const heroOut = Math.min(1, p / 0.13);
        hero.style.transform = `translate3d(0, ${(-heroOut * 90).toFixed(2)}px, 0)`;
        hero.style.opacity = String(1 - heroOut);
        hero.style.visibility = heroOut >= 1 ? 'hidden' : 'visible';


        CHAPTERS.forEach((c, i) => {
          // Each chapter's service locks on: line draws, title rises, tags decode.
          const card = serviceCards[i];
          const pt = parts[i];
          if (!card || !pt) return;
          const enter = clamp01((p - c.at + 0.01) / 0.07);
          const exit = clamp01((p - c.out + 0.01) / 0.05);
          const live = enter > 0 && exit < 1;
          card.style.visibility = live ? 'visible' : 'hidden';

          const line = lines[i];
          if (line) {
            const draw = smooth(clamp01(enter / 0.55));
            line.style.strokeDashoffset = String((lens[i] ?? 0) * (1 - draw));
            line.style.opacity = String(1 - exit);
            ticks[i]?.setAttribute('r', String(3.5 * clamp01((enter - 0.5) / 0.2) * (1 - exit)));
          }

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

        // Lock-on chrome: reticle, odometer and index rail span the four chapters.
        let lockVis = 0;
        let lockIn = 0;
        CHAPTERS.forEach((c) => {
          const e = clamp01((p - c.at + 0.01) / 0.05);
          const x = clamp01((p - c.out + 0.01) / 0.05);
          const v = e * (1 - x);
          if (v > lockVis) {
            lockVis = v;
            lockIn = e;
          }
        });
        // Phones: the copy sits over the organism, so it dims while a service is up.
        if (narrow.matches) motion.target.dim = Math.max(scratch.dim, lockVis * 0.75);
        const span = clamp01((p - CHAPTERS[0].at + 0.02) / 0.04) * (1 - clamp01((p - CHAPTERS[3].out) / 0.04));
        lock.style.visibility = span <= 0.001 ? 'hidden' : 'visible';
        lock.style.opacity = span.toFixed(3);
        reticle.style.opacity = (0.25 + 0.75 * lockVis).toFixed(3);
        reticle.style.transform = `translate(-50%, -50%) scale(${(1.35 - 0.35 * smooth(lockIn) + (1 - lockVis) * 0.1).toFixed(3)}) rotate(${((1 - smooth(lockIn)) * 45).toFixed(1)}deg)`;

        let idx = 0;
        for (let i = 1; i < CHAPTERS.length; i++) idx += smooth(clamp01((p - CHAPTERS[i].at + 0.03) / 0.05));
        odo.style.transform = `translate3d(0, ${(-idx * 100 / CHAPTERS.length).toFixed(3)}%, 0)`;

        const active = Math.round(idx);
        railItems.forEach((item, i) => {
          const from = CHAPTERS[i].at;
          const to = CHAPTERS[i + 1]?.at ?? CHAPTERS[i].out;
          item.style.setProperty('--fill', clamp01((p - from) / (to - from)).toFixed(3));
          item.toggleAttribute('data-active', i === active);
        });

        // Finale caption: smoothly reveals at the final chapter of the journey (matching reference website)
        const a = Math.min(1, Math.max(0, (p - 0.9) / 0.05));
        fin.style.opacity = a.toFixed(3);
        fin.style.transform = `translate3d(0, ${((1 - a) * 30).toFixed(2)}px, 0)`;
        fin.style.visibility = a <= 0.001 ? 'hidden' : 'visible';

        progEl.style.transform = `scaleX(${p.toFixed(4)})`;
      },
    });

    // Seed the scene immediately (deep links, remounts).
    sampleHomeJourney(st.progress, scratch);
    Object.assign(motion.target, scratch);
    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('thinklab:ready', onReady);
      st.kill();
      ro.disconnect();
      if (intro) intro.kill();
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
          <div data-hero-ui className="hero-coordinate">
            <span>
              <CmsText field="hero.locations">INDIA ↔ AUSTRALIA</CmsText>
            </span>
          </div>
        </div>


        <div ref={lockRef} className="journey-lock" style={{ visibility: 'hidden', opacity: 0 }}>
          <svg data-leads className="journey-leads" aria-hidden="true">
            {JOURNEY_SERVICES.map((s) => (
              <g key={s.id}>
                <path data-lead className="journey-lead" />
                <circle data-lead-tick className="journey-lead-tick" r="0" />
              </g>
            ))}
            <circle className="journey-lead-core" cx="50%" cy="50%" r="3" />
          </svg>

          <div data-reticle className="journey-reticle" aria-hidden="true">
            <i /><i /><i /><i />
          </div>

          <div className="journey-odo" aria-hidden="true">
            <div data-odo className="journey-odo-reel">
              {JOURNEY_SERVICES.map((s) => (
                <span key={s.id}>{s.index}</span>
              ))}
            </div>
          </div>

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

          {JOURNEY_SERVICES.map((s, i) => (
            <div
              key={s.id}
              ref={(n) => {
                if (n) serviceRefs.current[i] = n;
              }}
              className="journey-service"
              style={{ visibility: 'hidden' }}
            >
              <span data-fade className="micro-label journey-service-kicker">
                Service {s.index} / {TOTAL} — {s.layer}
              </span>
              <h3 data-title className="journey-service-title" aria-label={s.title}>
                {s.title.split(' ').map((word, w) => (
                  <span key={w} className="journey-word" aria-hidden="true">
                    {Array.from(word).map((ch, j) => (
                      <span key={j} className="journey-char-mask">
                        <span data-char className="journey-char">{ch}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </h3>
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
        <div ref={finale} className="journey-finale" style={{ visibility: 'hidden', opacity: 0 }}>
          <span className="micro-label">
            <CmsText field="hero.finale.kicker">ONE IDEA. INFINITE POSSIBILITIES.</CmsText>
          </span>
          <p>
            <CmsText field="hero.finale.title">This is Thinklab</CmsText>
            <span className="journey-finale-badge">®</span>
          </p>
          <Link href="/services" className="journey-finale-cta">
            <CmsText field="hero.finale.cta">View all services</CmsText> <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="journey-progress">
          <div ref={prog} className="energy-line h-full origin-left scale-x-0" />
        </div>
      </div>
    </section>
  );
}

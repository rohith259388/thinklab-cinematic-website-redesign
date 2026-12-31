'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { ensureGsap } from '@/lib/gsap';
import { motion } from '@/lib/motion';
import { SecondaryButton } from '@/components/ui/SiteButton';
import './home-hero.css';

/**
 * The home page opening, over the glowing bulb that the WebGL scene draws behind the page.
 * Scrolling lifts the first words away while the bulb stays; the company name comes up joined
 * to the top of the services section below, so the two move as one.
 */
export default function HomeHero() {
  const wrap = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { gsap } = ensureGsap();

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

    // When the intro was skipped (already shown this session — see layout.tsx/IntroLoader.tsx),
    // the hero is already in its final server-rendered position.
    if (document.documentElement.classList.contains('js')) {
      if (motion.ready) playHero();
      else window.addEventListener('thinklab:ready', playHero, { once: true });
    }

    return () => {
      window.removeEventListener('thinklab:ready', playHero);
      intro?.kill();
    };
  }, []);

  useEffect(() => {
    const { ScrollTrigger } = ensureGsap();
    // Held here, not read from the ref on each update: when the page is left, React clears the
    // ref before this effect is cleaned up, and a scroll still gliding can update in between.
    const el = hero.current!;
    // Gone before the company name reaches them, and then out of reach of clicks.
    const update = (p: number) => {
      el.style.opacity = (1 - p).toFixed(3);
      el.style.visibility = p < 1 ? 'visible' : 'hidden';
      el.style.transform = p ? `translate3d(0, ${(-p * 90).toFixed(1)}px, 0)` : '';
    };
    const st = ScrollTrigger.create({ trigger: wrap.current, start: 'top top', end: () => `+=${window.innerHeight * 0.26}`, onUpdate: (self) => update(self.progress) });
    update(st.progress);
    return () => st.kill();
  }, []);

  return (
    <section ref={wrap} className="home-hero">
      <div className="home-hero-stage">
        <div ref={hero} className="hero-composition">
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
      </div>

      <div className="home-name">
        <span className="home-name-kicker">
          <CmsText field="hero.finale.kicker">ONE IDEA. INFINITE POSSIBILITIES.</CmsText>
        </span>
        <span className="home-name-title">
          <CmsText field="hero.finale.name">Thinklab Digital Solutions</CmsText>
        </span>
        <span className="home-name-cta">
          <SecondaryButton href="/services">
            <CmsText field="hero.finale.cta">View all services</CmsText>
          </SecondaryButton>
        </span>
      </div>
    </section>
  );
}

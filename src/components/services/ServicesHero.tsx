'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ABOUT } from '@/lib/content';
import { CmsText } from '@/components/cms/Canvas';

/** What the services do, rolled one after another in the headline. */
const OUTCOMES = ['bring in leads.', 'convert visitors.', 'build brands.', 'save hours.', 'earn trust.'];

/**
 * Services hero: "Services that …" with the outcome rolling in lavender,
 * an intro + CTA on the left and the brands we've worked with on the right.
 * Transparent, so the site's living background shows through as on the homepage.
 */
export default function ServicesHero() {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % OUTCOMES.length), 2400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="srv-hero" aria-label="Services">
      <div className="srv-hero-top">
        <span className="micro-label">
          <span className="status-dot" /> <CmsText field="hero.kicker">Services</CmsText> / THINKLAB®
        </span>
        <span className="micro-label srv-hero-place">INDIA ↔ AUSTRALIA</span>
      </div>

      <h1 className="srv-hero-title" aria-label={`Services that ${OUTCOMES.join(' ')}`}>
        <span className="srv-hero-line" aria-hidden="true">
          <span>Services that</span>
        </span>
        <span className="srv-hero-line srv-ticker" aria-hidden="true">
          {OUTCOMES.map((w, n) => (
            <span
              key={w}
              className={`srv-ticker-word${n === i ? ' is-on' : ''}${n === (i - 1 + OUTCOMES.length) % OUTCOMES.length ? ' is-out' : ''}`}
            >
              {w}
            </span>
          ))}
        </span>
      </h1>

      <div className="srv-hero-bottom">
        <div className="srv-hero-intro">
          <span className="micro-label">
            <CmsText field="hero.intro.label">How we work</CmsText>
          </span>
          <p>
            <CmsText field="hero.body">
              Seven connected disciplines, one team. Marketing, websites, brand, automation and strategy, built to work
              together and measured on real results.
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

        <div className="srv-hero-brands">
          <span className="micro-label">
            <CmsText field="hero.brands.label">Brands we’ve worked with</CmsText>
          </span>
          <ul>
            {ABOUT.brands.map((b, n) => (
              <li key={b} style={{ animationDelay: `${0.55 + n * 0.05}s` }}>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

'use client';

import type { CSSProperties } from 'react';
import type { Service } from '@/lib/content';
import { Arrow, Btn } from './ui';

/** Services that use the light split showcase hero design. */
export const SPLIT_SHOWCASE_SLUGS = new Set([
  'website-development',
  'workflow-automation',
  'crm-services',
  'strategic-planning',
]);

export interface HeroCollageData {
  solutionsHeading?: string;
  solutions: { title: string; summary?: string }[];
  why: { title: string; summary?: string }[];
  stages: string[];
  voice?: { quote: string; name: string; role: string };
}

/** Realistic editorial hero photos & 3-photo studio strips per service. */
const HERO_MEDIA: Record<string, { hero: string; strip: [string, string, string] }> = {
  'website-development': {
    hero: '/images/services/website-development-hero.webp',
    strip: [
      '/images/landing/wall/studio.webp',
      '/images/landing/wall/desk.webp',
      '/images/landing/wall/edit.webp',
    ],
  },
  'workflow-automation': {
    hero: '/images/services/workflow-automation-hero.webp',
    strip: [
      '/images/landing/wall/edit.webp',
      '/images/landing/wall/strategy.webp',
      '/images/landing/wall/studio.webp',
    ],
  },
  'crm-services': {
    hero: '/images/services/crm-services-hero.webp',
    strip: [
      '/images/landing/wall/strategy.webp',
      '/images/landing/wall/podcast.webp',
      '/images/landing/wall/writing.webp',
    ],
  },
  'strategic-planning': {
    hero: '/images/services/strategic-planning-hero.webp',
    strip: [
      '/images/landing/wall/strategy.webp',
      '/images/landing/wall/board.webp',
      '/images/landing/wall/desk.webp',
    ],
  },
};

/**
 * Light split showcase hero for technical & strategy service pages: holds inside
 * a 6-card Thinklab bento collage featuring realistic photography and service info,
 * then pops forward smoothly to fill the viewport with a realistic hero photo frame.
 */
export default function ServiceShowcaseHero({
  service,
  title,
  accent,
  lead,
  cta = "Let's talk about your project",
  ctaHref = '/contact',
  secondaryLabel = 'Learn more',
  secondaryHref = '#service-overview',
  image,
  imageAlt,
  collage,
  cms = true,
}: {
  service: Service;
  title: string;
  accent?: string;
  lead: string;
  cta?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  image: string;
  imageAlt: string;
  collage?: HeroCollageData;
  cms?: boolean;
}) {
  const media = HERO_MEDIA[service.id];
  const heroPhoto = media?.hero ?? image;
  const stripPhotos = media?.strip ?? [heroPhoto, heroPhoto, heroPhoto];
  const caps = service.capabilities;
  const solutions = collage?.solutions.length
    ? collage.solutions
    : caps.map((c) => ({ title: c, summary: service.summary }));
  const why = collage?.why ?? [];
  const stages = collage?.stages.length
    ? collage.stages
    : ['Discovery & Audit', 'Architecture & Plan', 'Build & Integration', 'Launch & Optimisation'];
  const stampId = `sh-stamp-${service.id}`;

  return (
    <section className="sh-hero">
      {/* Decorative opening bento collage (desktop reduced-motion: no-preference only) */}
      <div className="sh-collage" aria-hidden="true">
        {/* TOP-LEFT: Dark studio bar with 3 side-by-side realistic photographs */}
        <div className="sh-tile sh-tile-tl">
          <div className="sh-tl-photos">
            {stripPhotos.map((src, i) => (
              <div key={`${src}-${i}`} className="sh-tl-photo">
                <img src={src} alt="" decoding="async" />
              </div>
            ))}
          </div>
          <span className="sh-tl-pill">
            Service {service.index} · {service.title}
          </span>
        </div>

        {/* TOP-RIGHT: Violet gradient deck with 3 tilted solution cards */}
        <div className="sh-tile sh-tile-tr">
          <div className="sh-tile-tags">
            {caps.slice(0, 4).map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <div className="sh-tile-fan">
            {[0, 1, 2].map((idx) => {
              const item = solutions[idx] ?? { title: caps[idx] ?? service.title, summary: service.summary };
              return (
                <div key={item.title} className={`sh-fan-card sh-fan-${idx + 1}`}>
                  <span>0{idx + 1}</span>
                  <strong>{item.title}</strong>
                  {item.summary && <p>{item.summary}</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* MIDDLE-LEFT: Crisp brief preview card + dark Thinklab circular stamp footer */}
        <div className="sh-tile sh-tile-ml">
          <div className="sh-ml-top">
            <span className="sh-ml-kicker">{service.tagline}</span>
            <p className="sh-ml-title">{why[0]?.title ?? caps[0] ?? service.title}</p>
            <div className="sh-ml-input">Start your {service.title.toLowerCase()} brief…</div>
            <span className="sh-ml-pill">Let&apos;s talk</span>
          </div>
          <div className="sh-ml-bottom">
            <div className="sh-ml-meta">
              <span className="sh-ml-tag">About Thinklab Digital Solutions</span>
              <p className="sh-ml-why">{why[1]?.title ?? service.tagline}</p>
              <p className="sh-ml-sub">{why[1]?.summary ?? service.summary}</p>
            </div>
            <svg viewBox="0 0 100 100" className="sh-ml-stamp" aria-hidden="true">
              <defs>
                <path id={stampId} d="M 50, 50 m -34, 0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0" />
              </defs>
              <text className="sh-ml-stamp-text">
                <textPath href={`#${stampId}`} startOffset="0%">
                  THINKLAB DIGITAL · SERVICE {service.index} · GROWTH ·
                </textPath>
              </text>
              <circle cx="50" cy="50" r="14" fill="#c6a8ff" fillOpacity="0.22" stroke="#c6a8ff" strokeWidth="1.5" />
              <text x="50" y="54" textAnchor="middle" className="sh-ml-stamp-num">
                {service.index}
              </text>
            </svg>
          </div>
        </div>

        {/* MIDDLE-RIGHT: Dark outcomes panel with 2 tilted overlapping value cards */}
        <div className="sh-tile sh-tile-mr">
          <div>
            <p className="sh-mr-kicker">Outcomes · Thinklab Digital Solutions</p>
            <p className="sh-mr-title">Why Choose {service.title}</p>
          </div>
          <div className="sh-mr-cards">
            <div className="sh-mr-card sh-mr-card-a">
              <span className="sh-mr-num">01</span>
              <strong>{why[0]?.title ?? solutions[0]?.title ?? caps[0]}</strong>
              <span>{why[0]?.summary ?? solutions[0]?.summary ?? service.tagline}</span>
            </div>
            <div className="sh-mr-card sh-mr-card-b">
              <span className="sh-mr-num">02</span>
              <strong>{why[2]?.title ?? solutions[3]?.title ?? caps[1]}</strong>
              <span>{why[2]?.summary ?? solutions[3]?.summary ?? service.summary}</span>
            </div>
          </div>
        </div>

        {/* BOTTOM-LEFT: Clean split 4-stage delivery panel */}
        <div className="sh-tile sh-tile-bl">
          <div className="sh-bl-copy">
            <span className="sh-bl-kicker">Our 4 Stage Process</span>
            <p className="sh-bl-title">{service.title}</p>
            <p className="sh-bl-sub">{service.summary}</p>
          </div>
          <div className="sh-bl-steps">
            {stages.slice(0, 4).map((stage, i) => (
              <div key={stage} className="sh-bl-step">
                <span>0{i + 1}</span>
                <strong>{stage}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* BOTTOM-RIGHT: Lavender statement banner with client testimonial */}
        <div className="sh-tile sh-tile-br">
          <div className="sh-br-main">
            <p className="sh-br-kicker">Thinklab Digital Solutions · Service {service.index}</p>
            <p className="sh-br-copy">{service.summary}</p>
          </div>
          {collage?.voice && (
            <div className="sh-br-quote">
              <p>“{collage.voice.quote}”</p>
              <span>
                {collage.voice.name} · {collage.voice.role}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main foreground hero panel that pops forward toward the viewer */}
      <div className="sh-surface">
        <div className="mx-auto grid w-full max-w-[1320px] items-center gap-10 px-6 md:px-10 lg:grid-cols-12 lg:gap-12 xl:gap-16">
          {/* LEFT COLUMN: display heading, summary, dual CTAs */}
          <div className="relative z-10 lg:col-span-6">
            <h1 data-cms-entry={cms ? 'title' : undefined} className="sh-title">
              {title}
              {accent && (
                <>
                  {' '}
                  <span>{accent}</span>
                </>
              )}
            </h1>

            <p data-cms-entry={cms ? 'summary' : undefined} className="sh-lead mt-6">
              {lead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Btn href={ctaHref}>{cta}</Btn>
              <a href={secondaryHref} className="sh-secondary-btn">
                <span>{secondaryLabel}</span>
                <Arrow className="sh-secondary-arrow" />
              </a>
            </div>
          </div>

          {/* RIGHT COLUMN: orbital ring + faceted prism accent behind realistic showcase photo */}
          <div className="relative mx-auto w-full max-w-[560px] lg:col-span-6 lg:ml-auto lg:mr-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 560 560"
              fill="none"
              className="sh-backdrop-art pointer-events-none"
            >
              <circle
                cx="315"
                cy="285"
                r="214"
                stroke="rgba(198, 168, 255, 0.28)"
                strokeWidth="1.5"
              />
              <g transform="translate(56 48) rotate(-14 64 64)">
                <polygon points="56,0 112,48 52,72" fill="#d9c6ff" fillOpacity="0.92" />
                <polygon points="56,0 52,72 8,44" fill="#9a7bf6" fillOpacity="0.88" />
                <polygon points="8,44 52,72 44,124" fill="#5a3fd8" fillOpacity="0.9" />
                <polygon points="52,72 112,48 92,108" fill="#c5b0ff" fillOpacity="0.9" />
                <polygon points="52,72 92,108 44,124" fill="#7a5bc7" fillOpacity="0.95" />
              </g>
            </svg>

            <div className="sh-frame">
              <img
                src={heroPhoto}
                alt={imageAlt}
                width={1600}
                height={1200}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div aria-hidden="true" className="sh-frame-scrim" />

              <ul aria-label={`${service.title} capabilities`} className="sh-pills">
                {service.capabilities.map((cap, i) => (
                  <li key={cap} className="sh-pill" style={{ '--i': i } as CSSProperties}>
                    <span className="sh-pill-dot" aria-hidden="true" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { ArrowDownRight } from 'lucide-react';
import { Btn } from './ui';

export interface SystemsPanoramicHeroProps {
  title: string;
  accent?: string;
  lead: string;
  cta: string;
  ctaHref?: string;
  capabilities: string[];
  image: string;
  imageAlt: string;
  cms?: boolean;
}

/**
 * Big split-editorial Apple-launch hero exclusively for Systems & Strategy:
 * Website Development, Workflow/AI Automation, CRM Services and Strategic Planning.
 * Oversized sharp headline on top paired with right-aligned lead & CTA, anchored
 * above a full-width widescreen panoramic studio showcase strip.
 */
export default function SystemsPanoramicHero({
  title,
  accent,
  lead,
  cta,
  ctaHref = '/contact',
  capabilities,
  image,
  imageAlt,
  cms = false,
}: SystemsPanoramicHeroProps) {
  return (
    <section className="spano-hero" aria-label={accent ? `${title} ${accent}` : title}>
      <div className="spano-glow" aria-hidden="true" />

      {/* Top big split editorial header */}
      <header className="spano-head">
        <h1
          data-cms-entry={cms ? 'title' : undefined}
          className={`spano-title${accent && !title.includes(' ') ? ' spano-title-stacked' : ''}`}
        >
          {title}
          {accent && (
            <>
              {' '}
              {!title.includes(' ') && <br />}
              <span>{accent}</span>
            </>
          )}
        </h1>

        <div className="spano-side">
          <p data-cms-entry={cms ? 'summary' : undefined} className="spano-lead">
            {lead}
          </p>
          <div className="spano-actions">
            <Btn href={ctaHref} className="w-fit">
              {cta}
            </Btn>
            <a href="#service-overview" className="spano-link">
              <span>Overview</span>
              <ArrowDownRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      {/* Bottom full-width panoramic photo strip */}
      <div className="spano-strip-shell">
        <div className="spano-strip">
          <img
            src={image}
            alt={imageAlt}
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="spano-img spano-img-studio is-on"
          />

          <div className="spano-scrim" aria-hidden="true" />

          <div className="spano-bar">
            <ul className="spano-caps" aria-label="Core capabilities">
              {capabilities.slice(0, 4).map((cap) => (
                <li key={cap}>{cap}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

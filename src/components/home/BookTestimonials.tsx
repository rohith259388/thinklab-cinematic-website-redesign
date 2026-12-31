'use client';

import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import { CmsText } from '@/components/cms/Canvas';
import { TESTIMONIALS } from '@/lib/content';
import { useRing } from './useRing';

/** "In their own words." on the home page: a turning ring of review cards, with the logos below. */
export default function BookTestimonials({ cta }: { cta?: ReactNode }) {
  const { on, setOn, tabs, onKeyDown, placeOf, choose, ringProps, stageProps } = useRing(TESTIMONIALS.length, 4000);

  return (
    <div className="hx-ring" {...ringProps}>
      <div className="hx-ring-stage" {...stageProps}>
        {TESTIMONIALS.map((r, i) => {
          const place = placeOf(i);
          return (
            <figure
              key={r.name}
              id={`voice-${i}`}
              role="tabpanel"
              aria-labelledby={`voice-tab-${i}`}
              aria-hidden={place !== 0}
              className="hx-ring-card"
              data-place={place}
              style={{ '--i': i } as CSSProperties}
              onClick={() => choose(i)}
            >
              <blockquote>
                “<CmsText field={`home.review.${i}.quote`}>{r.quote}</CmsText>”
              </blockquote>
              <figcaption>
                <b><CmsText field={`home.review.${i}.name`}>{r.name}</CmsText></b>
                <span>
                  <CmsText field={`home.review.${i}.role`}>{r.role}</CmsText>,{' '}
                  <CmsText field={`home.review.${i}.company`}>{r.company}</CmsText>
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="hx-ring-foot">
        <div className="hx-ring-logos" role="tablist" aria-label="Client reviews" onKeyDown={onKeyDown}>
          {TESTIMONIALS.map((r, i) => (
            <button
              key={r.name}
              ref={(el) => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`voice-tab-${i}`}
              aria-label={`${r.name}, ${r.company}`}
              aria-controls={`voice-${i}`}
              aria-selected={on === i}
              tabIndex={on === i ? 0 : -1}
              onClick={() => setOn(i)}
            >
              <span style={{ background: r.logoBg }}>
                <Image src={r.logo} alt="" fill sizes="140px" />
              </span>
            </button>
          ))}
        </div>
        {cta}
      </div>
    </div>
  );
}

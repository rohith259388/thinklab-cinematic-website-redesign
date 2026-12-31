'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { useRing } from '@/components/home/useRing';
import { WORDS, type Mark } from './words';

/** A client's logo on a plain tile, every logo about the same size to the eye. */
function Logo({ mark }: { mark: Mark }) {
  const [l, t, r, b] = mark.box ?? [0, 0, 1, 1];
  return (
    <span className="rvw-tile" data-fill={mark.fill} style={{ background: mark.bg, '--shape': mark.shape, '--wide': Math.sqrt(mark.shape).toFixed(3) } as CSSProperties}>
      <span>
        {/* eslint-disable-next-line @next/next/no-img-element -- small, already-optimised logo */}
        <img src={mark.src} alt="" loading="lazy" decoding="async" draggable={false} style={{ width: `${100 / (r - l)}%`, height: `${100 / (b - t)}%`, left: `${(-100 * l) / (r - l)}%`, top: `${(-100 * t) / (b - t)}%` }} />
      </span>
    </span>
  );
}

/** "In their own words." on the Reviews page: the home page's ring, one card for every client, with their logos below. */
export default function ReviewsWords() {
  const { on, setOn, turn, tabs, onKeyDown, placeOf, choose, ringProps, stageProps } = useRing(WORDS.length, 3000, false);
  const strip = useRef<HTMLDivElement>(null);
  const settled = useRef(false);

  // The strip of logos slides so that the chosen one is in the middle; the page itself stays put.
  useEffect(() => {
    const el = strip.current!, tab = tabs.current[on]!;
    const calm = !settled.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    settled.current = true;
    el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' });
  }, [on, tabs]);

  return (
    <div className="hx-ring rvw-ring" {...ringProps}>
      <div className="hx-ring-stage" {...stageProps}>
        {WORDS.map((r, i) => {
          const place = placeOf(i);
          return (
            <figure
              key={r.company}
              id={`words-${i}`}
              role="tabpanel"
              aria-labelledby={`words-tab-${i}`}
              aria-hidden={place !== 0}
              className="hx-ring-card"
              data-place={place}
              style={{ '--i': i % 4, '--size': r.size } as CSSProperties}
              onClick={() => choose(i)}
            >
              <blockquote>
                <p>“<CmsText field={`reviews.words.${i}.title`}>{r.title}</CmsText>”</p>
                <p><CmsText field={`reviews.words.${i}.body`}>{r.body}</CmsText></p>
              </blockquote>
              <figcaption>
                <b><CmsText field={`reviews.words.${i}.company`}>{r.company}</CmsText></b>
                <span>
                  <CmsText field={`reviews.words.${i}.name`}>Client Representative</CmsText>
                  <i><CmsText field={`reviews.words.${i}.work`}>{r.work}</CmsText></i>
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="hx-ring-foot">
        <button type="button" className="rvw-step" aria-label="Previous review" onClick={() => turn(-1)}><ArrowLeft size={20} /></button>
        <div ref={strip} className="hx-ring-logos" role="tablist" aria-label="Client reviews" onKeyDown={onKeyDown}>
          {WORDS.map((r, i) => (
            <button
              key={r.company}
              ref={(el) => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`words-tab-${i}`}
              aria-label={r.company}
              aria-controls={`words-${i}`}
              aria-selected={on === i}
              tabIndex={on === i ? 0 : -1}
              onClick={() => setOn(i)}
            >
              <Logo mark={r.mark} />
            </button>
          ))}
        </div>
        <button type="button" className="rvw-step" aria-label="Next review" onClick={() => turn(1)}><ArrowRight size={20} /></button>
      </div>
    </div>
  );
}

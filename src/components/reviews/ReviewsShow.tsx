'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { CLIENTS } from '@/components/services/clients';
import { usePinnedShow } from '@/components/services/usePinnedShow';
import { REVIEWS } from './reviews';

/**
 * Every review in full, one at a time, as the Services page shows its services: the section holds
 * still while the scroll changes the logo in the card, and the heading's last word,
 * what that client says they gained, follows. The box is a plain card with their logo, as on the Projects page.
 */
export default function ReviewsShow() {
  const { root, list, lengths, show, swipe, placeOf } = usePinnedShow<HTMLUListElement>(REVIEWS.length);

  return (
    <section ref={root} id="reviews" className="sv-show rvw-show" style={{ '--lengths': lengths } as CSSProperties} aria-label="Client reviews">
      <div className="sv-stage">
        <header className="sv-top">
          <h2>
            <span className="sr-only">What our clients gained</span>
            <span className="sv-do" aria-hidden="true">
              They gained{' '}
              <span className="sv-word">
                {REVIEWS.map((r, i) => <span key={r.id} data-at={placeOf(i)}>{r.word}</span>)}
              </span>
            </span>
          </h2>
        </header>

        <ul ref={list} className="rvw-list" {...swipe}>
          {REVIEWS.map((r, i) => {
            const logo = CLIENTS.find((c) => c.id === r.id)!;
            return (
              <li key={r.id} data-at={placeOf(i)} style={{ '--rise': i ? 0 : 1, zIndex: i } as CSSProperties}>
                <div className="rvw-panel">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small, already-optimised logo */}
                  <img src={r.logo} alt={r.company} width={logo.w} height={logo.h} style={{ '--w': Math.sqrt(logo.w / logo.h).toFixed(3) } as CSSProperties} decoding="async" />
                </div>
                <figure className="rvw-words">
                  <blockquote>“<CmsText field={`reviews.item.${i}.quote`}>{r.quote}</CmsText>”</blockquote>
                  <figcaption>
                    <span>
                      <b><CmsText field={`reviews.item.${i}.name`}>{r.name}</CmsText></b>
                      <span><CmsText field={`reviews.item.${i}.role`}>{r.role}</CmsText>, {r.company}</span>
                    </span>
                    <Link href={r.href} className="sv-orb" aria-label={`${r.link}: ${r.company}`} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(i); }}>
                      <svg viewBox="0 0 120 120" aria-hidden="true">
                        <defs><path id={`rvw-orb-${r.id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
                        <text><textPath href={`#rvw-orb-${r.id}`} textLength="287" lengthAdjust="spacingAndGlyphs">{`${r.link.toUpperCase()} · `.repeat(2)}</textPath></text>
                      </svg>
                      <i><ArrowUpRight size={24} /></i>
                    </Link>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

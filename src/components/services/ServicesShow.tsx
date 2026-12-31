'use client';

import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { SERVICES } from '@/lib/content';
import { SHOW, studioPhoto } from './show';
import { usePinnedShow } from './usePinnedShow';

const ALL = SERVICES.map((s) => ({ ...s, ...SHOW[s.id], title: s.title.replace('Workflow/AI', 'Workflow & AI') }));

/**
 * The services, one at a time: the section holds still while each photo is pulled up over
 * the last one by the scroll itself; the words and the heading's last word follow. On touch screens a sideways swipe does the same.
 * The home page shows the first few (`limit`) with a button to the rest (`cta`).
 */
export default function ServicesShow({ limit, cta }: { limit?: number; cta?: ReactNode }) {
  const items = ALL.slice(0, limit);
  const { root, list, lengths, show, swipe, placeOf } = usePinnedShow<HTMLUListElement>(items.length);

  return (
    <section ref={root} className="sv-show" style={{ '--lengths': lengths } as CSSProperties} aria-label="Our services">
      <span id="services" aria-hidden="true" />
      <div className="sv-stage">
        <header className="sv-top">
          <h2>
            <span className="sr-only">What we do</span>
            <span className="sv-do" aria-hidden="true">
              We do{' '}
              <span className="sv-word">
                {items.map((s, i) => <span key={s.id} data-at={placeOf(i)}>{s.word}</span>)}
              </span>
            </span>
          </h2>
          <div className="sv-aside">
            <p><CmsText field="services.list.body">Pick one, or let them work together. One team looks after all of it.</CmsText></p>
            {cta}
          </div>
        </header>

        <ul
          ref={list}
          className="sv-list"
          {...swipe}
        >
          {items.map((s, i) => (
            <li key={s.id} data-at={placeOf(i)} style={{ '--at': s.at, '--rise': i ? 0 : 1, zIndex: i } as CSSProperties}>
              <Link href={`/services/${s.id}`} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(i); }}>
                <span className="sv-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already sized and optimised */}
                  <img
                    {...studioPhoto(s.id)}
                    sizes="(orientation: portrait) 92vw, 50vw"
                    alt={s.alt}
                    width={896}
                    height={1152}
                    decoding="async"
                    fetchPriority="low"
                  />
                </span>
                <span className="sv-words">
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <span className="sv-foot">
                    <ul>{s.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
                    <span className="sv-orb" aria-hidden="true">
                      <svg viewBox="0 0 120 120">
                        <defs><path id={`sv-orb-${s.id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
                        <text><textPath href={`#sv-orb-${s.id}`} textLength="287" lengthAdjust="spacingAndGlyphs">EXPLORE SERVICE · EXPLORE SERVICE ·</textPath></text>
                      </svg>
                      <i><ArrowUpRight size={24} /></i>
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

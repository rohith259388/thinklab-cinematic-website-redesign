'use client';

import { useEffect, useRef } from 'react';
import { CmsText } from '@/components/cms/Canvas';
import { ensureGsap } from '@/lib/gsap';
import { CLIENTS } from './clients';

const PHOTO = '/images/services/studio/team';

/** Client logos, then one photo that opens to the full screen as you scroll. */
export default function ServicesStage() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { gsap } = ensureGsap();
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const el = stage.current!;
      // --open runs 0 to 1: the CSS turns it into the frame's inset and the photo's zoom.
      gsap.fromTo(el, { '--open': 0 }, {
        '--open': 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 70%', end: 'top top', scrub: true },
      });
      gsap.fromTo(el.querySelector('p'), { opacity: 0, y: 40 }, {
        opacity: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 15%', end: 'top -12%', scrub: true },
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <>
      <div className="sx-logos">
        <p><CmsText field="hero.brands.label">Brands we’ve worked with</CmsText></p>
        <div className="sx-logos-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {CLIENTS.map((c) => (
                <li key={c.id}>
                  <img
                    src={`/images/clients/${c.id}.webp`}
                    alt={copy ? '' : c.name}
                    width={c.w}
                    height={c.h}
                    data-tone={c.bg === '#fde633' ? 'yellow' : c.bg ? 'dark' : undefined}
                    decoding="async"
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <div className="sx-stage" ref={stage}>
        <div className="sx-stage-pin">
          <div className="sx-stage-frame">
            <img
              src={`${PHOTO}-1600.webp`}
              srcSet={`${PHOTO}-900.webp 900w, ${PHOTO}-1600.webp 1600w, ${PHOTO}-full.webp 2688w`}
              sizes="(max-width: 700px) 170vw, 100vw"
              alt="Three colleagues talking around a long table in a bright studio"
              width={1344}
              height={768}
            />
            <p>One team, from the first idea to the next customer.</p>
          </div>
        </div>
      </div>
    </>
  );
}

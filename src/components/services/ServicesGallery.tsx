'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { SERVICES } from '@/lib/content';
import { ensureGsap } from '@/lib/gsap';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';

const TOTAL = String(SERVICES.length).padStart(2, '0');
const label = (t: string) => t.replace('Workflow/AI', 'Workflow / AI');

/**
 * Horizontal services gallery. On desktop the stage sticks to the screen and
 * vertical scrolling slides the seven cards sideways (the section is made
 * exactly tall enough for the track); on tablets and phones the cards stack.
 */
export default function ServicesGallery() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = section.current;
    const row = track.current;
    if (!el || !row) return;
    const wide = window.matchMedia('(min-width: 901px)');
    const { ScrollTrigger } = ensureGsap();
    let st: ScrollTrigger | null = null;

    const setup = () => {
      st?.kill();
      st = null;
      row.style.transform = '';
      el.style.height = '';
      if (!wide.matches) return;
      const distance = () => Math.max(0, row.scrollWidth - window.innerWidth);
      el.style.height = `${window.innerHeight + distance()}px`;
      st = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onRefresh: () => {
          el.style.height = `${window.innerHeight + distance()}px`;
        },
        onUpdate: (self) => {
          const p = self.progress;
          row.style.transform = `translate3d(${(-distance() * p).toFixed(1)}px, 0, 0)`;
          if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
          setCurrent(Math.min(SERVICES.length - 1, Math.round(p * (SERVICES.length - 1))));
        },
      });
      ScrollTrigger.refresh();
    };

    setup();
    wide.addEventListener('change', setup);
    return () => {
      wide.removeEventListener('change', setup);
      st?.kill();
      row.style.transform = '';
      el.style.height = '';
    };
  }, []);

  return (
    <section
      ref={section}
      id="disciplines"
      className={`srv-gallery${paused ? ' is-paused' : ''}`}
      aria-label="Our services"
    >
      <div className="srv-gallery-stage">
        <div className="srv-gallery-head">
          <h2>
            <CmsText field="services.gallery.title" split><SplitWords text="Seven ways" /></CmsText>
            <br />
            <span className="muted">
              <CmsText field="services.gallery.accent" split><SplitWords text="we grow brands." /></CmsText>
            </span>
          </h2>
          <div className="srv-gallery-controls">
            <button
              type="button"
              className="srv-motion-toggle"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play card motion' : 'Pause card motion'}
            >
              {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
              <span>{paused ? 'Play motion' : 'Pause motion'}</span>
            </button>
            <div className="srv-gallery-meter" aria-hidden="true">
              <span className="srv-gallery-count">
                {String(current + 1).padStart(2, '0')} <i>/ {TOTAL}</i>
              </span>
              <span className="srv-gallery-bar">
                <span ref={bar} />
              </span>
            </div>
          </div>
        </div>

        <div ref={track} className="srv-track">
          {SERVICES.map((s, i) => (
            <article key={s.id} id={`svc-${s.id}`} className={`srv-card${i === current ? ' is-active' : ''}`}>
              <div className="srv-card-text">
                <div className="srv-card-top">
                  <span className="srv-card-num">{s.index}</span>
                  <span className="srv-card-layer">
                    <CmsText field={`services.card.${i}.layer`}>{s.layer}</CmsText>
                  </span>
                </div>
                <h3>
                  <CmsText field={`services.card.${i}.title`}>{label(s.title)}</CmsText>
                </h3>
                <p>
                  <CmsText field={`services.card.${i}.desc`}>{s.description}</CmsText>
                </p>
                <ul className="srv-card-caps">
                  {s.capabilities.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <Link href={`/services/${s.id}`} className="round-link srv-card-link">
                  Explore service{' '}
                  <span className="round-arrow">
                    <ArrowUpRight size={18} />
                  </span>
                </Link>
              </div>
              <div className="srv-card-visual">
                <img
                  src={s.image}
                  alt={s.imageAlt}
                  width={1200}
                  height={900}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={`srv-card-img srv-img-motion-${i % 4}`}
                />
                <span className="srv-card-sheen" aria-hidden="true" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

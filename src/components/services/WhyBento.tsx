'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { WHY_CHOOSE } from '@/lib/content';
import { CmsText } from '@/components/cms/Canvas';
import { Reveal, SplitWords } from '@/components/ui/Reveal';

const pad = (n: number) => String(n + 1).padStart(2, '0');

const INDUSTRIES = ['Real estate', 'Retail & e-commerce', 'Education', 'Fitness & wellness', 'Food & beverage', 'Legal services', 'Electrical services', 'Manufacturing', 'Technology & AI'];

/** A small picture per reason, by position (01 growth … 06 industries). */
const VISUALS: ReactNode[] = [
  // 01 Proven growth: compounding curve with bar depth and true circular milestones.
  <div key="growth" className="wb-vis wb-growth" aria-hidden="true">
    <div className="wb-growth-plot">
      <div className="wb-growth-bars">
        {[18, 25, 23, 35, 42, 54, 66, 80, 94].map((h, k) => (
          <span key={k} style={{ '--h': `${h}%`, '--k': k } as React.CSSProperties} />
        ))}
      </div>
      <svg viewBox="0 0 600 180" preserveAspectRatio="none">
        <defs>
          <linearGradient id="wb-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c5b0ff" stopOpacity=".38" />
            <stop offset="0.7" stopColor="#8466b1" stopOpacity=".1" />
            <stop offset="1" stopColor="#c5b0ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wb-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8e78cc" stopOpacity=".6" />
            <stop offset="0.5" stopColor="#c5b0ff" />
            <stop offset="1" stopColor="#f3edff" />
          </linearGradient>
        </defs>
        {[45, 90, 135].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} className="wb-grid-line" />
        ))}
        <path
          className="wb-area"
          d="M 0 160 C 70 156, 135 128, 210 114 C 285 100, 360 72, 468 44 C 520 30, 560 18, 600 14 L 600 180 L 0 180 Z"
          fill="url(#wb-fill)"
        />
        <path
          className="wb-line wb-line-glow"
          d="M 0 160 C 70 156, 135 128, 210 114 C 285 100, 360 72, 468 44 C 520 30, 560 18, 600 14"
        />
        <path
          className="wb-line"
          d="M 0 160 C 70 156, 135 128, 210 114 C 285 100, 360 72, 468 44 C 520 30, 560 18, 600 14"
          stroke="url(#wb-stroke)"
        />
      </svg>
      <span className="wb-node wb-node--a">
        <i />
        <span className="wb-chip wb-chip--a">+ Traffic</span>
      </span>
      <span className="wb-node wb-node--b">
        <i />
        <span className="wb-chip wb-chip--b">+ Leads</span>
      </span>
      <span className="wb-node wb-node--peak">
        <i />
      </span>
    </div>
    <div className="wb-growth-axis">
      <span>Q1</span>
      <span>Q2</span>
      <span>Q3</span>
      <span>Q4</span>
    </div>
  </div>,
  // 02 Custom solutions: sliders tuned to fit.
  <div key="custom" className="wb-vis wb-sliders" aria-hidden="true">
    {['Campaigns', 'Website', 'Automation'].map((l, k) => (
      <div key={l} className="wb-slider" style={{ '--k': k } as React.CSSProperties}>
        <span>{l}</span>
        <i><b /></i>
      </div>
    ))}
  </div>,
  // 03 Partnership: two circles moving together.
  <div key="partner" className="wb-vis wb-partner" aria-hidden="true">
    <span className="wb-ring wb-ring--you">You</span>
    <span className="wb-ring wb-ring--us">Us</span>
  </div>,
  // 04 Reporting: bars growing.
  <div key="report" className="wb-vis wb-bars" aria-hidden="true">
    {[38, 52, 46, 68, 80, 96].map((h, k) => (
      <i key={k} style={{ '--h': `${h}%`, '--k': k } as React.CSSProperties} />
    ))}
  </div>,
  // 05 Support: a steady pulse.
  <div key="support" className="wb-vis wb-pulse" aria-hidden="true">
    <span className="wb-online"><span className="status-dot" /> Team online</span>
    <svg viewBox="0 0 240 60" preserveAspectRatio="none">
      <path className="wb-pulse-base" d="M0 30 H70 L82 30 L92 8 L104 52 L114 22 L122 30 H240" />
      <path className="wb-pulse-glow" d="M0 30 H70 L82 30 L92 8 L104 52 L114 22 L122 30 H240" />
    </svg>
  </div>,
  // 06 Multi-industry: a moving row of sectors.
  <div key="industries" className="wb-vis wb-industries" aria-hidden="true">
    <div className="wb-ind-track">
      {[0, 1].map((c) => (
        <div key={c} className="wb-ind-row">
          {INDUSTRIES.map((x) => <span key={x}>{x}</span>)}
        </div>
      ))}
    </div>
  </div>,
];

/**
 * "Why brands stay with us": a dark bento of the six reasons, each tile with its own small
 * animated picture. Text stays editable in Studio (same fields).
 */
export default function WhyBento() {
  const root = useRef<HTMLElement>(null);

  // Pictures play once the grid scrolls into view.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.setAttribute('data-in', '');
        io.disconnect();
      }
    }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={root} className="why-bento section-pad" aria-label="Why choose us">
      <div className="wb-panel">
        <div className="wb-head">
          <div>
            <span className="wb-kicker"><span className="status-dot" /> {String(WHY_CHOOSE.length).padStart(2, '0')} reasons</span>
            <h2>
              <CmsText field="services.why.title" split><SplitWords text="Why brands" /></CmsText>
              <br />
              <span className="wb-accent">
                <CmsText field="services.why.accent" split><SplitWords text="stay with us." /></CmsText>
              </span>
            </h2>
          </div>
          <div className="wb-head-side">
            <p>
              <CmsText field="services.why.body">Six reasons clients keep building with us, year after year.</CmsText>
            </p>
            <span className="wb-pill">India ↔ Australia</span>
          </div>
        </div>

        <div className="wb-grid">
          {WHY_CHOOSE.map((w, i) => (
            <Reveal key={w.title} y={24} delay={(i % 3) * 0.08} className={`wb-cell wb-cell--${i + 1}`}>
              <article className="wb-tile">
                <div className="wb-top">
                  <span className="wb-num">{pad(i)}</span>
                </div>
                {VISUALS[i % VISUALS.length]}
                <div className="wb-copy">
                  <h3><CmsText field={`services.why.${i}.title`}>{w.title}</CmsText></h3>
                  <p><CmsText field={`services.why.${i}.desc`}>{w.description}</CmsText></p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

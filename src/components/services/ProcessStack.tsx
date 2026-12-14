'use client';

import { useEffect, useRef } from 'react';
import { ABOUT } from '@/lib/content';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';
import GrowCtaCard from '@/components/ui/GrowCtaCard';

const STAGES = ABOUT.process.stages;

/**
 * Process: sticky heading on the left; on the right the four stages, whose
 * huge outlined numbers fill with ink as each one reaches the middle of the screen.
 */
export default function ProcessStack() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const rows = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-stage]') ?? []);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute('data-on', e.isIntersecting || e.boundingClientRect.top < 0)),
      { rootMargin: '0px 0px -45% 0px' },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  return (
    <section className="srv-process section-pad" aria-label="How we work">
      <div className="srv-process-grid">
        <div className="srv-process-aside">
          <h2>
            <CmsText field="services.process.title" split><SplitWords text="From first call" /></CmsText>
            <br />
            <span className="muted">
              <CmsText field="services.process.accent" split><SplitWords text="to compounding growth." /></CmsText>
            </span>
          </h2>
          <p>
            <CmsText field="services.process.body">
              Four stages, the same for every engagement. You always know what happens next and why.
            </CmsText>
          </p>
          {/* Contact card in the free space under the heading; it stays with it while the stages
              scroll. Not wrapped in <Reveal>: inside this sticky column its trigger never fires. */}
          <GrowCtaCard lazy className="srv-process-cta" />
        </div>
        <ol ref={list} className="srv-stages">
          {STAGES.map((s, i) => (
            <li key={s.index} data-stage className="srv-stage">
              <span className="srv-stage-num" aria-hidden="true">{s.index}</span>
              <div>
                <h3>
                  <CmsText field={`services.stage.${i}.title`}>{s.title}</CmsText>
                </h3>
                <p>
                  <CmsText field={`services.stage.${i}.body`}>{s.body}</CmsText>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import SectionIntro from '@/components/ui/SectionIntro';
import Magnetic from '@/components/ui/Magnetic';
import { walkEnabled, onGesture } from './director';
import { useBeatChapter } from './useBeatChapter';

interface Item {
  title: string;
  description: string;
}

/** A card fades in once he has walked this far (px) past its left edge. */
const PASS_PX = 40;

/**
 * Why Choose Us in one scroll: the section pins, the character walks in from
 * off the left edge and the heading, the cards and the Contact block fade in
 * from the left, one by one, as he passes them. At his mark he points (every card lights up, Contact pulses)
 * and waves; the next scroll walks him off to the right, before the footer.
 * His glowing footprints trail behind him.
 *
 * `fallback` (the plain card grid) is shown for reduced motion or no WebGL.
 */
export default function WhyChapter({ items, cta, fallback }: { items: Item[]; cta: string; fallback: ReactNode }) {
  const [mode, setMode] = useState<'walk' | 'static' | 'pending'>('pending');
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLOListElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const shown = useRef<boolean[]>([]);
  const lefts = useRef<number[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only decision
    setMode(walkEnabled() ? 'walk' : 'static');
  }, []);

  // Where each card (and the Contact block) starts, relative to the stage.
  useEffect(() => {
    if (mode !== 'walk') return;
    const st = stage.current!;
    const measure = () => {
      const sr = st.getBoundingClientRect();
      const els = Array.from(board.current!.querySelectorAll<HTMLElement>('[data-fade]'));
      lefts.current = els.map((el) => el.getBoundingClientRect().left - sr.left);
      shown.current = els.map(() => false);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(st);
    return () => ro.disconnect();
  }, [mode]);

  useBeatChapter({
    id: 'why',
    enabled: mode === 'walk',
    beats: 1,
    prints: true,
    // Wide: right of the 3 × 2 grid. Narrow: right of centre, clear of the Contact button.
    stand: (l) => (l.portrait ? 0.74 : 0.82),
    gestures: () => ['point', 'wave'],
    keep: 'stay',
    section,
    stage,
    panels,
    onFrame: (ch) => {
      const pose = ch.pose;
      if (!pose || !board.current) return;
      const els = board.current.querySelectorAll<HTMLElement>('[data-fade]');
      els.forEach((el, i) => {
        // In his wake on the way in; all shown once he has arrived (or is walking off).
        const on = ch.a >= -0.02 || pose.screenX > (lefts.current[i] ?? 0) + PASS_PX;
        if (on !== shown.current[i]) {
          el.classList.toggle('is-in', on);
          shown.current[i] = on;
        }
      });
    },
  });

  // He points → every card lights up in turn and the Contact button pulses.
  useEffect(() => {
    if (mode !== 'walk') return;
    return onGesture((g) => {
      if (g.chapter === 'why' && g.gesture === 'point') board.current?.classList.add('is-lit');
    });
  }, [mode]);

  if (mode === 'static') return <>{fallback}</>;

  return (
    <section ref={section} className="why-walk" aria-label="Why choose us" style={{ '--walk-beats': 1 } as CSSProperties}>
      <div ref={stage} className="why-walk-stage">
        <div className="why-walk-floor" aria-hidden="true" />
        <ol ref={panels} className="why-walk-panels walk-panels">
          <li className="walk-panel why-board is-on is-drawn">
            <div ref={board} className="why-board-inner">
              <div className="why-walk-head" data-fade style={{ '--i': 0 } as CSSProperties}>
                <SectionIntro kicker="Why Choose Us" title="Why we are your" accent="best choice" />
              </div>
              <ul className="why-grid">
                {items.map((w, i) => (
                  <li key={w.title} className="why-cell" data-fade style={{ '--i': i } as CSSProperties}>
                    <article className="why-card glass sheen">
                      <div className="why-card-top">
                        <span className="why-card-num">0{i + 1}</span>
                        <span className="why-card-dot" />
                      </div>
                      <h3>
                        <CmsText field={`services.why.${i}.title`}>{w.title}</CmsText>
                      </h3>
                      <p>
                        <CmsText field={`services.why.${i}.desc`}>{w.description}</CmsText>
                      </p>
                    </article>
                  </li>
                ))}
              </ul>
              <div className="why-finale" data-fade style={{ '--i': items.length } as CSSProperties}>
                <p className="road-kicker">
                  <span className="status-dot" /> Your move
                </p>
                <h3>
                  Let&apos;s build <em>what&apos;s next.</em>
                </h3>
                <Magnetic>
                  <Link href="/contact" className="btn-drop sheen why-finale-btn px-8 py-4 text-sm font-medium">
                    <CmsText field="services.cta">{cta}</CmsText>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </Magnetic>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

'use client';

import { Fragment, useRef, type ReactNode, type CSSProperties } from 'react';
import { useIsoLayoutEffect } from '@/lib/useIsoLayoutEffect';
import { prefersReducedMotion, watchInView } from '@/lib/inview';

/**
 * Motion language: nothing fades, everything transforms and grows.
 * Elements rise out of darkness like molten material finding shape.
 *
 * Driven by CSS transitions and one shared IntersectionObserver (lib/inview), not a
 * GSAP tween + ScrollTrigger per element: hydrating ~170 of these used to cost the
 * main thread hundreds of ms on mid-range phones. Looks and timing are unchanged
 * (the cubic-béziers below are GSAP's power3/power4 curves). See .rv/.sw/.el in globals.css.
 */

export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 36,
  once = true,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    el.style.setProperty('--rv-y', `${y}px`);
    el.style.setProperty('--rv-delay', `${delay}s`);
    el.classList.add('rv');
    let stop = () => {};
    stop = watchInView(
      el,
      12,
      () => {
        el.classList.add('rv-in');
        if (once) stop();
      },
      once ? undefined : () => el.classList.remove('rv-in'),
    );
    return () => {
      stop();
      el.classList.remove('rv', 'rv-in');
    };
  }, [delay, y, once]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}

/** Word-by-word theatrical rise for display headlines. */
export function SplitWords({ text, className = '', delay = 0, stagger = 0.055 }: { text: string; className?: string; delay?: number; stagger?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    el.style.setProperty('--sw-delay', `${delay}s`);
    el.style.setProperty('--sw-stagger', `${stagger}s`);
    el.classList.add('sw');
    let stop = () => {};
    stop = watchInView(el, 10, () => {
      el.classList.add('sw-in');
      stop();
    });
    return () => {
      stop();
      el.classList.remove('sw', 'sw-in');
    };
  }, [delay, stagger]);

  const words = text.split(' ');
  return (
    <span ref={ref} className={className} aria-label={text} role="text">
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] pr-[0.15em] -mr-[0.15em] align-bottom" aria-hidden="true">
            <span data-word-inner className="inline-block" style={{ '--i': i } as CSSProperties}>
              {w}
            </span>
          </span>
          {/* The space sits between the word boxes: inside an inline-block a trailing space is dropped. */}
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

/** Numbers that grow like the organism. */
export function CountUp({
  end,
  prefix = '',
  suffix = '',
  duration = 1.6,
  className = '',
}: {
  end: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    let stop = () => {};
    stop = watchInView(el, 8, () => {
      stop();
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / (duration * 1000));
        const eased = 1 - (1 - t) * (1 - t); // power2.out
        el.textContent = `${prefix}${Math.round(end * eased)}${suffix}`;
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => {
      stop();
      cancelAnimationFrame(raf);
    };
  }, [end, prefix, suffix, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}{end}{suffix}
    </span>
  );
}

/** The energy divider — draws itself across the section like a filament igniting. */
export function EnergyLine({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    el.classList.add('el-wait');
    let stop = () => {};
    stop = watchInView(el, 8, () => {
      el.classList.add('el-in');
      stop();
    });
    return () => {
      stop();
      el.classList.remove('el-wait', 'el-in');
    };
  }, []);

  return <div ref={ref} className={`energy-line ${className}`} />;
}

'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { CmsText } from '@/components/cms/Canvas';
import { TESTIMONIALS } from '@/lib/content';

const COUNT = TESTIMONIALS.length;
/** How long each review stays in front, in ms. */
const STAY = 4000;

/** A ring of review cards that turns by itself and waits while one is hovered, held or focused.
    Choose by logo, by a side card, by swipe or with the arrow keys. */
export default function BookTestimonials({ cta }: { cta?: ReactNode }) {
  const [on, setOn] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const swiped = useRef(false);
  const ring = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);

  // Only turn while the ring is on screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    if (ring.current) io.observe(ring.current);
    return () => io.disconnect();
  }, []);

  // A fresh wait after every turn, whoever made it.
  const waiting = hovered || focused || held || !seen;
  useEffect(() => {
    if (waiting || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % COUNT), STAY);
    return () => clearTimeout(t);
  }, [on, waiting]);

  const turn = (by: number) => setOn((i) => (i + by + COUNT) % COUNT);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowDown: on + 1, ArrowRight: on + 1, ArrowUp: on - 1, ArrowLeft: on - 1, Home: 0, End: COUNT - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + COUNT) % COUNT;
    setOn(i);
    tabs.current[i]?.focus();
  };

  // The ring follows the finger, then settles on the nearest card.
  const pull = (px: number | null) => {
    const el = stage.current;
    if (!el) return;
    el.toggleAttribute('data-held', px !== null);
    el.style.setProperty('--pull', `${px ?? 0}px`);
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    from.current = e.clientX;
    swiped.current = false;
    setHeld(true);
  };
  const onMove = (e: PointerEvent) => {
    if (from.current === null) return;
    if (!e.buttons) return onUp(e); // let go outside the ring
    const dx = e.clientX - from.current;
    if (Math.abs(dx) < 8 && !swiped.current) return;
    if (!swiped.current) {
      swiped.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    pull(dx * 0.6);
  };
  const onUp = (e: PointerEvent) => {
    if (from.current === null) return;
    const dx = e.clientX - from.current;
    from.current = null;
    setHeld(false);
    pull(null);
    if (e.type === 'pointerup' && swiped.current && Math.abs(dx) > 48) turn(dx < 0 ? 1 : -1);
  };

  return (
    <div
      ref={ring}
      className="hx-ring"
      onPointerOver={(e) => {
        if (e.pointerType !== 'touch') setHovered(!!(e.target as Element).closest('.hx-ring-card, .hx-ring-foot button, .hx-ring-foot a'));
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
    >
      <div
        ref={stage}
        className="hx-ring-stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {TESTIMONIALS.map((r, i) => {
          const at = (i - on + COUNT) % COUNT;
          const place = at === COUNT - 1 ? -1 : at;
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
              onClick={() => { if (!swiped.current) setOn(i); }}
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

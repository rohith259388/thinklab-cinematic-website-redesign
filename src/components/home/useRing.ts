'use client';

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';

/**
 * A ring of review cards (.hx-ring in home-sections.css) that turns by itself and waits while one
 * is hovered, held or focused. Choose by logo, by a side card, by swipe or with the arrow keys.
 * `stay` is how long each review keeps the front, in ms; `hoverWaits` off keeps it turning under
 * a resting mouse.
 */
export function useRing(count: number, stay: number, hoverWaits = true) {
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
  const waiting = (hoverWaits && hovered) || focused || held || !seen;
  useEffect(() => {
    if (waiting || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % count), stay);
    return () => clearTimeout(t);
  }, [on, waiting, count, stay]);

  const turn = (by: number) => setOn((i) => (i + by + count) % count);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowDown: on + 1, ArrowRight: on + 1, ArrowUp: on - 1, ArrowLeft: on - 1, Home: 0, End: count - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + count) % count;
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

  return {
    on,
    setOn,
    turn,
    tabs,
    onKeyDown,
    /** Where a card stands: 0 in front, 1 and -1 beside it, 2 out of sight behind. */
    placeOf: (i: number) => {
      const at = (i - on + count) % count;
      return at === count - 1 ? -1 : Math.min(at, 2);
    },
    /** For a side card's click; the end of a swipe is not one. */
    choose: (i: number) => { if (!swiped.current) setOn(i); },
    ringProps: {
      ref: ring,
      onPointerOver: (e: PointerEvent) => {
        if (e.pointerType !== 'touch') setHovered(!!(e.target as Element).closest('.hx-ring-card, .hx-ring-foot button, .hx-ring-foot a'));
      },
      onPointerLeave: () => setHovered(false),
      onFocus: (e: FocusEvent) => setFocused(e.target.matches(':focus-visible')),
      onBlur: () => setFocused(false),
    },
    stageProps: { ref: stage, onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp },
  };
}

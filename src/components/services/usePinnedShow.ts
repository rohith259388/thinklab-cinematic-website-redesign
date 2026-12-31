'use client';

import { useEffect, useRef, useState, type TouchEvent } from 'react';

/** Of each item's share of the scroll, how much it simply stays on screen before the next rises. */
const REST = 0.34;

/**
 * A section that holds still while the scroll pulls each item up over the last (.sv-show in
 * services.css): "We do …" on the Services page and "They gained …" on the Reviews page.
 * Put `root` on the section, `list` and `swipe` on the list, and `lengths` in --lengths.
 */
export function usePinnedShow<L extends HTMLElement>(count: number) {
  /** The scroll in item-lengths; the last item only rests. */
  const lengths = count - 1 + REST;
  const root = useRef<HTMLElement>(null);
  const list = useRef<L>(null);
  const touch = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(0);

  /** How far the pinned section travels; 0 when it is the swiped version. */
  const travel = () => {
    // Null once the page has been left, while a queued scroll frame can still run.
    const section = root.current;
    const stage = section?.querySelector<HTMLElement>('.sv-stage');
    return section && stage ? Math.max(0, section.offsetHeight - stage.offsetHeight) : 0;
  };

  useEffect(() => {
    const ul = list.current!;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const run = travel();
      const last = Math.floor(lengths);
      if (run > 1) {
        const at = Math.min(lengths, Math.max(0, (-root.current!.getBoundingClientRect().top / run) * lengths));
        const i = Math.min(last, Math.floor(at));
        const rise = i === last ? 0 : Math.min(1, Math.max(0, (at - i - REST) / (1 - REST)));
        [...ul.children].forEach((li, n) => (li as HTMLElement).style.setProperty('--rise', String(n <= i ? 1 : n === i + 1 ? rise : 0)));
        setActive(rise > 0.5 ? i + 1 : i);
        return;
      }
      setActive(Math.min(last, Math.max(0, ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4 && ul.scrollLeft > 0
        ? last
        : Math.round(ul.scrollLeft / ((ul.children[1] as HTMLElement).offsetLeft - (ul.children[0] as HTMLElement).offsetLeft || 1)))));
    };
    const schedule = () => { raf ||= requestAnimationFrame(sync); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    ul.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ul.removeEventListener('scroll', schedule);
    };
  }, [lengths]);

  /** Scrolls the page to an item: when it is tabbed to, or swiped to. */
  const show = (i: number, glide = false) => {
    const run = travel();
    if (run <= 1 || i === active) return;
    requestAnimationFrame(() => {
      if (!root.current) return;
      const top = window.scrollY + root.current.getBoundingClientRect().top + ((i + REST / 3) / lengths) * run;
      if (window.__lenis) window.__lenis.scrollTo(top, glide ? { duration: 1.1, force: true } : { immediate: true, force: true });
      else window.scrollTo({ top, behavior: glide ? 'smooth' : 'instant' });
    });
  };

  /** On touch screens a sideways swipe moves to the next or the last item. */
  const swipe = {
    onTouchStart: (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; },
    onTouchEnd: (e: TouchEvent) => {
      const x = e.changedTouches[0].clientX - touch.current.x;
      const y = e.changedTouches[0].clientY - touch.current.y;
      if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.5) show(Math.min(count - 1, Math.max(0, active - Math.sign(x))), true);
    },
  };

  /** Where an item stands: gone by, on screen, or still to come. */
  const placeOf = (i: number) => (i === active ? 'now' : i < active ? 'past' : 'next');

  return { root, list, lengths, show, swipe, placeOf };
}

'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { ensureGsap } from '@/lib/gsap';
import type { RoadLayout } from '@/components/services-road/layout';
import { walk, registerChapter, onWalkFrame, type Chapter, type ChapterId, type Gesture } from './director';
import { chapterRange, clamp01, smoothstep } from './choreo';

/** Silence after the last scroll event before the walk settles on a beat. */
const SNAP_IDLE_MS = 150;
/** Width of the soft edge on a panel being drawn in his wake (px). */
const FEATHER = 90;
/** Room around a panel that its reveal mask covers (thought dots, shadows): keep in step with .walk-reveal in CSS. */
const BLEED = 70;

const walkLayout = () => walk.layout;

export interface BeatChapterOptions {
  id: ChapterId;
  enabled: boolean;
  beats: number;
  prints?: boolean;
  stand: (l: RoadLayout) => number;
  gestures: (beat: number) => Gesture[];
  section: RefObject<HTMLElement | null>;
  stage: RefObject<HTMLElement | null>;
  /** Panels, one per beat (direct children). */
  panels: RefObject<HTMLElement | null>;
  /**
   * What happens to a panel once presented: 'replace' keeps it on screen while he
   * walks off and fades it as the next panel is drawn (only one shows at a time);
   * 'stay' keeps it.
   */
  keep: 'replace' | 'stay';
  /** Extra per-frame work (HUD, city sync), after the panels are painted. */
  onFrame?: (ch: Chapter, active: number) => void;
  /** While pinned (e.g. to pause the page background). */
  onPinned?: (pinned: boolean) => void;
}

/**
 * A pinned chapter: the section holds still for `beats` beats of scroll; each
 * beat he walks in from off the left edge, its panel is drawn in his wake, he
 * presents it, and walks off to the right. A presented panel stays until the
 * next one is drawn (see `keep`); scrolling back up un-draws them. Each scroll gesture settles on
 * the next beat (or back to the nearest after a nudge).
 */
export function useBeatChapter(opts: BeatChapterOptions) {
  const o = useRef(opts);
  useEffect(() => {
    o.current = opts;
  });
  const geometry = useRef({ top: 0, scrollLen: 1 });
  const walkToRef = useRef<((b: number, duration?: number) => void) | null>(null);
  const chapterRef = useRef<Chapter | null>(null);

  const { id, enabled, beats, section, stage, panels } = opts;

  useEffect(() => {
    if (!enabled) return;
    const { ScrollTrigger } = ensureGsap();
    const el = section.current!;
    const st = stage.current!;
    const list = panels.current!;
    const items = Array.from(list.children) as HTMLElement[];
    const reveal = items.map((it) => it.querySelector<HTMLElement>('.walk-reveal'));
    const boxes = items.map(() => ({ left: 0, width: 1 }));
    // Later panels stack above earlier ones.
    items.forEach((it, i) => (it.style.zIndex = String(i + 1)));
    const last = items.map(() => ({ rv: '', op: '', tf: '', on: false, drawn: false }));
    let progress = 0;
    let lastActive = -2;

    const { chapter: ch, unregister } = registerChapter({
      id,
      beats,
      prints: !!o.current.prints,
      stand: (l) => o.current.stand(l),
      gestures: (b) => o.current.gestures(b),
      el: st,
      update: (c, l) => {
        const { min } = chapterRange(c, l);
        c.target = min + progress * beats;
      },
    });
    chapterRef.current = ch;

    const measure = () => {
      const h = st.clientHeight;
      geometry.current.scrollLen = Math.max(1, el.offsetHeight - h);
      geometry.current.top = el.getBoundingClientRect().top + window.scrollY;
      const sr = st.getBoundingClientRect();
      items.forEach((it, i) => {
        const r = (reveal[i] ?? it).getBoundingClientRect();
        // The reveal wrapper bleeds BLEED px past the panel on every side.
        boxes[i].left = r.left - sr.left + (reveal[i] ? BLEED : 0);
        boxes[i].width = Math.max(1, r.width - (reveal[i] ? 2 * BLEED : 0));
      });
    };

    // Paint every panel from the eased beat and his screen position.
    const paint = () => {
      const pose = ch.pose;
      if (!pose) return;
      const { split } = chapterRange(ch, walkLayout());
      const replace = o.current.keep === 'replace';
      const a = ch.a;
      items.forEach((it, i) => {
        let on = false;
        let rv = 1e5; // fully revealed
        let op = 1;
        let tf = '';
        if (a > i - 1 + split && a <= i) {
          // Arriving: drawn left → right just behind him, then the rest catches up as he settles.
          on = true;
          const u = clamp01((a - (i - 1 + split)) / (1 - split));
          const b = boxes[i];
          const behind = pose.screenX - 14 - b.left;
          const catchUp = (b.width + FEATHER) * smoothstep(0.55, 1, u);
          rv = Math.max(behind, catchUp);
          if (rv >= b.width + FEATHER) rv = 1e5;
        } else if (a > i) {
          // Presented: it stays while he walks off, then fades as the next panel is drawn.
          on = true;
          const next = i + split;
          if (replace && i < items.length - 1 && a > next) {
            const u = (a - next) / (1 - split);
            op = 1 - smoothstep(0.05, 0.55, u);
            tf = `translate3d(0,${(-16 * smoothstep(0, 1, u)).toFixed(1)}px,0)`;
            if (op < 0.002) on = false;
          }
        }
        const drawn = rv >= 1e5;
        const s = last[i];
        if (on !== s.on) {
          it.classList.toggle('is-on', on);
          s.on = on;
        }
        if (drawn !== s.drawn) {
          it.classList.toggle('is-drawn', drawn);
          s.drawn = drawn;
        }
        const rvs = drawn ? '' : `${(rv + BLEED).toFixed(0)}px`;
        if (rvs !== s.rv) {
          if (drawn) it.style.removeProperty('--rv');
          else it.style.setProperty('--rv', rvs);
          s.rv = rvs;
        }
        const ops = on ? op.toFixed(3) : '0';
        if (ops !== s.op) {
          it.style.opacity = ops;
          s.op = ops;
        }
        if (tf !== s.tf) {
          it.style.transform = tf;
          s.tf = tf;
        }
      });
      const k = Math.round(a);
      const active = Math.abs(a - k) < 0.14 && k >= 0 && k < beats ? k : -1;
      if (active !== lastActive) {
        items.forEach((it, i) => it.classList.toggle('is-active', i === active));
        lastActive = active;
      }
      o.current.onFrame?.(ch, active);
    };

    let settled = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    /** A walk is under way (until this time, ms): gestures are absorbed meanwhile. */
    let busyUntil = 0;
    let lastWheel = 0;

    const stopsNow = () => {
      const { min, max } = chapterRange(ch, walkLayout());
      return { min, max, stops: [min, ...Array.from({ length: beats }, (_, i) => i), max] };
    };
    const beatToY = (b: number) => {
      const { min } = chapterRange(ch, walkLayout());
      const { top, scrollLen } = geometry.current;
      return top + ((b - min) / beats) * scrollLen;
    };
    const scrollBeat = () => chapterRange(ch, walkLayout()).min + trigger.progress * beats;

    /** One smooth, uninterrupted walk to beat `target`. */
    const walkTo = (target: number, duration?: number) => {
      const from = scrollBeat();
      settled = target;
      const d = Math.abs(target - from);
      if (d < 0.004) return;
      // ~2.1 s a beat: a steady walking pace (stays under the run threshold), a little longer for long jumps.
      const secs = duration ?? Math.min(4, Math.max(1.1, d * 2.1 - Math.max(0, d - 1) * 0.9));
      busyUntil = performance.now() + secs * 1000 + 60;
      scrollToY(beatToY(target), secs);
    };
    walkToRef.current = walkTo;

    /** Next stop in direction `dir` from where the scroll is, or null at the ends (let the page scroll on). */
    const nextStop = (dir: number) => {
      const { stops } = stopsNow();
      const at = scrollBeat();
      return dir > 0 ? stops.find((st) => st > at + 0.02) ?? null : [...stops].reverse().find((st) => st < at - 0.02) ?? null;
    };

    // Keyboard, scrollbar, map…: settle on a stop once the scroll goes quiet.
    const snap = () => {
      if (!trigger.isActive || performance.now() < busyUntil) return;
      const { min, max, stops } = stopsNow();
      const at = scrollBeat();
      const moved = at - settled;
      let target: number;
      // A real nudge carries on to the next stop in that direction (never back to the one just left).
      if (moved > 0.08) target = stops.find((st) => st > at + 0.01) ?? max;
      else if (moved < -0.08) target = [...stops].reverse().find((st) => st < at - 0.01) ?? min;
      else target = stops.reduce((p, st) => (Math.abs(st - at) < Math.abs(p - at) ? st : p), stops[0]);
      walkTo(target);
    };

    // Wheel / trackpad: one gesture = one walk to the next stop, started at once. The rest of the
    // gesture (and trackpad momentum) is absorbed, so nothing fights the walk.
    const onWheel = (e: WheelEvent) => {
      if (!trigger.isActive || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (now < busyUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      const target = nextStop(dir);
      if (target === null) return; // at an end: the page scrolls on (out of the section)
      e.preventDefault();
      e.stopImmediatePropagation();
      // The tail of a gesture that has already walked: wait for a pause before the next walk.
      if (gap < 140 && now < busyUntil + 450) return;
      walkTo(target);
    };

    // Touch: a swipe walks to the next stop.
    let touchY = 0;
    let touchDone = false;
    let touchOwned = false;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
      touchDone = false;
      touchOwned = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!trigger.isActive) return;
      const dy = touchY - e.touches[0].clientY;
      if (!touchOwned) {
        if (Math.abs(dy) < 6) return;
        if (performance.now() < busyUntil || nextStop(Math.sign(dy)) !== null) touchOwned = true;
        else return; // at an end: native scroll takes over
      }
      e.preventDefault();
      if (!touchDone && Math.abs(dy) > 36 && performance.now() >= busyUntil) {
        touchDone = true;
        const target = nextStop(Math.sign(dy));
        if (target !== null) walkTo(target);
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress = self.progress;
        clearTimeout(idle);
        idle = setTimeout(snap, SNAP_IDLE_MS);
      },
      onRefresh: (self) => {
        measure();
        progress = self.progress;
      },
      onToggle: (self) => o.current.onPinned?.(self.isActive),
    });
    measure();
    progress = trigger.progress;
    settled = Math.round(scrollBeat());
    const offFrame = onWalkFrame(paint);

    return () => {
      clearTimeout(idle);
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      walkToRef.current = null;
      offFrame();
      trigger.kill();
      unregister();
      chapterRef.current = null;
      o.current.onPinned?.(false);
      items.forEach((it) => {
        it.classList.remove('is-on', 'is-drawn', 'is-active');
        it.style.removeProperty('--rv');
        it.style.opacity = '';
        it.style.transform = '';
        it.style.zIndex = '';
      });
    };
  }, [enabled, id, beats, section, stage, panels]);

  /** Walk to beat `b` (keyboard focus, progress map). */
  const goTo = useCallback((b: number, duration?: number) => walkToRef.current?.(b, duration), []);

  return { goTo };
}

/**
 * Even walking pace: a short speed-up, a steady stretch, a short slow-down (peak speed only
 * 1.25× the average, where a cosine ease peaks at 1.57×), so a step reads as one smooth walk.
 */
const RAMP = 0.2;
const VMAX = 1 / (1 - RAMP);
function walkEase(t: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < RAMP) return (VMAX * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (VMAX * (1 - t) * (1 - t)) / (2 * RAMP);
  return VMAX * (RAMP / 2 + (t - RAMP));
}

let nativeRaf = 0;
function scrollToY(y: number, duration: number) {
  if (window.__lenis) {
    window.__lenis.scrollTo(y, { duration, easing: walkEase, force: true });
    return;
  }
  // No Lenis (phones): the same eased walk, by hand.
  cancelAnimationFrame(nativeRaf);
  const from = window.scrollY;
  const t0 = performance.now();
  const stepFrame = (now: number) => {
    const t = Math.min(1, (now - t0) / (duration * 1000));
    window.scrollTo(0, from + (y - from) * walkEase(t));
    if (t < 1) nativeRaf = requestAnimationFrame(stepFrame);
  };
  nativeRaf = requestAnimationFrame(stepFrame);
}

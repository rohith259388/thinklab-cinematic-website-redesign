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
    const pens = items.map((it) => it.querySelector<HTMLElement>('.walk-pen'));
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
        let pen = 0;
        if (a > i - 1 + split && a <= i) {
          // Arriving: drawn left → right just behind him, then the rest catches up as he settles.
          on = true;
          const u = clamp01((a - (i - 1 + split)) / (1 - split));
          const b = boxes[i];
          const behind = pose.screenX - 14 - b.left;
          const catchUp = (b.width + FEATHER) * smoothstep(0.55, 1, u);
          rv = Math.max(behind, catchUp);
          if (rv >= b.width + FEATHER) rv = 1e5;
          else pen = rv > 4 ? 1 : 0;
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
        const p = pens[i];
        if (p) {
          p.style.opacity = pen ? '1' : '0';
          if (pen) p.style.transform = `translate3d(${(rv - 2).toFixed(1)}px,0,0)`;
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
    const beatToY = (b: number) => {
      const { min } = chapterRange(ch, walkLayout());
      const { top, scrollLen } = geometry.current;
      return top + ((b - min) / beats) * scrollLen;
    };
    const snap = () => {
      if (!trigger.isActive) return;
      const { min, max } = chapterRange(ch, walkLayout());
      const at = min + trigger.progress * beats;
      const stops = [min, ...Array.from({ length: beats }, (_, i) => i), max];
      const moved = at - settled;
      let target: number;
      // A real nudge carries on to the next stop in that direction (never back to the one just left).
      if (moved > 0.08) target = stops.find((s) => s > at + 0.01) ?? max;
      else if (moved < -0.08) target = [...stops].reverse().find((s) => s < at - 0.01) ?? min;
      else target = stops.reduce((p, s) => (Math.abs(s - at) < Math.abs(p - at) ? s : p), stops[0]);
      settled = target;
      if (Math.abs(target - at) < 0.004) return;
      scrollToY(beatToY(target), Math.min(3.2, 0.7 + Math.abs(target - at) * 2.1));
    };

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
    {
      const { min } = chapterRange(ch, walkLayout());
      settled = Math.round(min + progress * beats);
    }
    const offFrame = onWalkFrame(paint);

    return () => {
      clearTimeout(idle);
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

  /** Scroll so he stands at beat `b` (keyboard focus, progress map). */
  const goTo = useCallback((b: number, duration?: number) => {
    const ch = chapterRef.current;
    if (!ch) return;
    const { min } = chapterRange(ch, walkLayout());
    const { top, scrollLen } = geometry.current;
    const y = top + ((b - min) / beats) * scrollLen;
    const now = ch.a;
    scrollToY(y, duration ?? Math.min(3.2, 0.8 + Math.abs(b - now) * 0.5));
  }, [beats]);

  return { goTo };
}


function scrollToY(y: number, duration: number) {
  if (window.__lenis) window.__lenis.scrollTo(y, { duration, easing: (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t) });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

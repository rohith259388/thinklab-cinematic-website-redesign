'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ensureGsap } from '@/lib/gsap';
import { motion } from '@/lib/motion';
import { walk, walkEnabled, registerChapter, onGesture } from './director';
import { chapterRange } from './choreo';

/**
 * Never keep the hero text hidden for long: if he hasn't snapped this long after
 * setting off, or the model still hasn't arrived this long after the intro, show it anyway.
 */
const LIGHT_AFTER_START_MS = 3500;
const LIGHT_IF_NO_MODEL_MS = 4000;

/**
 * Hero chapter: once the intro is done and the character has loaded he walks in
 * from off-screen left and clicks his fingers; on the snap the hero text rises
 * in and the accent words ignite violet. CSS hides the text from the first paint
 * until data-lit (or data-static, when the walk can't run).
 * As the hero scrolls away he walks off to the right with it.
 */
export default function HeroChapter({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    el.dataset.ready = '1'; // scripts run: the CSS failsafe stands down (the timers below take over)
    if (!walkEnabled()) {
      // No walk: show the text straight away (CSS hides it until data-lit or data-static).
      el.dataset.static = '1';
      return;
    }
    const { gsap } = ensureGsap();

    const entrance = { e: 0 };
    const { chapter, unregister } = registerChapter({
      id: 'hero',
      beats: 1,
      prints: false,
      stand: (l) => (l.portrait ? 0.68 : 0.79),
      gestures: () => ['snap'],
      el,
      update: (c, l) => {
        const { min, max } = chapterRange(c, l);
        // Leaves once the hero is half scrolled away (before the services stage takes over).
        const exit = Math.min(1, Math.max(0, -c.top / Math.max(1, el.offsetHeight * 0.5)));
        c.target = min + (0 - min) * entrance.e + max * exit;
        // Once he has walked off, the text goes too: scrolling back, he walks in and snaps it back.
        if (exit > 0.97 && started && el.dataset.lit) {
          delete el.dataset.lit;
          clearTimeout(fallback);
        }
      },
    });

    let tween: gsap.core.Tween | null = null;
    let started = false;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    const light = () => {
      el.dataset.lit = '1';
    };
    const begin = () => {
      if (!started && motion.ready && !walk.modelReady && fallback === undefined) {
        fallback = setTimeout(light, LIGHT_IF_NO_MODEL_MS);
      }
      if (started || !motion.ready || !walk.modelReady) return;
      started = true;
      // Straight in: a brisk walk to his mark (he never runs in the hero, see Character).
      tween = gsap.to(entrance, { e: 1, duration: 1.9, delay: 0.1, ease: 'power2.out' });
      clearTimeout(fallback);
      fallback = setTimeout(light, LIGHT_AFTER_START_MS);
    };
    begin();
    window.addEventListener('thinklab:ready', begin);
    window.addEventListener('thinklab:walker-ready', begin);
    const offGesture = onGesture((g) => {
      if (g.chapter === 'hero') light();
    });
    void chapter;

    return () => {
      tween?.kill();
      clearTimeout(fallback);
      offGesture();
      window.removeEventListener('thinklab:ready', begin);
      window.removeEventListener('thinklab:walker-ready', begin);
      unregister();
      delete el.dataset.lit;
      delete el.dataset.static;
      delete el.dataset.ready;
    };
  }, []);

  return (
    <div ref={ref} className="walk-hero">
      {children}
    </div>
  );
}

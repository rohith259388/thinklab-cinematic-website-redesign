'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { motion } from '@/lib/motion';
import WebGLGate, { hasWebGL } from './WebGLGate';
import { measureRefresh } from './refresh';

const loadExperienceCanvas = () => import('./ExperienceCanvas');
const ExperienceCanvas = dynamic(loadExperienceCanvas, {
  ssr: false,
});

const subscribeNoop = () => () => {};
const noLiveScene = () => !hasWebGL();

/**
 * Mounts the persistent organism once, high in the tree, so that
 * client-side navigation transforms the scene instead of restarting it.
 */
export default function ExperienceShell() {
  // Preload the WebGL chunk right after hydration and mount right after first paint
  // (~80-120ms max) instead of blocking on unbounded requestIdleCallback.
  const [canMount, setCanMount] = useState(false);
  // No live scene (no hardware-accelerated WebGL): a light CSS glow instead,
  // so every device still gets a living background.
  const fallback = useSyncExternalStore(subscribeNoop, noLiveScene, () => false);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      motion.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      motion.pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      motion.scroll = window.scrollY / max;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    // Phones and tablets get the scene too: the quality governor in ExperienceCanvas
    // starts them lighter and steps down from the real frame rate if needed.
    if (noLiveScene()) return;
    measureRefresh();

    // Warm the Three.js / R3F chunk immediately so mount happens without network stall.
    void loadExperienceCanvas();

    let cancelled = false;
    const ric = window.requestIdleCallback;
    if (typeof ric === 'function') {
      const id = ric(
        () => {
          if (!cancelled) setCanMount(true);
        },
        { timeout: 120 },
      );
      return () => {
        cancelled = true;
        window.cancelIdleCallback?.(id);
      };
    }

    const rafId = window.requestAnimationFrame(() => {
      if (!cancelled) setCanMount(true);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (fallback) return <div className="ambient-fallback" aria-hidden="true"><i /><i /></div>;
  if (!canMount) return null;

  return (
    <WebGLGate>
      <ExperienceCanvas />
    </WebGLGate>
  );
}

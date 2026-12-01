'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from '@/lib/motion';
import WebGLGate from './WebGLGate';

const ExperienceCanvas = dynamic(() => import('./ExperienceCanvas'), {
  ssr: false,
});

/**
 * Mounts the persistent organism once, high in the tree, so that
 * client-side navigation transforms the scene instead of restarting it.
 */
export default function ExperienceShell() {
  // Mount the heavy WebGL scene once the main thread is idle, so its renderer/shader
  // setup never competes with first paint and hydration for LCP.
  const [canMount, setCanMount] = useState(false);
  // Small screens and reduced-motion users get the body's own static background
  // instead of the WebGL organism: it's real GPU/JS work with no way to make it free.
  const [skip, setSkip] = useState(false);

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
    const small = window.matchMedia('(max-width: 768px)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSkip(small || reduced);
  }, []);

  useEffect(() => {
    if (skip) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    const cic = window.cancelIdleCallback ?? clearTimeout;
    const id = ric(() => setCanMount(true));
    return () => cic(id as number);
  }, [skip]);

  if (skip || !canMount) return null;

  return (
    <WebGLGate>
      <ExperienceCanvas />
    </WebGLGate>
  );
}

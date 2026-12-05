'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/** Drop to 1x pixel ratio once if the device can't hold ~45fps. */
export default function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ time: 0, frames: 0, done: false });
  useFrame((_, dt) => {
    const a = acc.current;
    if (a.done) return;
    a.time += Math.min(dt, 0.25);
    a.frames++;
    if (a.time < 2) return;
    if (a.frames / a.time < 45) {
      setDpr(1);
      a.done = true;
    }
    a.time = 0;
    a.frames = 0;
  });
  return null;
}

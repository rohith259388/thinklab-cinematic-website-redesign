'use client';

import { useEffect, useRef } from 'react';

/** Each scene is its own download, fetched after the page is up. */
const SCENES = {
  glass: () => import('@/components/about/glassRing'),
  cube: () => import('@/components/careers/puzzleCube'),
};

/** The 3D picture that goes with a hero's text. It fills the nearest <header>, which also hears the pointer. */
export default function HeroScene({ scene }: { scene: keyof typeof SCENES }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    const hero = host?.closest('header');
    if (!host || !hero) return;
    let stop: (() => void) | undefined;
    let gone = false;
    SCENES[scene]().then((m) => {
      if (!gone) stop = m.default(host, hero);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [scene]);

  return <div ref={ref} className="hero-scene" aria-hidden="true" />;
}

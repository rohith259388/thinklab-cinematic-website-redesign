'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import './about-dome.css';

/** About hero: the words, with the studio's client work turning round them in 3D (workDome.ts). `pages` are the projects that have a page. */
export default function AboutDome({ pages, children }: { pages: string[]; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  const list = pages.join();

  useEffect(() => {
    const hero = host.current!.parentElement!, label = name.current!, known = new Set(list.split(','));
    let stop: (() => void) | undefined, gone = false, shown = '';
    import('./workDome').then(async (m) => {
      if (gone) return;
      const end = await m.default(host.current!, hero, words.current!, {
        opens: (tile) => known.has(tile.slug),
        onOpen: (tile) => router.push(`/projects/${tile.slug}`),
        onPoint: (tile, x, y) => {
          if (!tile) { if (shown) { shown = ''; label.removeAttribute('data-on'); } return; }
          if (shown !== tile.name) { shown = tile.name; label.textContent = tile.name; label.dataset.on = ''; }
          const half = label.offsetWidth / 2 + 12;
          label.style.translate = `${Math.max(half, Math.min(hero.clientWidth - half, x)).toFixed(1)}px ${Math.min(hero.clientHeight - 50, y).toFixed(1)}px`;
        },
      });
      if (gone) end?.();
      else stop = end;
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [list, router]);

  return (
    <header className="abd">
      <div ref={host} className="abd-dome" aria-hidden="true" />
      <div ref={words} className="abd-words">{children}</div>
      <p ref={name} className="abd-name" aria-hidden="true" />
    </header>
  );
}

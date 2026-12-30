'use client';

import { useEffect, useRef } from 'react';

/** The lead paragraph: its words light up from grey to ink as it scrolls through. */
export default function CaseStatement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const words = [...el.children] as HTMLElement[];
    let raf = 0;
    const update = () => {
      raf = 0;
      const { top, height } = el.getBoundingClientRect(), vh = window.innerHeight;
      const lit = Math.round(Math.min(1, Math.max(0, (vh * 0.92 - top) / (height + vh * 0.2))) * words.length);
      words.forEach((w, i) => w.toggleAttribute('data-dim', i >= lit));
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [text]);

  return <p ref={ref} className="cs-statement">{text.split(/\s+/).map((w, i) => <span key={i}>{w} </span>)}</p>;
}

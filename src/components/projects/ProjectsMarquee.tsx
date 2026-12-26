'use client';

import { useEffect, useRef } from 'react';
import './projects.css';

const WORDS = ['Websites', 'Shopify stores', 'Brand strategy', 'SEO', 'Digital marketing', 'Automation', 'Strategy'];

/**
 * Oversized services ribbon at the top of the paper panel. It drifts on its own, follows the
 * scroll direction, speeds up with scroll velocity and leans (skews) into fast scrolls.
 */
export default function ProjectsMarquee({ words = WORDS }: { words?: string[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = wrap.current;
    const row = track.current;
    if (!box || !row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = 0;
    let dir = -1;
    let vel = 0; // eased scroll speed, px per second
    let lastY = window.scrollY;
    let lastT = performance.now();
    let half = row.scrollWidth / 2;
    let raf = 0;
    let visible = false;

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (dy) dir = dy > 0 ? -1 : 1;
      vel += ((dt ? dy / dt : 0) - vel) * 0.12;
      const speed = 60 + Math.min(1600, Math.abs(vel)) * 0.45;
      x += dir * speed * dt;
      if (half > 0) {
        if (x <= -half) x += half;
        if (x > 0) x -= half;
      }
      const skew = Math.max(-9, Math.min(9, -vel * 0.006));
      row.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        lastT = performance.now();
        lastY = window.scrollY;
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(box);
    const onResize = () => {
      half = row.scrollWidth / 2;
    };
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(onResize);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const run = (copy: number) =>
    words.map((w, i) => (
      <span key={`${copy}-${i}`} className={`pj-marquee-item${i % 2 ? ' is-outline' : ''}`}>
        {w}
        <i><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M12 0c1.2 7.2 4.8 10.8 12 12-7.2 1.2-10.8 4.8-12 12-1.2-7.2-4.8-10.8-12-12C7.200 10.800 10.800 7.200 12 0Z" /></svg></i>
      </span>
    ));

  return (
    <div ref={wrap} className="pj-marquee" aria-hidden="true">
      <div ref={track} className="pj-marquee-track">
        {run(0)}
        {run(1)}
      </div>
    </div>
  );
}

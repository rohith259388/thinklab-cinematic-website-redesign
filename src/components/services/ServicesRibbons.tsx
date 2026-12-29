'use client';

import { useEffect, useRef } from 'react';

/** Where each ribbon comes in: which side, and how far down (0 = under the text, 1 = level with the button). */
const FROM = [
  [-1, 0], [1, 0.12], [-1, 0.36], [1, 0.5], [-1, 0.72], [1, 0.88], [-1, 1.1],
] as const;

/** The same for any number of ribbons; `seed` gives each page its own drawing. */
function ribbons(count: number, seed: number) {
  if (count === FROM.length && !seed) return FROM.map(([side, down]) => ({ side: side as number, down: down as number }));
  return Array.from({ length: count }, (_, i) => ({ side: (i + seed) % 2 ? 1 : -1, down: (i / (count - 1)) * 1.02 + 0.05 * Math.sin(seed * 2.1 + i) }));
}

const POINTS = 60;
/** The last points run straight down as the one joined cord. */
const CORD = 9;
/** Light to deep violet, across the threads of a ribbon. */
const TONES = ['197,176,255', '160,136,246', '122,97,234', '100,75,226', '72,48,178'];

/**
 * "Every service. One team." as a picture: seven silk ribbons, one per service, sweep in from
 * both sides and join into one that ends at the button. Drawn on a canvas behind the hero.
 */
export default function ServicesRibbons({ count = FROM.length, seed = 0 }: { count?: number; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const hero = canvas.parentElement!;
    const button = hero.querySelector('.sv-open-cta > *') as HTMLElement;
    const text = hero.querySelector('.sv-open-lead') as HTMLElement;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = ribbons(count, seed);
    const turn = seed * 0.9;
    let w = 0, h = 0, endX = 0, endY = 0, topY = 0, threads = 0;
    let raf = 0, visible = true, start = 0;
    let aim = 0, sway = 0;

    const measure = () => {
      const box = hero.getBoundingClientRect();
      const b = button.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = box.width;
      h = box.height;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      endX = b.left - box.left + b.width / 2;
      endY = b.top - box.top + 3;
      topY = text.getBoundingClientRect().bottom - box.top + Math.min(70, h * 0.075);
      threads = w < 760 ? 15 : 25;
    };

    const draw = (time: number, grown: number) => {
      c.clearRect(0, 0, w, h);
      c.lineCap = 'round';
      const fall = endY - topY;
      const joinY = endY - fall * 0.24;
      const wide = Math.min(74, Math.max(30, w * 0.046)) * (from.length < 6 ? 1.18 : 1);
      const px = new Float32Array(POINTS), py = new Float32Array(POINTS), nx = new Float32Array(POINTS), ny = new Float32Array(POINTS), half = new Float32Array(POINTS);

      from.forEach(({ side, down }, i) => {
        const breathe = Math.sin(time * 0.45 + i * 1.7 + turn);
        const y0 = topY + fall * down * 0.92;
        const x0 = side < 0 ? -90 : w + 90;
        const x1 = endX + side * w * (0.2 + 0.03 * breathe);
        const y1 = y0 - fall * 0.1 + breathe * 16 + sway * side * 34;
        const x2 = endX + side * 6 + sway * 18;
        const y2 = joinY - fall * (0.62 - 0.2 * down);

        for (let p = 0; p < POINTS; p++) {
          const cord = p - (POINTS - CORD);
          if (cord >= 0) {
            px[p] = endX;
            py[p] = joinY + ((endY - joinY) * (cord + 1)) / CORD;
            nx[p] = -1;
            ny[p] = 0;
            half[p] = 11 - cord * 0.7;
            continue;
          }
          const s = p / (POINTS - CORD - 1), r = 1 - s;
          px[p] = r * r * r * x0 + 3 * r * r * s * x1 + 3 * r * s * s * x2 + s * s * s * endX;
          py[p] = r * r * r * y0 + 3 * r * r * s * y1 + 3 * r * s * s * y2 + s * s * s * joinY;
          const dx = 3 * r * r * (x1 - x0) + 6 * r * s * (x2 - x1) + 3 * s * s * (endX - x2);
          const dy = 3 * r * r * (y1 - y0) + 6 * r * s * (y2 - y1) + 3 * s * s * (joinY - y2);
          const len = Math.hypot(dx, dy) || 1;
          nx[p] = -dy / len;
          ny[p] = dx / len;
          half[p] = wide * Math.pow(r, 1.15) + 11;
        }

        const shown = Math.max(2, Math.ceil(POINTS * Math.min(1, Math.max(0, grown * 1.5 - i * 0.07))));
        if (grown * 1.5 - i * 0.07 <= 0) return;
        for (let k = 0; k < threads; k++) {
          const u = (k / (threads - 1)) * 2 - 1;
          c.beginPath();
          for (let p = 0; p < shown; p++) {
            // The threads turn as one sheet, so the ribbon folds over itself like silk.
            const off = half[p] * Math.sin(u * 1.35 + (p / POINTS) * 3.4 + time * 0.28 + i * 1.3 + turn);
            const x = px[p] + nx[p] * off, y = py[p] + ny[p] * off;
            if (p) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.strokeStyle = `rgba(${TONES[Math.min(TONES.length - 1, Math.floor((k / threads) * TONES.length))]},.62)`;
          c.lineWidth = 1.15;
          c.stroke();
        }
      });
    };

    const frame = (now: number) => {
      raf = 0;
      start ||= now;
      const t = (now - start) / 1000;
      sway += (aim - sway) * 0.04;
      draw(t, 1 - Math.pow(1 - Math.min(1, t / 2.4), 3));
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const run = () => { if (!still && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

    measure();
    if (still) draw(0, 1); else run();

    const resize = new ResizeObserver(() => { measure(); if (still || !raf) draw(4, 1); });
    // The button also moves when the font or the logos arrive.
    for (const el of hero.children) if (el !== canvas) resize.observe(el);
    resize.observe(hero);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    seen.observe(hero);
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') aim = (e.clientX / window.innerWidth) * 2 - 1; };
    hero.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      hero.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', run);
    };
  }, [count, seed]);

  return <canvas ref={ref} className="sv-ribbons" aria-hidden="true" />;
}

'use client';

import { useEffect, useRef } from 'react';

/* The edges of the silk, left to right, on a 1600 x 900 picture. Threads run between a pair of them,
   so a ribbon folds over wherever its two edges cross. */
type Edge = [number, number][];
const FAN: Edge = [[0, 218], [130, 243], [230, 320], [318, 440], [375, 515], [460, 625], [550, 682], [640, 697], [740, 684], [810, 672], [880, 674], [950, 662], [1010, 632], [1080, 568], [1145, 498], [1240, 425], [1340, 390], [1435, 382], [1520, 392], [1600, 418]];
const TOP: Edge = [[0, 475], [90, 428], [180, 414], [318, 440], [500, 515], [650, 588], [820, 636], [950, 606], [1145, 502], [1250, 472], [1385, 497], [1480, 478], [1600, 430]];
const LOW: Edge = [[0, 575], [90, 500], [205, 473], [350, 505], [500, 575], [650, 638], [800, 672], [900, 686], [980, 680], [1145, 600], [1270, 525], [1380, 497], [1480, 540], [1600, 645]];
const FAR: Edge = [[0, 575], [650, 650], [800, 668], [900, 687], [1010, 692], [1150, 662], [1300, 580], [1390, 490], [1480, 330], [1600, 145]];
/** The far sheet's other edge: it leaves the near one at a point, so the sheet has no cut end. */
const BACK: Edge = [[0, 575], [650, 650], [800, 668], [900, 684], [1000, 666], [1145, 566], [1250, 484], [1385, 494], [1480, 478], [1600, 430]];
/** Pairs of edges; how strong; where on the picture they start; which end of the pair is the deep violet one. */
const SILK = [
  { a: FAR, b: BACK, ink: 0.36, start: 800 },
  { a: FAN, b: TOP, ink: 0.56, start: 0 },
  { a: LOW, b: TOP, ink: 0.74, start: 0 },
];
const DEEP = [80, 34, 222], PALE = [170, 138, 255];
/** The picture's y of the button's lower edge: everything is placed from there. */
const BUTTON = 537;

/** The edge's height at x: a smooth curve through its points that never overshoots them. */
function curve(edge: Edge) {
  const n = edge.length, slope = edge.map(([x, y], i) => {
    if (!i || i === n - 1) { const [p, q] = i ? [edge[i - 1], edge[i]] : [edge[0], edge[1]]; return (q[1] - p[1]) / (q[0] - p[0]); }
    const [px, py] = edge[i - 1], [qx, qy] = edge[i + 1];
    return (qy - py) / (qx - px) || (y - py) / (x - px);
  });
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && edge[i + 1][0] < x) i++;
    const [x0, y0] = edge[i], [x1, y1] = edge[i + 1], w = x1 - x0, t = (x - x0) / w, u = 1 - t;
    if (x > x1) return y1 + slope[i + 1] * (x - x1);
    return u * u * (1 + 2 * t) * y0 + t * u * u * w * slope[i] + t * t * (3 - 2 * t) * y1 - t * t * u * w * slope[i + 1];
  };
}

/** Two sheets of violet silk that sweep in from both sides and cross under the headline. */
export default function ReviewsSilk() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, hero = canvas.parentElement!;
    const button = hero.querySelector('.hero-cta') as HTMLElement, logos = hero.querySelector('.sv-clients') as HTMLElement;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sheets = SILK.map((s) => ({ ...s, a: curve(s.a), b: curve(s.b) }));
    let w = 0, h = 0, sx = 1, sy = 1, base = 0, count = 0, threads = 0;
    let raf = 0, visible = true, start = 0, px = 0, near = 0, aim = 0;

    const measure = () => {
      const box = hero.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), small = box.width < 760;
      w = box.width; h = box.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The silk keeps to the space between the button and the logos.
      const foot = button.getBoundingClientRect().bottom - box.top, room = logos.getBoundingClientRect().top - box.top - foot;
      // A phone sees the middle of the picture rather than all of it squeezed.
      sx = Math.max(w / 1600, small ? 0.36 : 0.5);
      sy = small ? Math.min(0.72, room / 215) : Math.min(Math.max(h / 900, w / 1900), room / 178, w / 1000);
      base = foot + (w < h ? Math.max(0, room * 0.5 - 100 * sy) : 0) - BUTTON * sy;
      count = Math.max(56, Math.min(130, Math.round(w / 13)));
      threads = small ? 17 : 27;
    };

    const draw = (time: number, grown: number) => {
      c.clearRect(0, 0, w, h);
      c.lineWidth = w < 760 ? 0.85 : 1.1;
      // Its soft light on the paper below it.
      for (const [X, Y, r, a] of [[330, 640, 420, 0.13], [1080, 700, 400, 0.17]]) {
        const x = w / 2 + (X - 800) * sx, y = base + Y * sy, s = r * sx;
        c.save();
        c.translate(x, y);
        c.scale(1, (0.42 * sy) / sx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, s);
        g.addColorStop(0, `rgba(134,88,255,${a * grown})`);
        g.addColorStop(0.5, `rgba(140,98,255,${a * 0.42 * grown})`);
        g.addColorStop(1, 'rgba(150,110,255,0)');
        c.fillStyle = g;
        c.fillRect(-s, -s, s * 2, s * 2);
        c.restore();
      }
      sheets.forEach(({ a, b, ink, start: first }, s) => {
        const xs: number[] = [], ya: number[] = [], yb: number[] = [];
        for (let i = 0; i <= count; i++) {
          const x = (i / count) * w, X = 800 + (x - w / 2) / sx;
          if (X < first) continue;
          // Slow swells that travel along the silk, a different one for each edge, and a lift by the pointer.
          const calm = Math.min(1, Math.abs(X - 800) / 420) * 0.75 + 0.25;
          const lift = near * -16 * Math.exp(-(((x - px) / (w * 0.12)) ** 2));
          xs.push(x);
          ya.push(base + (a(X) + calm * (15 * Math.sin(X * 0.0052 - time * 0.55 + s * 1.7) + 7 * Math.sin(X * 0.011 + time * 0.38))) * sy + lift);
          yb.push(base + (b(X) + calm * (13 * Math.sin(X * 0.0047 - time * 0.47 + 2.4) + 6 * Math.sin(X * 0.0125 + time * 0.33 + 1))) * sy + lift * 0.5);
        }
        for (let t = 0; t < threads; t++) {
          const k = t / (threads - 1), rim = t === 0 || t === threads - 1;
          const [r, g, bl] = DEEP.map((d, i) => Math.round(d + (PALE[i] - d) * k ** 0.8));
          c.strokeStyle = `rgba(${r},${g},${bl},${rim ? Math.min(1, ink + 0.22) : ink})`;
          // The threads arrive one after another, so the two sides knit together in the middle.
          const reach = w * 0.52 * Math.max(0, 1 - grown * (1.75 - 0.75 * ((t * 7) % threads) / threads));
          c.beginPath();
          let down = false;
          for (let i = 0; i < xs.length; i++) {
            if (Math.abs(xs[i] - w / 2) < reach) { down = false; continue; }
            const y = ya[i] + (yb[i] - ya[i]) * k;
            if (down) c.lineTo(xs[i], y); else c.moveTo(xs[i], y);
            down = true;
          }
          c.stroke();
        }
      });
    };

    const frame = (now: number) => {
      start ||= now;
      const t = (now - start) / 1000, g = Math.min(1, t / 1.9);
      near += (aim - near) * 0.05;
      draw(t, 1 - (1 - g) ** 3);
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (still) draw(0, 1);
      else if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { px = e.clientX - hero.getBoundingClientRect().left; aim = 1; } };
    const leave = () => { aim = 0; };

    const size = new ResizeObserver(() => { measure(); run(); });
    size.observe(hero);
    size.observe(button);
    const see = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    see.observe(hero);
    document.addEventListener('visibilitychange', run);
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      see.disconnect();
      document.removeEventListener('visibilitychange', run);
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas ref={ref} className="rvw-silk" aria-hidden="true" />;
}

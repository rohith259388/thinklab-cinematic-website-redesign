'use client';

import { useEffect, useRef } from 'react';
import { REASON_SHAPES, type ReasonSet } from './reason-shapes';

/** Points along a ribbon: flowing in, making its shape, flowing out to its line. */
const IN = 36;
const MADE = 433;
const OUT = 36;
const POINTS = IN + MADE + OUT;
/** Light to deep violet across the threads of a ribbon, as in the page's opening (ServicesRibbons). */
const TONES = ['197,176,255', '160,136,246', '122,97,234', '100,75,226', '72,48,178'];
const PAPER = '#fcfcf7';
/** Steps of depth from the back of a shape to the front, each drawn a little stronger. */
const NEAR = 7;
const UNSEEN = 255;
/** Seconds to draw a shape, and to let it go. */
const DRAW = 0.95;
const FADE = 0.36;
/** How many points behind the tip a shape being drawn fades in over. */
const TIP = 46;
/** Where the ribbons cross on a phone's band: left edge to right edge, as shares of its height. */
const ACROSS = [[0.16, 0.6], [0.32, 0.22], [0.46, 0.84], [0.6, 0.4], [0.72, 0.72], [0.84, 0.9]];

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const toneOf = (q: number, threads: number) => TONES[Math.min(TONES.length - 1, Math.floor((q / threads) * TONES.length))];
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const cubic = (a: number, b: number, c: number, d: number, s: number) => {
  const r = 1 - s;
  return r * r * r * a + 3 * r * r * s * b + 3 * r * s * s * c + s * s * s * d;
};

/**
 * The opening's silk ribbons, put to work: one sheet of threads comes in from the edge of the page
 * and parts into a ribbon for each reason, which narrows into the line above that reason. The open
 * reason's ribbon makes a shape on its way there (reason-shapes.ts), and a glint runs along it.
 * When another reason opens, the old shape fades while the new one is drawn along its ribbon.
 * On narrow screens the ribbons cross a band above the list instead.
 */
export default function ReasonRibbons({ active, set }: { active: number; set: ReasonSet }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const open = useRef(active);
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    open.current = active;
    redraw.current?.();
  }, [active]);

  useEffect(() => {
    const canvas = ref.current!;
    const body = canvas.parentElement!;
    const rows = [...body.querySelectorAll<HTMLElement>('.wy-list > li')];
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const narrow = window.matchMedia('(max-width: 1000px)');
    const shapes = REASON_SHAPES[set]();
    const icons = new Map<string, Path2D>();
    /** How much of each reason's shape is drawn, and how strongly it shows. */
    const drawn: number[] = rows.map(() => 0);
    const lit: number[] = rows.map(() => 0);
    const x = new Float32Array(POINTS), y = new Float32Array(POINTS), near = new Uint8Array(POINTS);
    const a = new Float32Array(3), b = new Float32Array(3);
    let w = 0, h = 0;
    let raf = 0, visible = false, last = 0, time = 0, since = 0, aim = 0, sway = 0;
    let lines: number[] = [];

    const measure = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    /** Strokes the current thread where its depth is this step. */
    const stroke = (from: number, to: number, step: number) => {
      c.beginPath();
      let down = false;
      for (let p = from; p < to; p++) {
        if (near[p] !== step) { down = false; continue; }
        if (!down) c.moveTo(x[p ? p - 1 : p], y[p ? p - 1 : p]);
        c.lineTo(x[p], y[p]);
        down = true;
      }
      c.stroke();
    };
    /** The threads turn as one sheet, so a ribbon folds over itself like silk. */
    const turn = (i: number, u: number, s: number, twist: number, on: number) => Math.sin(u * 1.35 + s * twist + time * (0.28 + 0.3 * on) + i * 1.3);
    /** Where a ribbon starts at the edge of the page, and how wide it is there. */
    const start = (i: number) => (narrow.matches ? h * ACROSS[i % 6][0] : h * 0.5 + (i - (rows.length - 1) / 2) * h * 0.062 + sway * 26);
    const broad = () => (narrow.matches ? 14 : Math.min(60, w * 0.075));
    const finish = (i: number) => (narrow.matches ? h * ACROSS[i % 6][1] : lines[i]);
    const breath = (i: number) => Math.sin(time * 0.45 + i * 1.7);

    /** A ribbon passing by: from the edge, where all of them lie together, out to its reason's line. */
    const passing = (i: number, grown: number, strength: number) => {
      const band = narrow.matches, breathe = breath(i), wide = broad();
      const x0 = -60, x3 = band ? w + 60 : w;
      const y0 = start(i), y3 = finish(i);
      const x1 = w * (0.34 + 0.05 * breathe), x2 = w * (band ? 0.62 : 0.5);
      const y1 = y0 + (band ? h * 0.16 * (i % 2 ? 1 : -1) : (2.5 - i) * h * 0.05) + breathe * (band ? 8 : 16) + sway * 20;
      const count = 64, threads = band ? 7 : 11;
      const shown = Math.ceil(count * clamp(grown * 1.4 - i * 0.07));
      if (shown < 2) return;
      c.lineWidth = 0.85;
      for (let q = 0; q < threads; q++) {
        const u = (q / (threads - 1)) * 2 - 1, tone = toneOf(q, threads);
        // Threads of one colour are drawn in one go
        if (!q || tone !== toneOf(q - 1, threads)) c.beginPath();
        for (let p = 0; p < shown; p++) {
          const s = p / (count - 1), r = 1 - s;
          const dx = 3 * r * r * (x1 - x0) + 6 * r * s * (x2 - x1) + 3 * s * s * (x3 - x2);
          const dy = 3 * r * r * (y1 - y0) + 6 * r * s * (y3 - y1);
          const off = (turn(i, u, s, 3.4, 0) * wide * (band ? 0.35 + 0.65 * Math.abs(r - s) : Math.pow(r, 0.9))) / (Math.sqrt(dx * dx + dy * dy) || 1);
          const px = cubic(x0, x1, x2, x3, s) - dy * off, py = cubic(y0, y1, y3, y3, s) + dx * off;
          if (p) c.lineTo(px, py); else c.moveTo(px, py);
        }
        if (q === threads - 1 || tone !== toneOf(q + 1, threads)) {
          c.strokeStyle = `rgba(${tone},${(0.17 * strength).toFixed(3)})`;
          c.stroke();
        }
      }
    };

    /** The open reason's ribbon: in from the edge, round its shape, and out to its line, as far as it is drawn. */
    const making = (i: number) => {
      const shape = shapes[i];
      if (!shape) return;
      const band = narrow.matches, breathe = breath(i);
      const done = drawn[i];
      const end = (1 - (1 - done) ** 1.7) * (POINTS - 1);
      const shown = Math.min(POINTS, Math.ceil(end) + 1);
      if (shown < 2) return;
      const tip = TIP * Math.min(1, (1 - done) * 5);

      const x0 = -60, x3 = band ? w + 60 : w;
      const y0 = start(i), y3 = finish(i), wide = broad() * 1.6;
      // How large the shape is, and where its middle is
      const k = (band ? Math.min(h * 0.86, w * 0.7) : Math.min(w * 0.66, h * 0.62)) / 400;
      const cx = band ? w * 0.5 : w * 0.49;
      const cy = h * 0.5 + breathe * (band ? 3 : 7) + sway * 12;
      // A band is shallow: a ribbon turning up or down has less room to swing.
      const swing = band ? h * 0.32 : Infinity;
      const threads = band ? 13 : 19;
      const glint = still || done < 1 ? -1 : ((since * 0.3) % 1.3) * POINTS;
      const seen = lit[i];

      const ends = (u: number, s: number, next: number) => {
        shape.at(a, s, u, turn(i, u, s, shape.twist, 1), time);
        shape.at(b, next, u, turn(i, u, next, shape.twist, 1), time);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [cx + a[0] * k, cy + a[1] * k, (b[0] - a[0]) / len, (b[1] - a[1]) / len, a[2]];
      };
      for (let q = 0; q < threads; q++) {
        const u = (q / (threads - 1)) * 2 - 1;
        const [sx, sy, fx, fy, first] = ends(u, 0, 0.004);
        const [ex, ey, tx, ty, final] = ends(u, 1, 0.996);
        const before = Math.min(200, (sx - x0) * 0.6), after = (x3 - ex) * 0.5;
        const edge = y0 + turn(i, u, 0, 0, 1) * wide, exit = band ? y3 + u * 7 : y3;
        let steps = 0;
        for (let p = 0; p < shown; p++) {
          let depth: number;
          if (p < IN) {
            const t = p / IN;
            x[p] = cubic(x0, mix(x0, sx, 0.4), sx - fx * before, sx, t);
            y[p] = cubic(edge, edge, sy - fy * Math.min(before, swing), sy, t);
            depth = mix(1, first, t * t);
          } else if (p < IN + MADE) {
            const t = (p - IN) / (MADE - 1);
            shape.at(a, t, u, turn(i, u, t, shape.twist, 1), time);
            x[p] = cx + a[0] * k;
            y[p] = cy + a[1] * k;
            depth = a[2];
          } else {
            const t = (p - IN - MADE + 1) / OUT;
            x[p] = cubic(ex, ex - tx * after, x3 - after, x3, t);
            y[p] = cubic(ey, ey - ty * Math.min(after, swing), exit, exit, t);
            depth = mix(final, 1, t * (2 - t));
          }
          if (depth < 0) { near[p] = UNSEEN; continue; }
          // Towards the tip it is still faint
          if (tip > 0 && end - p < tip) depth *= Math.max(0, Math.ceil(((end - p) / tip) * 4) / 4);
          near[p] = Math.round(depth * NEAR);
          steps |= 1 << near[p];
        }
        // The tip moves on between two points
        const rest = shown - 1 - end;
        if (rest > 0) {
          x[shown - 1] = mix(x[shown - 1], x[shown - 2], rest);
          y[shown - 1] = mix(y[shown - 1], y[shown - 2], rest);
        }

        const tone = toneOf(q, threads);
        c.lineWidth = 1.1;
        for (let step = 0; step <= NEAR; step++) {
          if (!(steps & (1 << step))) continue;
          c.strokeStyle = `rgba(${tone},${((0.2 + 0.62 * (step / NEAR) ** 1.4) * seen).toFixed(3)})`;
          stroke(0, shown, step);
        }
        if (glint >= 0) {
          c.lineWidth = 1.7;
          c.strokeStyle = `rgba(84,54,220,${(0.17 * seen).toFixed(3)})`;
          for (let reach = 16; reach <= 64; reach += 16) {
            const from = Math.max(1, Math.floor(glint - reach)), to = Math.min(shown, Math.ceil(glint + reach));
            for (let step = NEAR >> 1; step <= NEAR; step++) if (steps & (1 << step)) stroke(from, to, step);
          }
        }
      }

      const there = clamp((done - 0.62) / 0.38);
      if (!there || !shape.spots) return;
      for (const spot of shape.spots(time)) {
        const px = cx + spot.x * k, py = cy + spot.y * k;
        c.globalAlpha = there * seen * (spot.show ?? 1);
        c.beginPath();
        if (spot.icon) {
          const size = 28 * k * (0.7 + 0.3 * there) * (spot.size ?? 1);
          c.arc(px, py, size, 0, TAU);
          c.fillStyle = spot.solid ? '#644be2' : PAPER;
          c.fill();
          let icon = icons.get(spot.icon);
          if (!icon) icons.set(spot.icon, (icon = new Path2D(spot.icon)));
          c.save();
          c.translate(px, py);
          c.scale((size * 1.28) / 24, (size * 1.28) / 24);
          c.translate(-12, -12);
          c.lineWidth = spot.solid ? 2.6 : 1.7;
          c.lineCap = c.lineJoin = 'round';
          c.strokeStyle = spot.solid ? PAPER : '#644be2';
          c.stroke(icon);
          c.restore();
        } else if (spot.ring) {
          c.arc(px, py, spot.ring * k, 0, TAU);
          c.lineWidth = 2;
          c.strokeStyle = '#644be2';
          c.stroke();
        } else {
          c.arc(px, py, Math.max(3.5, 6.5 * k) * (spot.size ?? 1), 0, TAU);
          c.fillStyle = spot.solid ? '#8f78f0' : PAPER;
          c.fill();
          if (spot.solid) continue;
          c.lineWidth = 2;
          c.strokeStyle = '#644be2';
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    };

    const draw = (grown: number) => {
      c.clearRect(0, 0, w, h);
      const top = canvas.getBoundingClientRect().top;
      lines = rows.map((row) => row.getBoundingClientRect().top - top);
      rows.forEach((_, i) => { if (lit[i] < 1) passing(i, grown, 1 - lit[i]); });
      // The open one last, over the one it follows
      rows.forEach((_, i) => { if (lit[i] > 0 && i !== open.current) making(i); });
      if (lit[open.current] > 0) making(open.current);
    };
    const arrived = () => 1 - Math.pow(1 - Math.min(1, time / 2.6), 3);

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      sway += (aim - sway) * (1 - Math.exp(-dt * 3));
      rows.forEach((_, i) => {
        if (i !== open.current) {
          lit[i] = Math.max(0, lit[i] - dt / FADE);
          if (!lit[i]) drawn[i] = 0;
        } else if (time > 0.3) {
          lit[i] = Math.min(1, lit[i] + dt / 0.2);
          drawn[i] = Math.min(1, drawn[i] + dt / DRAW);
        }
      });
      // The glint sets off once the shape is made.
      since = drawn[open.current] === 1 ? since + dt : 0;
      draw(arrived());
      run();
    };
    const run = () => {
      if (still || raf) return;
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const settle = () => {
      if (!still) return;
      rows.forEach((_, i) => { lit[i] = drawn[i] = i === open.current ? 1 : 0; });
      draw(1);
    };

    measure();
    settle();
    redraw.current = settle;
    const resize = new ResizeObserver(() => { measure(); if (still) settle(); else if (time) draw(arrived()); });
    resize.observe(canvas);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { rootMargin: '0px 0px -15% 0px' });
    seen.observe(canvas);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = body.getBoundingClientRect();
      aim = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
    };
    body.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(raf);
      redraw.current = undefined;
      resize.disconnect();
      seen.disconnect();
      body.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', run);
    };
  }, [set]);

  return <canvas ref={ref} className="wy-ribbons" aria-hidden="true" />;
}

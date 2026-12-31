'use client';

import { useEffect, useRef } from 'react';
import { CmsText } from '@/components/cms/Canvas';
import Bulb from './Bulb';

/** One question for each service, in the order of the Services page. */
const NEEDS: [string, string][] = [
  ['Need better', 'marketing?'],
  ['Need a', 'website?'],
  ['Need a', 'new brand?'],
  ['Need AI', 'automation?'],
  ['Need a', 'CRM?'],
  ['Need a', 'growth plan?'],
  ['Need a', 'PR event?'],
];
/** Seconds for one swing there and back. */
const PERIOD = 5.2;
const DEGREE = Math.PI / 180;
/** The longest step the physics takes, whatever the screen's own rate. */
const STEP = 1 / 240;
/** Points drawn along the rope. */
const DOTS = 30;
/** The rope's own waves over its length: swings a second, how quickly each dies away. */
const WAVES = [{ rate: 0.8, fade: 0.2 }, { rate: 1.75, fade: 0.13 }, { rate: 2.9, fade: 0.1 }];

/**
 * A bulb hangs on a rope and swings across the headline; the rope wipes it, so one side reads
 * "Let's talk." and the other asks about a service, the next one on every swing. The bulb lights up
 * as "Let's talk." comes into view, and it can be picked up, pulled about and let go.
 *
 * The bulb is a pendulum under gravity, given just enough push to keep its height. The rope is a
 * string with its own waves: it trails behind the bulb, bends as it turns and hangs slack when lifted.
 * The bulb tips a moment after the rope does.
 */
export default function ContactSwing() {
  const words = useRef<HTMLDivElement>(null);
  const hung = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = words.current!, stage = hung.current!, hero = box.parentElement!;
    const talk = box.querySelector('h1') as HTMLElement, needs = [...box.querySelectorAll<HTMLElement>('.ct-need')];
    const lines = [talk, ...needs].flatMap((el) => [...el.children] as HTMLElement[]);
    const bulb = stage.querySelector('.ct-bulb') as HTMLElement, ropes = [...stage.querySelectorAll('path[data-rope]')];
    const gap = stage.querySelector('.ct-gap') as HTMLElement; // the space between the words and the socket
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const G = (2 * Math.PI) / PERIOD;
    // Sizes: the middle of the hero, the words' box, the point the rope swings from, its length, where its bend begins.
    let mid = 0, left = 0, top = 0, pivot = 0, long = 1, from = 0, span = 1;
    // `clear` is the lean at which the rope is past the longest word; it swings a little further, to `full`.
    let clear = 0, full = 0;
    let angle = 0, speed = 0, reach = 1, pull = 0, tip = 0, tipping = 0;
    const wave = WAVES.map(() => 0), waving = WAVES.map(() => 0);
    let slack = 0, wait = 1.15, held = false, grabX = 0, grabY = 0, toX = 0, toY = 0;
    let at = 0, turned = true, raf = 0, last = 0, visible = true;

    const draw = () => {
      const r = long * reach, ex = mid + Math.sin(angle) * r, ey = pivot + Math.cos(angle) * r;
      const tan = Math.tan(angle), dots: [number, number][] = [];
      for (let i = 0; i <= DOTS; i++) {
        const k = i / DOTS, y = from + (ey - from) * k;
        const bend = wave.reduce((sum, q, n) => sum + q * Math.sin((n + 1) * Math.PI * k), 0);
        dots.push([ex + tan * (y - ey) + bend, y]);
      }
      const d = `M${dots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
      ropes.forEach((el) => el.setAttribute('d', d));
      // Below the socket the wipe goes on straight down, so it never cuts across the words.
      dots.push([ex, ey + 600]);
      const edge = dots.map(([x, y]) => `${(x - left).toFixed(1)}px ${(y - top).toFixed(1)}px`).join(',');
      const y0 = `${(from - top).toFixed(1)}px`, y1 = `${(ey + 600 - top).toFixed(1)}px`;
      talk.style.clipPath = `polygon(-100vw ${y0},${edge},-100vw ${y1})`;
      needs[at].style.clipPath = `polygon(200vw ${y0},${edge},200vw ${y1})`;
      bulb.style.transform = `translate(${ex.toFixed(2)}px, ${ey.toFixed(2)}px) rotate(${(-tip).toFixed(4)}rad)`;
      const k = Math.max(0, Math.min(1, 0.5 + angle / clear / 1.6));
      stage.style.setProperty('--lit', (k * k * (3 - 2 * k)).toFixed(3));
    };

    const measure = () => {
      const h = hero.getBoundingClientRect(), r = box.getBoundingClientRect(), css = getComputedStyle(box);
      mid = h.width / 2; left = r.left - h.left; top = r.top - h.top;
      // The tight letter-spacing pulls a line's box in from its last letter, so that much is added back.
      const wide = Math.max(...lines.map((line) => line.offsetWidth)) + 0.14 * parseFloat(css.fontSize);
      const small = h.width < 701;
      const was = clear;
      clear = (small ? 6.5 : h.width < 1001 ? 7 : 13) * DEGREE;
      full = clear * (h.width < 1001 ? 1.05 : 1.09);
      // Hung from far enough up that, at that lean, the rope just clears the longest word.
      pivot = top - (wide / 2 + (small ? 6 : Math.max(10, h.width * 0.012))) / Math.tan(clear);
      long = top + r.height + gap.offsetHeight - pivot;
      from = Math.max(pivot, -0.3 * h.height);
      span = pivot + long - from;
      // It is held at the right until it is first let go (and stays there with reduced motion).
      if (wait > 0) { angle = clear; tip = clear; }
      else if (was) angle *= clear / was;
      draw();
    };

    const next = () => {
      needs[at].removeAttribute('data-on');
      at = (at + 1) % needs.length;
      needs[at].setAttribute('data-on', '');
    };

    const step = (dt: number) => {
      const before = speed;
      if (held) {
        // The hand moves the bulb; the rope only stops it going further than its length.
        const dx = toX - mid, dy = toY - pivot;
        const goal = Math.max(-full * 1.2, Math.min(full * 1.2, Math.atan2(dx, dy)));
        const near = Math.max(1 - (0.3 * span) / long, Math.min(1, Math.hypot(dx, dy) / long));
        const move = (goal - angle) * Math.min(1, dt * 18);
        angle += move;
        speed += (move / dt - speed) * Math.min(1, dt * 30);
        reach += (near - reach) * Math.min(1, dt * 18);
        pull = 0;
      } else {
        const high = Math.hypot(angle, speed / G);
        speed += (-G * G * Math.sin(angle) + (1 - high / full) * 1.1 * speed) * dt;
        if (high < full * 0.05) speed += full * dt;
        angle += speed * dt;
        // Lifted and let go, it drops until the rope pulls tight, with a small bounce.
        pull += ((1 - reach) * 60 + (reach < 1 ? 0.35 : 0) - pull * 5) * dt;
        reach += pull * dt;
        if (reach > 1) { reach = 1; pull *= -0.22; }
      }
      // Slack rope bows out to the side away from the middle.
      const loose = Math.max(0, 1 - reach) * long;
      slack += ((angle < 0 ? -1 : 1) * 0.5 * Math.sqrt(loose * span) - slack) * Math.min(1, dt * 7);
      const pace = speed / (G * full), turn = Math.max(-1.6, Math.min(1.6, (speed - before) / dt / (G * G * full)));
      // The rope's middle trails the bulb, and its lower part whips a little as it turns back.
      const aim = [-0.04 * span * pace + slack, 0.012 * span * turn, 0.004 * span * pace];
      WAVES.forEach(({ rate, fade }, n) => {
        const w = 2 * Math.PI * rate;
        const a = Math.max(-0.12 * span, Math.min(0.12 * span + Math.abs(slack), aim[n]));
        waving[n] += ((a - wave[n]) * w * w - 2 * fade * w * waving[n]) * dt;
        wave[n] += waving[n] * dt;
      });
      // The bulb hangs in line with the end of the rope, and gets there late.
      const lean = angle + wave.reduce((sum, q, n) => sum + (q * (n + 1) * Math.PI * (n % 2 ? 1 : -1)) / span, 0);
      const w = 2 * Math.PI * 1.35;
      tipping += ((Math.max(-0.5, Math.min(0.5, lean)) - tip) * w * w - 2 * 0.2 * w * tipping) * dt;
      tip += tipping * dt;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (wait > 0 && !held) wait -= dt;
      else if (dt) {
        // Whole steps to a frame, so the movement never stutters against the screen.
        const steps = Math.ceil(dt / STEP);
        for (let i = 0; i < steps; i++) step(dt / steps);
      }
      // Right over to the right: the service words are out of sight, so change them.
      if (!turned && angle > clear) { next(); turned = true; }
      if (angle < 0) turned = false;
      draw();
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const point = (e: PointerEvent) => {
      const h = hero.getBoundingClientRect();
      toX = e.clientX - h.left - grabX;
      toY = e.clientY - h.top - grabY;
    };
    const grab = (e: PointerEvent) => {
      if (still || e.button) return;
      e.preventDefault();
      const h = hero.getBoundingClientRect(), r = long * reach;
      grabX = e.clientX - h.left - (mid + Math.sin(angle) * r);
      grabY = e.clientY - h.top - (pivot + Math.cos(angle) * r);
      held = true;
      wait = 0;
      bulb.setPointerCapture(e.pointerId);
      bulb.dataset.held = '';
      point(e);
    };
    const drag = (e: PointerEvent) => { if (held) point(e); };
    const drop = () => {
      if (!held) return;
      held = false;
      delete bulb.dataset.held;
      // It keeps the speed it was thrown with, within reason.
      const most = G * full * 1.04;
      speed = Math.max(-most, Math.min(most, speed));
    };

    measure();
    box.dataset.ready = '';
    const size = new ResizeObserver(measure);
    size.observe(hero);
    size.observe(box);
    lines.forEach((line) => size.observe(line)); // their widths change when the font arrives
    const see = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    see.observe(hero);
    document.addEventListener('visibilitychange', run);
    bulb.addEventListener('pointerdown', grab);
    bulb.addEventListener('pointermove', drag);
    bulb.addEventListener('pointerup', drop);
    bulb.addEventListener('pointercancel', drop);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      see.disconnect();
      document.removeEventListener('visibilitychange', run);
      bulb.removeEventListener('pointerdown', grab);
      bulb.removeEventListener('pointermove', drag);
      bulb.removeEventListener('pointerup', drop);
      bulb.removeEventListener('pointercancel', drop);
    };
  }, []);

  return (
    <>
      <div ref={words} className="ct-words">
        <h1>
          <span><CmsText field="hero.talk.0">Let’s</CmsText></span>{' '}
          <span><CmsText field="hero.talk.1">talk.</CmsText></span>
        </h1>
        {NEEDS.map(([a, b], i) => (
          <p key={b} className="ct-need" data-on={i === 0 ? '' : undefined} aria-hidden="true">
            <span><CmsText field={`hero.need.${i}.0`}>{a}</CmsText></span>
            <span><CmsText field={`hero.need.${i}.1`}>{b}</CmsText></span>
          </p>
        ))}
      </div>
      <div ref={hung} className="ct-drop" aria-hidden="true">
        <i className="ct-gap" />
        <svg className="ct-rope">
          <g className="ct-rope-shade"><path data-rope="" /><path data-rope="" /><path data-rope="" /></g>
          <path data-rope="" className="ct-rope-core" />
          <path data-rope="" className="ct-rope-lit" />
          <path data-rope="" className="ct-rope-twist" />
        </svg>
        <div className="ct-bulb"><i /><Bulb /></div>
      </div>
    </>
  );
}

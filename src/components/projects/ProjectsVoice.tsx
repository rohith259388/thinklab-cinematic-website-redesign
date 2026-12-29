'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, MoveHorizontal } from 'lucide-react';
import type { ProjectCard } from '@/components/home/ProjectGallery';
import { clientOf, voice } from './voice';
import { stamp } from './fitLogos';

/** How long each project speaks when nobody is touching the wave. */
const TURN = 4200;
const bell = (x: number) => Math.exp(-x * x);
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/**
 * "Work that speaks", drawn as a voice. The wave opens around one client's logo and the sound
 * rolls outward from it; then it closes over the logo and opens again on the next. Slide across
 * to hear from each of them: a tag on the wave says so, and the wave sways, until it is tried.
 */
export default function ProjectsVoice({ projects }: { projects: ProjectCard[] }) {
  const wave = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLAnchorElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  // What the tag on the wave invites: sliding at first, then, under a mouse, a click.
  const [cue, setCue] = useState<'slide' | 'open' | ''>('slide');
  // One drag or swipe: where it began, on which project, and whether it has moved.
  const pull = useRef({ x: 0, at: 0, moved: false });
  const [at, setAt] = useState(Math.floor(projects.length / 2));
  // What the drawing loop reads: `to` is where the crest is heading, as a share of the width.
  const live = useRef({ slug: projects[at]?.slug ?? '', to: 0.5, held: false, retry: 0, way: 1, tried: 0, redraw: () => {} });

  const speak = useCallback((i: number, to = (i + 0.5) / projects.length) => {
    live.current.slug = projects[i].slug;
    live.current.to = to;
    setAt(i);
    live.current.redraw();
  }, [projects]);

  useEffect(() => {
    if (!projects.length) return;
    const c = canvas.current!.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = live.current;
    let w = 0, h = 0, pitch = 8, bars: number[] = [], loudInk: CanvasGradient, quietInk = '';
    let crest = 0.5, t = 0, raf = 0, last = 0, visible = true;
    // `open` is how far the wave has parted; `since` counts from the last change of project.
    let open = 1, since = 9, shown = state.slug, heard = state.slug, gap = 0, nudge = still ? 0 : 1;

    // Each logo in deep violet, ready before its turn.
    const logos = new Map<string, HTMLCanvasElement>();
    projects.forEach((p) => {
      const client = clientOf(p.slug);
      if (!client) {
        stamp(p.image, [33, 23, 79]).then((sheet) => { logos.set(p.slug, sheet); if (still) draw(1); }, () => { /* unreadable: the name below still says who it is */ });
        return;
      }
      const img = new Image();
      img.onload = () => {
        const sheet = document.createElement('canvas');
        sheet.width = 900;
        sheet.height = Math.round((900 * client.h) / client.w);
        const ink = sheet.getContext('2d')!;
        ink.imageSmoothingQuality = 'high';
        ink.drawImage(img, 0, 0, sheet.width, sheet.height);
        ink.globalCompositeOperation = 'source-in';
        ink.fillStyle = '#21174f';
        ink.fillRect(0, 0, sheet.width, sheet.height);
        logos.set(p.slug, sheet);
        if (still) draw(1);
      };
      img.src = `/images/clients/mono/${client.id}.webp`;
    });
    /** Sized by area, so a wide logo and a tall one carry the same weight. */
    const sizeOf = (slug: string) => {
      const logo = logos.get(slug);
      if (!logo) return null;
      const ratio = logo.width / logo.height, side = Math.min(w * 0.27, h * 0.44, 172);
      const lw = Math.min(side * Math.sqrt(ratio), w * 0.52);
      return { logo, lw, lh: lw / ratio };
    };

    const measure = () => {
      if (!wave.current || !canvas.current) return; // the page was left before the fonts arrived
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = wave.current!.clientWidth;
      h = wave.current!.clientHeight;
      canvas.current!.width = Math.round(w * ratio);
      canvas.current!.height = Math.round(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.lineCap = 'round';
      c.imageSmoothingQuality = 'high';
      pitch = w < 760 ? 6 : 9;
      // Deep violet at the heart of the sound, lilac at its tips.
      loudInk = c.createLinearGradient(0, 0, 0, h);
      ([[0, '#b7a0ff'], [0.22, '#7c5ff0'], [0.4, '#4a33bd'], [0.5, '#2b1c7a'], [0.6, '#4a33bd'], [0.78, '#7c5ff0'], [1, '#b7a0ff']] as const).forEach(([at, ink]) => loudInk.addColorStop(at, ink));
      quietInk = '#c6b5fb';
      const count = Math.ceil(w / pitch) + 1;
      bars = Array.from({ length: count }, (_, i) => bars[i] ?? 0);
    };

    const line = (x: number, half: number) => {
      c.beginPath();
      c.moveTo(x, h / 2 - half);
      c.lineTo(x, h / 2 + half);
      c.stroke();
    };

    const draw = (ease: number) => {
      c.clearRect(0, 0, w, h);
      const now = sizeOf(shown);
      const part = now ? smooth(open) : 0;
      gap += ((now ? now.lw / 2 + (w < 760 ? 16 : 34) : 0) - gap) * (ease === 1 ? 1 : Math.min(1, ease * 1.4));
      // The logo and the name keep under the crest, but never leave the screen or slip under an arrow. On a phone they stay centred.
      const el = label.current;
      const edge = Math.min(w / 2, Math.max(el ? el.offsetWidth / 2 + 24 : 0, now ? now.lw / 2 + (w < 1000 ? 104 : 150) : 0));
      // Until someone tries it, the whole wave sways a little, as if being slid.
      const sway = nudge * Math.sin(t * 2.1) * Math.min(26, w * 0.03);
      const cx = (w < 760 ? w / 2 : Math.min(w - edge, Math.max(edge, crest * w))) + sway;
      if (el) el.style.transform = `translateX(${(cx - sway - w / 2).toFixed(1)}px)`;
      if (tag.current) tag.current.style.transform = `translateX(${(cx - w / 2).toFixed(1)}px)`;

      const spread = Math.max(w * 0.17, 104), thick = w < 760 ? 2.7 : 4;
      const burst = since * w * 0.62;
      const nears = bars.map((was, i) => {
        const far = Math.abs(i * pitch - cx), out = far - gap * part;
        // Parting: silent over the logo, swelling just beyond it, fading to the edges of the screen.
        const clear = 1 - part * (1 - smooth((out + 4) / 26));
        const near = bell(Math.max(0, out) / spread) * (1 - part * 0.5 * (1 - smooth(out / 70)));
        // Sound rolls outward from the logo.
        const said = 0.76 + 0.24 * Math.sin(far * 0.028 - t * 5.4) * Math.sin(far * 0.011 - t * 2.1 + 1);
        const hush = 0.05 + 0.028 * Math.sin(far * 0.021 - t * 1.7) + 0.02 * Math.sin(i * 0.31 + t * 0.6);
        const ring = 0.34 * bell((far - burst) / 90) * Math.max(0, 1 - since / 1.3) * (0.4 + voice(shown, i + 40) * 0.6);
        const want = (hush + near * voice(shown, i) * said * 0.94 + ring) * clear;
        // Bars over the logo drop away faster than the rest move.
        bars[i] = was + (want - was) * (clear < 0.6 ? Math.min(1, ease * 2.2) : ease);
        return near * clear;
      });
      // A softer echo, a moment behind and in between.
      c.lineWidth = thick * 0.55;
      c.strokeStyle = quietInk;
      for (let i = 0; i < bars.length - 1; i++) {
        const size = (bars[i] + bars[i + 1]) / 2;
        if (size < 0.02) continue;
        c.globalAlpha = 0.6;
        line((i + 0.5) * pitch, (size * h * 0.62) / 2);
      }
      c.lineWidth = thick;
      bars.forEach((size, i) => {
        if (size < 0.012) return;
        const half = Math.min(h / 2 - 3, Math.max(0.6, (size * h) / 2 - 2));
        const strong = Math.min(1, nears[i] * 1.5 + size * 0.7);
        const x = i * pitch, seen = Math.min(1, size / 0.04);
        c.globalAlpha = seen * (1 - strong * 0.6);
        c.strokeStyle = quietInk;
        line(x, half);
        c.globalAlpha = seen * strong;
        c.strokeStyle = loudInk;
        line(x, half);
      });
      if (now && open > 0.62) {
        const k = smooth((open - 0.62) / 0.38), size = 0.9 + 0.1 * k;
        c.globalAlpha = k;
        c.drawImage(now.logo, cx - (now.lw * size) / 2, h / 2 - (now.lh * size) / 2, now.lw * size, now.lh * size);
      }
      c.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.12, (now - (last || now)) / 1000);
      last = now;
      t += dt;
      since += dt;
      nudge += ((state.tried ? 0 : 1) - nudge) * (1 - Math.exp(-dt * 4));
      if (heard !== state.slug) { heard = state.slug; since = 0; }
      // Close over the old logo; once shut, take up the new one and burst open.
      if (shown !== heard) {
        open = Math.max(0, open - dt * 4.6);
        if (!open) { shown = heard; since = 0; }
      } else if (since > 0.1) open = Math.min(1, open + dt * 2.1);
      crest += (state.to - crest) * (1 - Math.exp(-dt * (state.held ? 8 : 3.4)));
      draw(1 - Math.exp(-dt * 12));
      raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!still && !raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    state.redraw = () => { if (still) { crest = state.to; shown = heard = state.slug; draw(1); } };

    measure();
    draw(1);
    run();
    const resize = new ResizeObserver(() => { measure(); draw(1); });
    resize.observe(wave.current!);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    seen.observe(wave.current!);
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', run);
    };
  }, [projects]);

  // Left alone, the projects take turns: along the wave, then back again.
  useEffect(() => {
    if (projects.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(function next() {
      const state = live.current;
      if (state.held || document.hidden) return void (state.retry = window.setTimeout(next, 900));
      if (at + state.way < 0 || at + state.way >= projects.length) state.way *= -1;
      speak(at + state.way);
    }, TURN);
    const state = live.current;
    return () => { clearTimeout(timer); clearTimeout(state.retry); };
  }, [at, projects.length, speak]);

  if (!projects.length) return null;
  const project = projects[at];

  const show = (i: number, to?: number) => {
    const next = ((i % projects.length) + projects.length) % projects.length;
    if (next === at && to === undefined) return;
    if (next !== at) live.current.tried++;
    speak(next, to);
  };
  // A mouse moves the wave by where it points; a finger drags it, one project every short pull.
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    live.current.held = true;
    if (e.pointerType === 'mouse') {
      const to = Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width));
      show(Math.floor(to * projects.length), to);
      setCue(live.current.tried > 1 ? 'open' : 'slide');
      return;
    }
    if (e.type === 'pointerdown') pull.current = { x: e.clientX, at, moved: false };
    const by = pull.current.x - e.clientX;
    if (Math.abs(by) > 10) pull.current.moved = true;
    show(pull.current.at + Math.trunc(by / 52));
    if (live.current.tried) setCue('');
  };
  const release = () => {
    live.current.held = false;
    if (live.current.tried) setCue('');
  };
  const step = (by: number) => { show(at + by); setCue(''); };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (by) { e.preventDefault(); step(by); }
    if (e.key === 'Enter') label.current?.click();
  };

  return (
    <div className="pv-voice">
      <div className="pv-stage">
        <div
          ref={wave}
          className="pv-wave"
          role="slider"
          tabIndex={0}
          aria-label="Our projects"
          aria-valuemin={1}
          aria-valuemax={projects.length}
          aria-valuenow={at + 1}
          aria-valuetext={project.title}
          onPointerMove={follow}
          onPointerDown={follow}
          onPointerLeave={release}
          onPointerUp={(e) => { if (e.pointerType !== 'mouse') release(); }}
          onPointerCancel={release}
          // A click, or a tap that was not a swipe, opens the project.
          onClick={() => { if (!pull.current.moved) label.current?.click(); pull.current.moved = false; }}
          onFocus={(e) => { if (e.target.matches(':focus-visible')) live.current.held = true; }}
          onBlur={release}
          onKeyDown={keys}
        >
          <canvas ref={canvas} aria-hidden="true" />
          <span ref={tag} className="pv-tag" data-on={cue !== ''} aria-hidden="true">
            {cue === 'open' ? <i>Click to open <ArrowUpRight size={18} /></i> : <i className="slide"><MoveHorizontal size={20} /> Slide to explore our projects</i>}
          </span>
        </div>
        <button type="button" className="pv-step" onClick={() => step(-1)} aria-label="Previous project"><ArrowLeft size={22} aria-hidden="true" /></button>
        <button type="button" className="pv-step" onClick={() => step(1)} aria-label="Next project"><ArrowRight size={22} aria-hidden="true" /></button>
      </div>
      <Link
        ref={label}
        className="pv-said"
        href={project.href}
        {...(project.archive ? { target: '_blank', rel: 'noreferrer' } : {})}
        onPointerEnter={() => { live.current.held = true; }}
        onPointerLeave={release}
      >
        <span key={project.slug}>
          <strong>{project.title} <ArrowUpRight aria-hidden="true" /></strong>
          <small>{project.tags}</small>
        </span>
      </Link>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from 'react';
import dynamic from 'next/dynamic';
import { preload } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SERVICES, CTA } from '@/lib/content';
import { ensureGsap } from '@/lib/gsap';
import { hasWebGL } from '@/components/experience/WebGLGate';
import ServiceExplorer from '@/components/ui/ServiceExplorer';
import { road } from './store';
import { STEPS, computeLayout } from './layout';

const loadRoadScene = () => import('./RoadScene');
const RoadScene = dynamic(loadRoadScene, { ssr: false });

const DESKTOP_MODEL = '/models/thinklab-man.glb';
const MOBILE_MODEL = '/models/thinklab-man-mobile.glb';

/** Seconds of scroll silence before the walk settles on the nearest service. */
const SNAP_IDLE_MS = 150;

/**
 * Thought-bubble outline for the service copy (viewBox 680 × 430): a soft
 * scalloped ellipse. The two small "thinking" dots are separate elements so
 * CSS can aim them at the character on each layout.
 */
const BUBBLE_PATH = (() => {
  const cx = 340;
  const cy = 196;
  const rx = 300;
  const ry = 160;
  const n = 11;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n];
    const r = Math.hypot(q[0] - p[0], q[1] - p[1]) * (0.6 + 0.06 * Math.sin(i * 2.3));
    d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  });
  return `${d} Z`;
})();

/**
 * Services as a road trip: the section pins while the visitor scrolls, the
 * boards slide past horizontally and the Thinklab character walks (or runs,
 * stops, points, waves) in step with the scroll.
 *
 * The boards are real HTML (indexable, accessible, crisp); only the character
 * and the road are WebGL, loaded when the section is about a screen away.
 * Reduced motion or no WebGL falls back to the ServiceExplorer.
 */
export default function ServiceRoad() {
  const [fallback, setFallback] = useState(false);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [ready, setReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [modelUrl, setModelUrl] = useState(DESKTOP_MODEL);

  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const geometry = useRef({ top: 0, scrollLen: 1 });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Deciding on the client only: the server can't know either answer.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (reduced || !hasWebGL()) {
      setFallback(true);
      return;
    }
    const url = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches ? MOBILE_MODEL : DESKTOP_MODEL;
    if (url !== DESKTOP_MODEL) setModelUrl(url);
    /* eslint-enable react-hooks/set-state-in-effect */
    // Start every download the 3D scene needs right away, in parallel, instead of one after
    // another once the section is near: the character, the Draco decoder and the scene's code.
    // (as: 'fetch' + anonymous matches how three.js requests them, so the preloads are reused.)
    preload(url, { as: 'fetch', crossOrigin: 'anonymous' });
    preload('/draco/draco_wasm_wrapper.js', { as: 'fetch', crossOrigin: 'anonymous' });
    preload('/draco/draco_decoder.wasm', { as: 'fetch', crossOrigin: 'anonymous' });
    void loadRoadScene();
  }, []);

  // Load the 3D scene about one screen before the section arrives; render only while visible.
  useEffect(() => {
    if (fallback) return;
    const el = section.current;
    if (!el) return;
    const ioNear = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          ioNear.disconnect();
        }
      },
      { rootMargin: '100% 0px' },
    );
    const ioOn = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    ioNear.observe(el);
    ioOn.observe(el);
    return () => {
      ioNear.disconnect();
      ioOn.disconnect();
    };
  }, [fallback]);

  // Scroll → track position, distance walked, active board, HUD. No React state per frame.
  useEffect(() => {
    if (fallback) return;
    const { ScrollTrigger } = ensureGsap();
    const el = section.current!;
    const st = stage.current!;
    const tr = track.current!;
    const items = Array.from(tr.children) as HTMLElement[];
    let travel = 0;
    let lastActive = -2;
    let lastCount = '';

    const measure = () => {
      const w = st.clientWidth;
      const h = st.clientHeight;
      road.layout = computeLayout(w, h);
      const p = road.layout.poster;
      const img = poster.current;
      if (img) {
        img.style.left = `${p.left}px`;
        img.style.bottom = `${p.bottom}px`;
        img.style.width = `${p.width}px`;
        img.style.height = `${p.height}px`;
        img.style.opacity = '1';
      }
      travel = items[items.length - 1].offsetLeft - items[0].offsetLeft;
      geometry.current.scrollLen = Math.max(1, el.offsetHeight - h);
      road.scrollLen = geometry.current.scrollLen;
      geometry.current.top = el.getBoundingClientRect().top + window.scrollY;
    };

    const update = (p: number) => {
      const { scrollLen } = geometry.current;
      road.progress = p;
      road.scrollPx = p * scrollLen;
      tr.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`;
      st.style.setProperty('--road-offset', `${(-p * scrollLen * 0.6).toFixed(1)}px`);

      const at = p * STEPS;
      const k = Math.round(at);
      const active = Math.abs(at - k) < 0.3 ? k : -1;
      if (active !== lastActive) {
        items.forEach((it, i) => it.classList.toggle('is-active', i === active));
        lastActive = active;
      }
      const count = String(Math.min(SERVICES.length, Math.max(1, k))).padStart(2, '0');
      if (count !== lastCount && counter.current) {
        counter.current.textContent = count;
        lastCount = count;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };

    // Each scroll gesture carries the walk to a service: once scrolling pauses, settle on the
    // next service in the direction of travel (or back to the nearest after a small nudge).
    let settled = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const snap = () => {
      if (!trigger.isActive) return;
      const at = trigger.progress * STEPS;
      const moved = at - settled;
      let target = moved > 0.1 ? Math.ceil(at - 0.02) : moved < -0.1 ? Math.floor(at + 0.02) : Math.round(at);
      target = Math.max(0, Math.min(STEPS, target));
      settled = target;
      if (Math.abs(target - at) < 0.004) return;
      const { top, scrollLen } = geometry.current;
      const y = top + (target / STEPS) * scrollLen;
      // Unhurried, even pace: about a walking speed per service; longer jumps take a little longer.
      const duration = Math.min(1.8, 0.6 + Math.abs(target - at) * 0.75);
      if (window.__lenis) window.__lenis.scrollTo(y, { duration, easing: (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t) });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    };

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        update(self.progress);
        clearTimeout(idle);
        idle = setTimeout(snap, SNAP_IDLE_MS);
      },
      onRefresh: (self) => {
        measure();
        update(self.progress);
      },
      // While the stage covers the screen the site's background organism is hidden: pause it.
      onToggle: (self) => {
        if (self.isActive) document.documentElement.dataset.road = '1';
        else delete document.documentElement.dataset.road;
      },
    });
    measure();
    update(trigger.progress);
    settled = Math.round(trigger.progress * STEPS);

    return () => {
      clearTimeout(idle);
      trigger.kill();
      delete document.documentElement.dataset.road;
      road.lookTarget = null;
      road.hover = -1;
    };
  }, [fallback]);

  const onReady = useCallback(() => setReady(true), []);
  const onSceneReady = useCallback(() => setSceneReady(true), []);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    road.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    road.pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    road.pointer.at = performance.now();
  };

  const lookAtBoard = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !stage.current) return;
    const s = stage.current.getBoundingClientRect();
    const b = e.currentTarget.getBoundingClientRect();
    road.lookTarget = {
      x: ((b.left + b.width / 2 - s.left) / s.width) * 2 - 1,
      y: -(((b.top + b.height / 2 - s.top) / s.height) * 2 - 1),
    };
  };
  const stopLooking = () => {
    road.lookTarget = null;
    road.hover = -1;
  };
  const onPointerLeaveStage = () => {
    road.pointer.at = 0;
    road.lookTarget = null;
    road.hover = -1;
  };

  // Keyboard users: tabbing into a board scrolls the page to it (instead of the
  // browser scrolling the clipped stage sideways and breaking the layout).
  const onFocus = (e: FocusEvent<HTMLOListElement>) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('.road-item');
    if (!item || !track.current || !stage.current) return;
    stage.current.scrollLeft = 0;
    const i = Array.from(track.current.children).indexOf(item);
    const { top, scrollLen } = geometry.current;
    const y = top + (i / STEPS) * scrollLen;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 0.9 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  if (fallback) return <ServiceExplorer />;

  return (
    <section ref={section} className="service-road" aria-label="Our services" style={{ '--road-steps': STEPS } as CSSProperties}>
      <div ref={stage} className={`service-road-stage${sceneReady || ready ? ' is-scene' : ''}${ready ? ' is-ready' : ''}`} onPointerMove={onPointerMove} onPointerLeave={onPointerLeaveStage}>
        <div className="service-road-css" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element -- positioned by the 3D framing maths, shown only until the model arrives */}
        <img
          ref={poster}
          className="service-road-poster"
          src="/images/services-road/character-poster.webp"
          alt=""
          aria-hidden="true"
          width={480}
          height={720}
          decoding="async"
        />
        {near && <RoadScene active={onScreen} modelUrl={modelUrl} onReady={onReady} onSceneReady={onSceneReady} />}

        <ol ref={track} className="service-road-track" onFocus={onFocus}>
          <li className="road-item road-intro">
            <p className="road-kicker">
              <span className="status-dot" /> {SERVICES.length} services · one road
            </p>
            <h2>
              Walk the road <em>with us.</em>
            </h2>
            <p className="road-hint">
              Scroll and he&apos;ll walk you through everything we do <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </p>
          </li>

          {SERVICES.map((s, i) => (
            <li
              key={s.id}
              className="road-item road-board"
              onPointerEnter={(e) => {
                lookAtBoard(e);
                if (e.pointerType === 'mouse') road.hover = i; // lights that service's street panel
              }}
              onPointerLeave={stopLooking}
            >
              <article className="road-cloud">
                <svg
                  className="road-cloud-svg"
                  viewBox="0 0 680 430"
                  aria-hidden="true"
                  focusable="false"
                >
                  <defs>
                    <linearGradient id={`cloud-fill-${s.id}`} x1="0.5" y1="0" x2="0.5" y2="1">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="80%" stopColor="#ffffff" />
                      <stop offset="100%" stopColor="#f1eeff" />
                    </linearGradient>
                  </defs>
                  <path d={BUBBLE_PATH} fill={`url(#cloud-fill-${s.id})`} />
                </svg>
                {/* The character is "thinking" this service: two small bubbles lead down toward him. */}
                <span className="road-thought-dot road-thought-dot--a" aria-hidden="true" />
                <span className="road-thought-dot road-thought-dot--b" aria-hidden="true" />
                <div className="road-cloud-content">
                  <div className="road-cloud-meta">
                    <span className="road-board-index">{s.index}</span>
                    <span className="road-cloud-tag">{s.layer}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.summary}</p>
                  <Link href={`/services/${s.id}`} className="road-board-link">
                    Explore <span className="sr-only">{s.title}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </li>
          ))}

          <li className="road-item road-cta" onPointerEnter={lookAtBoard} onPointerLeave={stopLooking}>
            <p className="road-kicker">
              <span className="status-dot" /> End of the road
            </p>
            <h3>
              The start <em>of yours.</em>
            </h3>
            <Link href="/contact" className="btn-drop sheen px-7 py-3.5 text-sm font-medium">
              {CTA.contact}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </li>
        </ol>

        <div className="service-road-hud" aria-hidden="true">
          <span className="road-count">
            <span ref={counter}>01</span> / {String(SERVICES.length).padStart(2, '0')}
          </span>
          <span className="road-bar">
            <span ref={bar} />
          </span>
          <span className="road-scroll">Scroll to walk</span>
        </div>
      </div>
    </section>
  );
}

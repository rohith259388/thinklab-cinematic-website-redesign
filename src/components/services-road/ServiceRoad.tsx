'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SERVICES, CTA } from '@/lib/content';
import ServiceExplorer from '@/components/ui/ServiceExplorer';
import { walk, walkEnabled, onGesture } from '@/components/services-walk/director';
import { chapterRange, hiddenWindow } from '@/components/services-walk/choreo';
import { useBeatChapter } from '@/components/services-walk/useBeatChapter';
import { road } from './store';
import { STEPS, computeLayout } from './layout';

const loadRoadScene = () => import('./RoadScene');
const RoadScene = dynamic(loadRoadScene, { ssr: false });

/** Intro, the services, the closing CTA. */
const BEATS = STEPS + 1;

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
 * Services as a walk through the city: the section pins while the visitor
 * scrolls and, for each service, the Thinklab character walks in from off the
 * left edge, the service's thought cloud is drawn in his wake, he points at it,
 * then walks off to the right. Only one cloud shows: it stays while he walks off
 * and fades as the next is drawn. The street moves on one block while he is off screen.
 *
 * The clouds are real HTML (indexable, accessible, crisp); the city is WebGL
 * (RoadScene) and the character is drawn by the page-wide WalkStage.
 * Reduced motion or no WebGL falls back to the ServiceExplorer.
 */
export default function ServiceRoad() {
  const [fallback, setFallback] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const stops = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // Deciding on the client only: the server can't know either answer.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!walkEnabled()) {
      setFallback(true);
      return;
    }
    setEnabled(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    void loadRoadScene();
  }, []);

  // Load the city about one screen before the section arrives; render only while visible.
  useEffect(() => {
    if (!enabled) return;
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
  }, [enabled]);

  // Keep the city's framing in step with the stage size.
  useEffect(() => {
    if (!enabled) return;
    const st = stage.current!;
    const measure = () => (road.layout = computeLayout(st.clientWidth, st.clientHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(st);
    return () => ro.disconnect();
  }, [enabled]);

  // The cloud he points at gets its "thinking" dots.
  useEffect(() => {
    if (!enabled) return;
    return onGesture((g) => {
      if (g.chapter !== 'services') return;
      track.current?.children[g.beat]?.classList.add('is-pointed');
    });
  }, [enabled]);

  const lastCount = useRef('');
  const { goTo } = useBeatChapter({
    id: 'services',
    enabled,
    beats: BEATS,
    stand: (l) => l.charScreenX / Math.max(1, l.width),
    gestures: (b) => (b === 0 || b === BEATS - 1 ? ['wave'] : ['point']),
    keep: 'replace',
    section,
    stage,
    panels: track,
    onPinned: (pinned) => {
      // While the stage covers the screen the site's background organism is hidden: pause it.
      if (pinned) document.documentElement.dataset.road = '1';
      else delete document.documentElement.dataset.road;
    },
    onFrame: (ch) => {
      road.beat = ch.a;
      road.split = chapterRange(ch, walk.layout).split;
      road.hidden = hiddenWindow(ch, walk.layout);
      // Progress map: his marker slides along 01–07; the counter follows the nearest service.
      const t = Math.min(1, Math.max(0, (ch.a - 1) / (SERVICES.length - 1)));
      marker.current?.parentElement?.style.setProperty('--fill', t.toFixed(4));
      const k = Math.min(SERVICES.length, Math.max(1, Math.round(ch.a)));
      const count = String(k).padStart(2, '0');
      if (count !== lastCount.current && counter.current) {
        counter.current.textContent = count;
        lastCount.current = count;
        stops.current?.querySelectorAll('button').forEach((b, i) => b.classList.toggle('is-here', i === k - 1));
      }
    },
  });

  const onSceneReady = useCallback(() => setSceneReady(true), []);

  const lookAtBoard = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const b = e.currentTarget.getBoundingClientRect();
    walk.lookTarget = {
      x: ((b.left + b.width / 2) / window.innerWidth) * 2 - 1,
      y: -(((b.top + b.height / 2) / window.innerHeight) * 2 - 1),
    };
  };
  const stopLooking = () => {
    walk.lookTarget = null;
    road.hover = -1;
  };

  useEffect(
    () => () => {
      walk.lookTarget = null;
      road.hover = -1;
    },
    [],
  );

  // Keyboard users: tabbing into a cloud walks the page to it.
  const onFocus = (e: FocusEvent<HTMLOListElement>) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('.road-item');
    if (!item || !track.current || !stage.current) return;
    stage.current.scrollLeft = 0;
    goTo(Array.from(track.current.children).indexOf(item), 0.9);
  };

  if (fallback) return <ServiceExplorer />;

  return (
    <section ref={section} className="service-road" aria-label="Our services" style={{ '--walk-beats': BEATS } as CSSProperties}>
      <div ref={stage} className={`service-road-stage${sceneReady ? ' is-scene' : ''}`}>
        <div className="service-road-css" aria-hidden="true" />
        {near && <RoadScene active={onScreen} onSceneReady={onSceneReady} />}

        <ol ref={track} className="service-road-track walk-panels" onFocus={onFocus}>
          <li className="road-item road-intro walk-panel is-on is-drawn">
            <div className="walk-reveal">
              <p className="road-kicker">
                <span className="status-dot" /> {SERVICES.length} services · one road
              </p>
              <h2>
                Walk the road <em>with us.</em>
              </h2>
              <p className="road-hint">
                Scroll and he&apos;ll walk you through everything we do <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </p>
            </div>
            <span className="walk-pen" aria-hidden="true" />
          </li>

          {SERVICES.map((s, i) => (
            <li
              key={s.id}
              className="road-item road-board walk-panel"
              onPointerEnter={(e) => {
                lookAtBoard(e);
                if (e.pointerType === 'mouse') road.hover = i; // lights that service's street panel
              }}
              onPointerLeave={stopLooking}
            >
              <div className="walk-reveal">
                <article className="road-cloud">
                  <svg className="road-cloud-svg" viewBox="0 0 680 430" aria-hidden="true" focusable="false">
                    <defs>
                      <linearGradient id={`cloud-fill-${s.id}`} x1="0.5" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="80%" stopColor="#ffffff" />
                        <stop offset="100%" stopColor="#f1eeff" />
                      </linearGradient>
                    </defs>
                    <path d={BUBBLE_PATH} fill={`url(#cloud-fill-${s.id})`} />
                    {/* The outline he "draws" as he walks past. */}
                    <path className="road-cloud-ink" d={BUBBLE_PATH} pathLength={1} />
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
              </div>
              <span className="walk-pen" aria-hidden="true" />
            </li>
          ))}

          <li className="road-item road-cta walk-panel" onPointerEnter={lookAtBoard} onPointerLeave={stopLooking}>
            <div className="walk-reveal">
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
            </div>
            <span className="walk-pen" aria-hidden="true" />
          </li>
        </ol>

        {/* Progress map: where he is on the road; each stop walks you there. */}
        <nav className="walk-map" aria-label="Jump to a service">
          <span className="walk-map-count" aria-hidden="true">
            <span ref={counter}>01</span> / {String(SERVICES.length).padStart(2, '0')}
          </span>
          <div className="walk-map-line">
            <ol ref={stops} className="walk-map-stops">
              {SERVICES.map((s, i) => (
                <li key={s.id}>
                  <button type="button" onClick={() => goTo(i + 1)} aria-label={`Go to ${s.title}`} data-label={s.title}>
                    {s.index}
                  </button>
                </li>
              ))}
            </ol>
            <span ref={marker} className="walk-map-marker" aria-hidden="true" />
          </div>
        </nav>

        <div className="service-road-hud" aria-hidden="true">
          <span className="road-scroll">Scroll to walk</span>
        </div>
      </div>
    </section>
  );
}

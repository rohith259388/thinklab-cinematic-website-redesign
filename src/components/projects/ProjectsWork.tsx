'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ArrowUpRight, LayoutGrid, List } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';
import { useProjectTransition } from '@/components/transition/ProjectTransition';
import { useIsoLayoutEffect } from '@/lib/useIsoLayoutEffect';
import { watchInView } from '@/lib/inview';
import { ScrollTrigger } from '@/lib/gsap';
import { dims } from '@/lib/dims';
import { isDarkLogoCard } from '@/components/transition/cardShader';
import type { WorkFilter, WorkItem } from './data';
import './projects.css';

type View = 'grid' | 'index';
type Shown = { filter: string; view: View };

const STORE = 'pj:work';
const LEAVE_MS = 380;
const pad = (n: number) => String(n).padStart(2, '0');
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A plain left click (not a new-tab / download gesture), which the card transition can own. */
const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

function scrollTo(y: number) {
  if (window.__lenis) window.__lenis.scrollTo(y, { duration: 0.9 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

/**
 * Scroll reveal driven by data-rv: "armed" (hidden, set before paint) → "in" (animating) →
 * "done" (hover effects take over). Without JS nothing is hidden. Returning from a case study
 * (html[data-pt]) everything is shown at once, so the closing card lands on a finished grid.
 */
function useReveal<T extends HTMLElement>(settleMs: number) {
  const ref = useRef<T>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.documentElement.dataset.pt || reducedMotion()) {
      el.dataset.rv = 'done';
      return;
    }
    el.dataset.rv = 'armed';
    let timer = 0;
    let stop = () => {};
    stop = watchInView(el, 6, () => {
      stop();
      el.dataset.rv = 'in';
      timer = window.setTimeout(() => {
        el.dataset.rv = 'done';
      }, settleMs);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [settleMs]);
  return ref;
}

/* ───────────────────────────── Section ───────────────────────────── */

export default function ProjectsWork({ items, filters }: { items: WorkItem[]; filters: WorkFilter[] }) {
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<View>('grid');
  const [shown, setShown] = useState<Shown>({ filter: 'all', view: 'grid' });
  const [leaving, setLeaving] = useState(false);
  const section = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const firstShown = useRef(true);

  // Restore the last filter and layout before paint, so a visitor coming back from a case
  // study finds the card they opened exactly where they left it (the closing transition
  // lands on it).
  useIsoLayoutEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null') as Partial<Shown> | null;
      if (!saved) return;
      const f = filters.some((x) => x.key === saved.filter) ? saved.filter! : 'all';
      const v: View = saved.view === 'index' ? 'index' : 'grid';
      if (f === 'all' && v === 'grid') return;
      setFilter(f);
      setView(v);
      setShown({ filter: f, view: v });
    } catch {
      /* storage blocked: start from the defaults */
    }
  }, [filters]);

  // Slide the ink pill under the active filter.
  useIsoLayoutEffect(() => {
    const place = () => {
      const row = bar.current;
      const btn = row?.querySelector<HTMLElement>(`[data-filter="${filter}"]`);
      const p = pill.current;
      if (!row || !btn || !p) return;
      p.style.width = `${btn.offsetWidth}px`;
      p.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
      // On phones the filter row scrolls sideways: keep the active one in view.
      if (row.scrollWidth > row.clientWidth) {
        row.scrollTo({ left: btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
      }
    };
    place();
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [filter]);

  // The list changed height: let every ScrollTrigger on the page re-measure.
  useEffect(() => {
    if (firstShown.current) {
      firstShown.current = false;
      return;
    }
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(raf);
  }, [shown]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (f: string, v: View) => {
    if (f === filter && v === view) return;
    setFilter(f);
    setView(v);
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ filter: f, view: v }));
    } catch {
      /* storage blocked */
    }
    window.clearTimeout(timer.current);
    if (reducedMotion()) {
      setShown({ filter: f, view: v });
      return;
    }
    // Current cards lift away, then the new set is revealed.
    setLeaving(true);
    timer.current = window.setTimeout(() => {
      const head = bar.current?.getBoundingClientRect().top ?? 0;
      if (head < 0) scrollTo(window.scrollY + head - 120);
      setShown({ filter: f, view: v });
      setLeaving(false);
    }, LEAVE_MS);
  };

  const visible = shown.filter === 'all' ? items : items.filter((i) => i.lines.includes(shown.filter));
  const activeLabel = filters.find((f) => f.key === shown.filter)?.label ?? 'All work';

  return (
    <section ref={section} id="work" className="pj-work" aria-label="Our projects">
      <div className="pj-work-head">
        <h2>
          <CmsText field="projects.work.title" split>
            <SplitWords text="Selected work," />
          </CmsText>
          <br />
          <span className="muted">
            <CmsText field="projects.work.accent" split>
              <SplitWords text="built to perform." delay={0.1} />
            </CmsText>
          </span>
        </h2>
        <p className="pj-work-intro">
          <CmsText field="projects.work.body">
            Websites, online stores, brands and campaigns for businesses in real estate, retail, food, fitness,
            education and more. Pick a service to narrow it down.
          </CmsText>
        </p>
      </div>

      <div className="pj-controls">
        <div ref={bar} className="pj-filters" role="group" aria-label="Filter projects by service">
          <span ref={pill} className="pj-filter-pill" aria-hidden="true" />
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              data-filter={f.key}
              aria-pressed={filter === f.key}
              className={`pj-filter${filter === f.key ? ' is-active' : ''}`}
              onClick={() => change(f.key, view)}
            >
              {f.label}
              <sup>{pad(f.count)}</sup>
            </button>
          ))}
        </div>

        <div className="pj-tools">
          <p className="pj-result" aria-live="polite">
            <span className="sr-only">
              {activeLabel}: {visible.length} of {items.length} projects
            </span>
            <span aria-hidden="true">
              <b>{pad(visible.length)}</b> / {pad(items.length)}
            </span>
          </p>
          <div className="pj-views" role="group" aria-label="Layout">
            <button type="button" aria-pressed={view === 'grid'} onClick={() => change(filter, 'grid')}>
              <LayoutGrid size={14} aria-hidden="true" />
              <span>Grid</span>
            </button>
            <button type="button" aria-pressed={view === 'index'} onClick={() => change(filter, 'index')}>
              <List size={14} aria-hidden="true" />
              <span>Index</span>
            </button>
          </div>
        </div>
      </div>

      <div className={`pj-stage${leaving ? ' is-leaving' : ''}`}>
        {visible.length === 0 ? (
          <p className="pj-empty">No projects here yet.</p>
        ) : shown.view === 'grid' ? (
          <WorkGrid key={`g-${shown.filter}`} items={visible} />
        ) : (
          <WorkIndex key={`i-${shown.filter}`} items={visible} />
        )}
      </div>
    </section>
  );
}

/* ───────────────────────────── Grid ───────────────────────────── */

function WorkGrid({ items }: { items: WorkItem[] }) {
  const grid = useRef<HTMLDivElement>(null);

  // The second column trails the scroll a little (parallax), from tablet width up.
  useEffect(() => {
    const g = grid.current;
    if (!g || reducedMotion()) return;
    let cols = 1;
    let raf = 0;
    let near = false;
    const measure = () => {
      cols = window.innerWidth > 700 ? getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length : 1;
    };
    const frame = () => {
      raf = 0;
      const cells = g.children as HTMLCollectionOf<HTMLElement>;
      const vh = window.innerHeight;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (cols < 2 || i % cols !== 1) {
          c.style.removeProperty('--py');
          continue;
        }
        const r = c.getBoundingClientRect();
        if (r.bottom < -300 || r.top > vh + 300) continue;
        const d = r.top + r.height / 2 - vh / 2;
        c.style.setProperty('--py', `${(d * -0.09).toFixed(1)}px`);
      }
    };
    const kick = () => {
      if (near && !raf) raf = requestAnimationFrame(frame);
    };
    const onResize = () => {
      measure();
      kick();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        kick();
      },
      { rootMargin: '300px 0px' },
    );
    measure();
    io.observe(g);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div ref={grid} className="pj-grid">
      {items.map((p, i) => (
        <WorkCard key={p.slug} p={p} i={i} />
      ))}
    </div>
  );
}

function WorkCard({ p, i }: { p: WorkItem; i: number }) {
  const pt = useProjectTransition();
  const cell = useReveal<HTMLDivElement>(1900);
  const tilt = useRef<HTMLDivElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Tilt toward the pointer, light follows it, and the "View" badge rides under it.
  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const t = tilt.current;
    const v = visual.current;
    if (e.pointerType !== 'mouse' || !t || !v) return;
    const box = e.currentTarget.getBoundingClientRect(); // the link: never tilted
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    const x = Math.min(1, Math.max(0, px / box.width));
    const y = Math.min(1, Math.max(0, py / (v.offsetHeight || 1)));
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      t.style.setProperty('--rx', `${((0.5 - y) * 9).toFixed(2)}deg`);
      t.style.setProperty('--ry', `${((x - 0.5) * 11).toFixed(2)}deg`);
      v.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      v.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      v.style.setProperty('--vx', `${px.toFixed(0)}px`);
      v.style.setProperty('--vy', `${Math.min(py, v.offsetHeight).toFixed(0)}px`);
      v.dataset.follow = '1'; // the badge has a position now: it may show
    });
  };

  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    if (visual.current) delete visual.current.dataset.follow;
    tilt.current?.style.setProperty('--rx', '0deg');
    tilt.current?.style.setProperty('--ry', '0deg');
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const v = visual.current;
    if (!pt || !v || p.archive || !plainClick(e)) return;
    e.preventDefault();
    // Straighten the card first so the morph starts from its true, untilted frame.
    cancelAnimationFrame(raf.current);
    tilt.current?.classList.add('is-flat');
    pt.open(v, { slug: p.slug, href: p.href, image: p.image, bent: false, cover: p.cover, dark: isDarkLogoCard(p.slug) });
  };

  return (
    <div ref={cell} className="pj-cell" style={{ '--k': Math.min(i, 10) } as CSSProperties}>
      <Link
        href={p.href}
        className="pj-card"
        onPointerEnter={() => {
          if (!p.archive && p.image) pt?.prefetch(p.href, p.image);
        }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={onClick}
        aria-label={`${p.title}: view project`}
      >
        <div ref={tilt} className="pj-card-tilt">
          <div
            ref={visual}
            className={`pj-card-visual${p.cover ? ' is-cover' : isDarkLogoCard(p.slug) ? ' is-dark' : ''}`}
            data-pt-card={p.slug}
            data-pt-cover={p.cover ? '1' : undefined}
            data-pt-dark={isDarkLogoCard(p.slug) ? '1' : undefined}
          >
            {p.image ? (
              p.cover ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className="pj-card-img"
                  src={p.image}
                  alt={p.alt || p.title}
                  {...dims(p.imageSize)}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className="pj-card-logo" data-pt-logo>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.alt || p.title} {...dims(p.imageSize)} loading="lazy" decoding="async" />
                </span>
              )
            ) : (
              <span className="pj-card-empty">{p.title}</span>
            )}
            <span className="pj-card-glare" aria-hidden="true" />
            <span className="pj-card-view" aria-hidden="true">
              {p.archive ? 'Visit' : 'View case'}
              <ArrowUpRight size={15} />
            </span>
          </div>
        </div>

        <div className="pj-card-meta">
          <span className="pj-card-num">{pad(i + 1)}</span>
          <div className="pj-card-main">
            <h3 className="pj-card-title">{p.title}</h3>
            <p className="pj-card-tags">{p.tags}</p>
          </div>
          {p.year && <span className="pj-card-year">{p.year}</span>}
        </div>
        {p.lineLabels.length > 0 && (
          <ul className="pj-card-lines">
            {p.lineLabels.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
      </Link>
    </div>
  );
}

/* ───────────────────────────── Index ───────────────────────────── */

type Follow = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  s: number;
  ts: number;
  r: number;
  raf: number;
  /** A real pointer position has been seen (not just a hover after the list re-mounted). */
  seen: boolean;
};

function WorkIndex({ items }: { items: WorkItem[] }) {
  const pt = useProjectTransition();
  const float = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const st = useRef<Follow>({ x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0, r: 0, raf: 0, seen: false });
  const kickRef = useRef<() => void>(() => {});

  // The floating preview chases the pointer, leans with its speed and grows in/out.
  useEffect(() => {
    const f = float.current;
    if (!f) return;
    const s = st.current;
    const still = reducedMotion();
    const frame = () => {
      s.raf = 0;
      const dx = s.tx - s.x;
      const k = still ? 1 : 0.15;
      s.x += dx * k;
      s.y += (s.ty - s.y) * k;
      s.s += (s.ts - s.s) * (still ? 1 : 0.16);
      s.r += ((still ? 0 : Math.max(-12, Math.min(12, dx * 0.07))) - s.r) * 0.14;
      f.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${s.r.toFixed(2)}deg) scale(${s.s.toFixed(3)})`;
      if (Math.abs(dx) > 0.2 || Math.abs(s.ty - s.y) > 0.2 || Math.abs(s.ts - s.s) > 0.002 || Math.abs(s.r) > 0.02) {
        s.raf = requestAnimationFrame(frame);
      }
    };
    kickRef.current = () => {
      if (!s.raf) s.raf = requestAnimationFrame(frame);
    };
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  useEffect(() => {
    const s = st.current;
    // Appearing from nothing: start at the pointer instead of flying in from the last spot.
    if (active && s.s < 0.05) {
      s.x = s.tx;
      s.y = s.ty;
    }
    // Until the pointer has moved we don't know where it is: wait rather than show at 0,0.
    s.ts = active && s.seen ? 1 : 0;
    kickRef.current();
  }, [active]);

  // The preview rides beside the pointer (never over the row being read), flipping to the
  // left side when there's no room on the right.
  const onMove = (e: PointerEvent<HTMLOListElement>) => {
    if (e.pointerType !== 'mouse') return;
    const f = float.current;
    const w = f?.offsetWidth || 320;
    const h = f?.offsetHeight || 320;
    const m = 16;
    const right = e.clientX + w * 0.62;
    const x = right + w / 2 + m <= window.innerWidth ? right : e.clientX - w * 0.62;
    const s = st.current;
    s.tx = Math.min(window.innerWidth - w / 2 - m, Math.max(w / 2 + m, x));
    s.ty = Math.min(window.innerHeight - h / 2 - m, Math.max(h / 2 + m, e.clientY));
    if (!s.seen) {
      s.seen = true;
      s.x = s.tx;
      s.y = s.ty;
      if (active) s.ts = 1;
    }
    kickRef.current();
  };

  const open = (e: MouseEvent<HTMLAnchorElement>, p: WorkItem, thumb: HTMLElement | null) => {
    if (!pt || p.archive || !plainClick(e)) return;
    const f = float.current;
    const s = st.current;
    // Open from the big floating preview when it is what the visitor is looking at.
    const fromFloat = !!f && p.cover && active === p.slug && s.s > 0.9 && getComputedStyle(f).display !== 'none';
    const el = fromFloat ? f : thumb;
    if (!el) return;
    e.preventDefault();
    if (fromFloat) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.r = 0;
      s.s = 1;
      f.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    pt.open(el, { slug: p.slug, href: p.href, image: p.image, bent: false, cover: p.cover });
  };

  return (
    <>
      <div className="pj-index-head" aria-hidden="true">
        <span>No.</span>
        <span />
        <span>Client</span>
        <span>What we did</span>
        <span>Year</span>
        <span />
      </div>
      <ol className="pj-index" onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
        {items.map((p, i) => (
          <IndexRow
            key={p.slug}
            p={p}
            i={i}
            active={active === p.slug}
            onEnter={(e) => {
              if (e.pointerType === 'mouse') setActive(p.slug);
              if (!p.archive && p.image) pt?.prefetch(p.href, p.image);
            }}
            onOpen={open}
          />
        ))}
      </ol>
      <div ref={float} className="pj-float" aria-hidden="true">
        {items.map((p) =>
          p.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={p.slug}
              src={p.image}
              alt=""
              {...dims(p.imageSize)}
              decoding="async"
              className={active === p.slug ? 'is-on' : undefined}
            />
          ) : null,
        )}
      </div>
    </>
  );
}

function IndexRow({
  p,
  i,
  active,
  onEnter,
  onOpen,
}: {
  p: WorkItem;
  i: number;
  active: boolean;
  onEnter: (e: PointerEvent<HTMLAnchorElement>) => void;
  onOpen: (e: MouseEvent<HTMLAnchorElement>, p: WorkItem, thumb: HTMLElement | null) => void;
}) {
  const row = useReveal<HTMLLIElement>(1500);
  const thumb = useRef<HTMLSpanElement>(null);

  return (
    <li
      ref={row}
      className={`pj-row${active ? ' is-active' : ''}`}
      style={{ '--k': Math.min(i, 10) } as CSSProperties}
    >
      <Link
        href={p.href}
        className="pj-row-link"
        onPointerEnter={onEnter}
        onClick={(e) => onOpen(e, p, thumb.current)}
        aria-label={`${p.title}: view project`}
      >
        <span className="pj-row-num">{pad(i + 1)}</span>
        <span
          ref={thumb}
          className={`pj-row-thumb${p.cover ? ' is-cover' : ''}`}
          data-pt-card={p.slug}
          data-pt-cover={p.cover ? '1' : undefined}
        >
          {p.image &&
            (p.cover ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={p.image} alt="" {...dims(p.imageSize)} loading="lazy" decoding="async" />
            ) : (
              <span className="pj-row-logo" data-pt-logo>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" {...dims(p.imageSize)} loading="lazy" decoding="async" />
              </span>
            ))}
        </span>
        <span className="pj-row-title">
          <span data-text={p.title}>{p.title}</span>
        </span>
        <span className="pj-row-tags">{p.tags}</span>
        <span className="pj-row-year">{p.year ?? '—'}</span>
        <span className="pj-row-arrow" aria-hidden="true">
          <ArrowUpRight size={18} />
        </span>
      </Link>
    </li>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import { CountUp } from '@/components/ui/Reveal';
import { dims } from '@/lib/dims';
import { isDarkLogoCard } from '@/components/transition/cardShader';
import type { WorkItem } from './data';
import './projects.css';

const COLS = 3;

/** Logos dealt into columns; every column gets at least four so the loop always fills the wall. */
function wallColumns(items: WorkItem[]) {
  if (!items.length) return [];
  const per = Math.max(4, Math.ceil(items.length / COLS));
  return Array.from({ length: COLS }, (_, c) =>
    Array.from({ length: per }, (_, k) => items[(c + k * COLS) % items.length]),
  );
}

/**
 * Projects hero: an oversized headline on the left and, on the right, a tilted 3D wall of
 * client logos drifting in columns. The wall leans toward the pointer and tips back as the
 * page scrolls. Transparent, so the site's living background glows through, as on Services.
 */
export default function ProjectsHero({ items }: { items: WorkItem[] }) {
  const hero = useRef<HTMLElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const columns = wallColumns(items.filter((p) => p.image));
  const sites = items.filter((p) => p.lines.includes('web') || p.lines.includes('commerce')).length;

  useEffect(() => {
    const el = hero.current;
    const pl = plane.current;
    if (!el || !pl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    // Pointer target and eased value, both -0.5..0.5 across the window.
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let lastScroll = -1;
    let raf = 0;
    let visible = true;

    const frame = () => {
      raf = 0;
      if (!visible) return;
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      const sy = window.scrollY;
      const s = Math.min(1, Math.max(0, sy / (el.offsetHeight || 1)));
      pl.style.setProperty('--rx', `${(18 - y * 7 + s * 12).toFixed(2)}deg`);
      pl.style.setProperty('--ry', `${(-16 + x * 9).toFixed(2)}deg`);
      pl.style.setProperty('--ty', `${(-s * 160).toFixed(1)}px`);
      // Keep easing until the wall has caught up with the pointer and the scroll.
      if (Math.abs(tx - x) > 0.0008 || Math.abs(ty - y) > 0.0008 || sy !== lastScroll) {
        lastScroll = sy;
        raf = requestAnimationFrame(frame);
      }
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      kick();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(el);
    window.addEventListener('scroll', kick, { passive: true });
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <section ref={hero} className="pj-hero" aria-label="Projects">
      <div className="pj-hero-top">
        <span className="micro-label">
          <span className="status-dot" />
          <CmsText field="hero.kicker">Selected work</CmsText> / THINKLAB®
        </span>
        <span className="micro-label pj-hero-place">INDIA ↔ AUSTRALIA</span>
      </div>

      <div className="pj-hero-copy">
        <h1 className="pj-hero-title">
          <span className="pj-line">
            <span>
              <CmsText field="hero.title">Projects</CmsText>
            </span>
          </span>
          <span className="pj-line pj-line--accent">
            <span>
              <CmsText field="hero.accent">with purpose.</CmsText>
            </span>
          </span>
        </h1>

        <p className="pj-hero-body">
          <CmsText field="hero.body">
            A closer look at the brands, businesses and digital experiences we help move forward.
          </CmsText>
        </p>

        <div className="pj-hero-actions">
          <Link href="/contact" className="hero-cta">
            <span className="hero-cta-spark" aria-hidden="true" />
            <span className="hero-cta-label">
              <CmsText field="hero.button">Start a Project</CmsText>
            </span>
            <span className="hero-cta-icon" aria-hidden="true">
              <ArrowUpRight size={18} />
            </span>
          </Link>
          <a href="#work" className="pj-hero-link">
            <CmsText field="hero.secondary">See the work</CmsText>
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>

        <dl className="pj-stats">
          <div style={{ animationDelay: '.55s' }}>
            <dt>Case studies</dt>
            <dd>
              <CountUp end={items.length} />
            </dd>
          </div>
          {sites > 0 && (
            <div style={{ animationDelay: '.62s' }}>
              <dt>Websites &amp; stores</dt>
              <dd>
                <CountUp end={sites} />
              </dd>
            </div>
          )}
          <div style={{ animationDelay: '.69s' }}>
            <dt>Two markets, one team</dt>
            <dd>
              IN<span className="pj-stats-sep" aria-hidden="true">↔</span>AU
            </dd>
          </div>
        </dl>
      </div>

      {columns.length > 0 && (
        <div className="pj-wall" aria-hidden="true">
          <div ref={plane} className="pj-wall-plane">
            {columns.map((col, c) => (
              <div
                key={c}
                className="pj-wall-col"
                style={{ '--dur': `${46 + c * 10}s`, '--delay': `${-c * 9}s` } as CSSProperties}
              >
                <div className="pj-wall-track">
                  {/* Three identical runs: the track loops by exactly one run (-33.333%). */}
                  {[0, 1, 2].map((run) =>
                    col.map((p, k) => (
                      <div key={`${run}-${k}`} className="pj-wall-tile">
                        <span className={p.cover ? 'is-cover' : isDarkLogoCard(p.slug) ? 'is-dark' : 'is-light'}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image}
                            alt=""
                            {...dims(p.imageSize)}
                            decoding="async"
                            fetchPriority="low"
                            draggable={false}
                          />
                        </span>
                      </div>
                    )),
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

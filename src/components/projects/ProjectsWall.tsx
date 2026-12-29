'use client';

import { useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { ProjectCard } from '@/components/home/ProjectGallery';
import { useProjectTransition } from '@/components/transition/ProjectTransition';
import { isDarkLogoCard, isProjectCover } from '@/components/transition/cardShader';
import { dims } from '@/lib/dims';
import { useIsoLayoutEffect } from '@/lib/useIsoLayoutEffect';
import { clientOf } from './voice';
import { fitLogos } from './fitLogos';

/** How many cards show before the visitor asks for the rest: three rows of two. */
const FIRST = 6;
const STORE = 'pv:all';

/**
 * The original project cards, two to a row. Each row glides up with the scroll in one slow move
 * and eases to a stop, level, all in CSS (projects-page.css).
 */
export default function ProjectsWall({ projects }: { projects: ProjectCard[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [all, setAll] = useState(false);
  const pt = useProjectTransition();

  // Coming back from a project, the list is as long as it was, so the visitor lands on the card they opened.
  useIsoLayoutEffect(() => {
    try { if (sessionStorage.getItem(STORE)) setAll(true); } catch { /* storage blocked */ }
  }, []);

  useIsoLayoutEffect(() => fitLogos(list.current!), []);

  const open = (e: MouseEvent<HTMLAnchorElement>, p: ProjectCard) => {
    if (!pt || p.archive || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    pt.open(e.currentTarget.querySelector<HTMLElement>('[data-pt-card]')!, { slug: p.slug, href: p.href, image: p.image, bent: false, cover: isProjectCover(p.image, p.slug), dark: isDarkLogoCard(p.slug) });
  };

  const more = () => {
    setAll(true);
    try { sessionStorage.setItem(STORE, '1'); } catch { /* storage blocked */ }
    // Keep the keyboard where the new cards begin.
    requestAnimationFrame(() => list.current?.children[FIRST]?.querySelector('a')?.focus({ preventScroll: true }));
  };

  return (
    <>
      <ul ref={list} className="pv-cards" data-all={all}>
        {projects.map((p) => {
          const cover = isProjectCover(p.image, p.slug), dark = isDarkLogoCard(p.slug);
          // Some logos come on a dark backdrop of their own; the card takes that colour, so no box shows.
          return (
            <li key={p.slug}>
              <Link
                href={p.href}
                {...(p.archive ? { target: '_blank', rel: 'noreferrer' } : {})}
                onPointerEnter={() => { if (!p.archive && p.image) pt?.prefetch(p.href, p.image); }}
                onClick={(e) => open(e, p)}
              >
                <span className="pv-face" data-dark={cover || dark || undefined} style={dark ? { background: clientOf(p.slug)?.bg } : undefined} data-pt-card={p.slug} data-pt-cover={cover ? '1' : undefined} data-pt-dark={dark ? '1' : undefined}>
                  {p.image ? (
                    <span className={cover ? 'pv-cover' : 'pv-logo'} data-pt-logo={cover ? undefined : ''}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- the CMS image, already sized */}
                      <img src={p.image} alt="" {...dims(p.imageSize)} loading="lazy" decoding="async" />
                    </span>
                  ) : <b aria-hidden="true">{p.title}</b>}
                </span>
                <span className="pv-foot">
                  <span>
                    <h3>{p.title}</h3>
                    <small>{p.tags}</small>
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {!all && projects.length > FIRST && (
        <button type="button" className="pv-more" onClick={more}>Show all {projects.length} projects <ChevronDown aria-hidden="true" /></button>
      )}
    </>
  );
}

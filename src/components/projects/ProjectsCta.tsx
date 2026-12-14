'use client';

import Link from 'next/link';
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import Magnetic from '@/components/ui/Magnetic';
import { SplitWords } from '@/components/ui/Reveal';
import { SecondaryButton } from '@/components/ui/SiteButton';
import ClientOrbit from '@/components/ui/ClientOrbit';
import { clientLogo } from '@/lib/landing-pages';
import type { WorkItem } from './data';
import './projects.css';

/** Editable copy on the projects page; plain copy where the page's CMS entry is something else (a case study). */
function Copy({ cms, field, split, children }: { cms: boolean; field: string; split?: boolean; children: ReactNode }) {
  return cms ? (
    <CmsText field={field} split={split}>
      {children}
    </CmsText>
  ) : (
    <>{children}</>
  );
}

/**
 * Closing call to action: a deep-violet card whose light follows the pointer, with a few of
 * the clients' logos orbiting an energy ring.
 */
export default function ProjectsCta({ items, cms = true }: { items: WorkItem[]; cms?: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = card.current;
    if (e.pointerType !== 'mouse' || !el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty('--cx', `${x.toFixed(0)}px`);
      el.style.setProperty('--cy', `${y.toFixed(0)}px`);
    });
  };

  return (
    <section className="pj-cta" aria-label="Start a project">
      <div ref={card} className="pj-cta-card" onPointerMove={onMove}>
        <span className="pj-cta-glow" aria-hidden="true" />

        <div className="pj-cta-copy">
          <span className="micro-label">
            <span className="status-dot" />
            <Copy cms={cms} field="projects.cta.kicker">Your project</Copy>
          </span>
          <h2>
            <Copy cms={cms} field="projects.cta.title" split>
              <SplitWords text="Your brand could be" />
            </Copy>
            <br />
            <span className="pj-cta-accent">
              <Copy cms={cms} field="projects.cta.accent" split>
                <SplitWords text="the next case study." delay={0.12} />
              </Copy>
            </span>
          </h2>
          <p>
            <Copy cms={cms} field="projects.cta.body">
              Tell us where you want to grow. We’ll show you how we’d get there, then build it with you.
            </Copy>
          </p>
          <div className="pj-cta-actions">
            <Magnetic strength={0.22}>
              <Link href="/contact" className="hero-cta">
                <span className="hero-cta-spark" aria-hidden="true" />
                <span className="hero-cta-label">
                  <Copy cms={cms} field="projects.cta.button">Start a Project</Copy>
                </span>
                <span className="hero-cta-icon" aria-hidden="true">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            </Magnetic>
            <SecondaryButton href="/services">
              <Copy cms={cms} field="projects.cta.secondary">Explore our services</Copy>
            </SecondaryButton>
          </div>
        </div>

        <ClientOrbit className="pj-orbit" logos={items.map((p) => clientLogo(p.slug, p.image))} />
      </div>
    </section>
  );
}

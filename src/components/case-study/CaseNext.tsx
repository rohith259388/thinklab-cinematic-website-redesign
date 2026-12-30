'use client';

import Link from 'next/link';
import { useRef, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useProjectTransition } from '@/components/transition/ProjectTransition';
import { isDarkLogoCard } from '@/components/transition/cardShader';
import type { WorkItem } from '@/components/projects/data';
import { logoMark } from '@/lib/logo-marks';
import ClientLogo from './ClientLogo';

/** The next project: its card opens straight into that page, as the cards on Projects do. */
export default function CaseNext({ next }: { next: WorkItem }) {
  const pt = useProjectTransition();
  const card = useRef<HTMLSpanElement>(null);
  const dark = isDarkLogoCard(next.slug);

  const open = (e: MouseEvent) => {
    if (!pt || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    pt.open(card.current!, { slug: next.slug, href: next.href, image: next.image, bent: false, cover: next.cover, dark });
  };

  return (
    <Link href={next.href} className="cs-next" onPointerEnter={() => pt?.prefetch(next.href, next.image)} onClick={open}>
      <span className="cs-next-copy">
        <small>Next project</small>
        <h2>{next.title}</h2>
        <i><ArrowUpRight aria-hidden="true" /></i>
      </span>
      <span ref={card} className="cs-next-card" data-pt-card={next.slug} data-pt-cover={next.cover ? '1' : undefined} data-pt-dark={dark ? '1' : undefined} style={dark ? { background: logoMark(next.image)?.bg } : undefined}>
        {next.cover ? (
          /* eslint-disable-next-line @next/next/no-img-element -- the CMS image, already sized */
          <img className="cs-next-cover" src={next.image} alt="" loading="lazy" decoding="async" />
        ) : <ClientLogo src={next.image} alt="" />}
      </span>
    </Link>
  );
}

'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';

type ServiceLink = {
  label: string;
  href: string;
};

type ServiceGroup = {
  title: string;
  /** Rendered 3D loop: /public/videos/menu/<scene>.mp4, with its first frame as <scene>.webp. Cached for 30 days: raise ?v= below when a file changes. */
  scene: string;
  items: ServiceLink[];
};

/** A moment when every scene is fully built, shown as a still when motion is turned off. */
const STILL_AT = 3.5;

const GROUPS: ServiceGroup[] = [
  {
    title: 'Systems & Strategy',
    scene: 'systems',
    items: [
      { label: 'Website Development', href: '/services/website-development' },
      { label: 'Workflow/AI Automation', href: '/services/workflow-automation' },
      { label: 'CRM Services', href: '/services/crm-services' },
      { label: 'Strategic Planning', href: '/services/strategic-planning' },
    ],
  },
  {
    title: 'Brand & Video',
    scene: 'brand',
    items: [
      { label: 'Brand Strategy', href: '/services/brand-strategy' },
      { label: 'Reels & Shorts', href: '/reels-shorts' },
      { label: 'Video Editing', href: '/video-editing' },
      { label: 'PR & Events', href: '/services/pr-events' },
    ],
  },
  {
    title: 'Digital Growth',
    scene: 'growth',
    items: [
      { label: 'Digital Marketing', href: '/services/digital-marketing' },
      { label: 'Digital Marketing Agency', href: '/digital-marketing-agency' },
      { label: 'Social Media Marketing', href: '/social-media-marketing' },
      { label: 'Social Media Agency', href: '/social-media-agency' },
      { label: 'Content Marketing', href: '/content-marketing' },
    ],
  },
];

/** The scene drifts a little away from the pointer, anywhere over its column. */
function lean(e: PointerEvent<HTMLDivElement>) {
  if (e.pointerType !== 'mouse') return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  e.currentTarget.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
}

function settle(e: PointerEvent<HTMLDivElement>) {
  e.currentTarget.style.setProperty('--px', '0');
  e.currentTarget.style.setProperty('--py', '0');
}

export default function ServicesMegaMenu({
  open,
  pathname,
  onNavigate,
}: {
  open: boolean;
  pathname: string;
  onNavigate: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // The loops are only fetched once the pointer or focus reaches the header, so pages
  // don't pay for a menu nobody opens.
  const [warm, setWarm] = useState(false);

  useEffect(() => {
    const header = panel.current?.closest('header');
    if (!header) return;
    const go = () => setWarm(true);
    header.addEventListener('pointerenter', go, { once: true });
    header.addEventListener('focusin', go, { once: true });
    return () => {
      header.removeEventListener('pointerenter', go);
      header.removeEventListener('focusin', go);
    };
  }, []);

  // Each opening plays the scenes from the start; a closed menu decodes nothing.
  useEffect(() => {
    if (!open || !warm) return;
    const videos = [...(panel.current?.querySelectorAll('video') ?? [])];
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    videos.forEach((v) => {
      v.currentTime = still ? STILL_AT : 0;
      if (!still) v.play().catch(() => {});
    });
    return () => videos.forEach((v) => v.pause());
  }, [open, warm]);

  return (
    <div ref={panel} className="bar-drop-panel dd" aria-label="Services">
      <div className="dd-shell">
        <div className="dd-core">
          {GROUPS.map((group, i) => (
            <div
              key={group.title}
              className="dd-grp"
              style={{ '--g': i } as CSSProperties}
              onPointerMove={lean}
              onPointerLeave={settle}
            >
              <div className="dd-stage" aria-hidden="true">
                <video
                  src={warm ? `/videos/menu/${group.scene}.mp4?v=2` : undefined}
                  poster={warm ? `/videos/menu/${group.scene}.webp?v=2` : undefined}
                  width={720}
                  height={450}
                  preload="auto"
                  muted
                  loop
                  playsInline
                  disablePictureInPicture
                  tabIndex={-1}
                />
              </div>
              <div className="dd-ghead">
                <span>{group.title}</span>
                <span className="dd-gn">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="dd-list">
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="dd-item"
                    aria-current={pathname === item.href ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <span className="dd-label">{item.label}</span>
                    <ArrowRight className="dd-arrow" size={14} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <Link
            className="dd-all"
            href="/services"
            aria-current={pathname === '/services' ? 'page' : undefined}
            onClick={onNavigate}
          >
            <span>View all services</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

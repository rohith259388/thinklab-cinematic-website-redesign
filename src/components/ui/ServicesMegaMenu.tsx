'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';

type ServiceLink = {
  num: string;
  label: string;
  href: string;
};

type ServiceGroup = {
  index: number;
  title: string;
  count: string;
  items: ServiceLink[];
};

const GROUPS: ServiceGroup[] = [
  {
    index: 0,
    title: 'Systems & Strategy',
    count: '04',
    items: [
      { num: '01', label: 'Website Development', href: '/services/website-development' },
      { num: '02', label: 'Workflow/AI Automation', href: '/services/workflow-automation' },
      { num: '03', label: 'CRM Services', href: '/services/crm-services' },
      { num: '04', label: 'Strategic Planning', href: '/services/strategic-planning' },
    ],
  },
  {
    index: 1,
    title: 'Brand & Video',
    count: '04',
    items: [
      { num: '05', label: 'Brand Strategy', href: '/services/brand-strategy' },
      { num: '06', label: 'Reels & Shorts', href: '/reels-shorts' },
      { num: '07', label: 'Video Editing', href: '/video-editing' },
      { num: '08', label: 'PR & Events', href: '/services/pr-events' },
    ],
  },
  {
    index: 2,
    title: 'Digital Growth',
    count: '05',
    items: [
      { num: '09', label: 'Digital Marketing', href: '/services/digital-marketing' },
      { num: '10', label: 'Digital Marketing Agency', href: '/digital-marketing-agency' },
      { num: '11', label: 'Social Media Marketing', href: '/social-media-marketing' },
      { num: '12', label: 'Social Media Agency', href: '/social-media-agency' },
      { num: '13', label: 'Content Marketing', href: '/content-marketing' },
    ],
  },
];

function d(delay: string): CSSProperties {
  return { '--d': delay } as CSSProperties;
}

function SystemsArt() {
  return (
    <svg className="dd-gfx" viewBox="0 0 260 112" aria-hidden="true">
      <rect className="dd-win dd-shadowed dd-pop" x="8" y="10" width="148" height="92" rx="12" />
      <rect className="dd-sheen dd-pop" x="8" y="10" width="148" height="92" rx="12" />
      <rect className="dd-rim2 dd-pop" x="8.5" y="10.5" width="147" height="91" rx="11.5" />
      <circle className="dd-f2 dd-pop" cx="20" cy="20" r="2.5" />
      <circle className="dd-f1 dd-pop" cx="29" cy="20" r="2.5" />
      <circle className="dd-f1 dd-pop" cx="38" cy="20" r="2.5" />
      <rect className="dd-f1 dd-pop" x="50" y="16" width="34" height="8" rx="4" />
      <rect className="dd-line-h dd-pop" x="8" y="29" width="148" height="1" />
      <rect className="dd-ac dd-grow" x="28" y="38" width="30" height="5" rx="2.5" style={d('0.05s')} />
      <rect className="dd-f2 dd-grow" x="62" y="38" width="46" height="5" rx="2.5" style={d('0.1s')} />
      <rect className="dd-f3 dd-grow" x="38" y="49" width="52" height="5" rx="2.5" style={d('0.15s')} />
      <rect className="dd-ac dd-grow" x="94" y="49" width="24" height="5" rx="2.5" style={d('0.2s')} />
      <rect className="dd-f2 dd-grow" x="38" y="60" width="36" height="5" rx="2.5" style={d('0.25s')} />
      <rect className="dd-f3 dd-grow" x="78" y="60" width="40" height="5" rx="2.5" style={d('0.3s')} />
      <rect className="dd-ac dd-grow" x="28" y="71" width="26" height="5" rx="2.5" style={d('0.35s')} />
      <rect className="dd-f2 dd-grow" x="58" y="71" width="56" height="5" rx="2.5" style={d('0.4s')} />
      <rect className="dd-ac dd-caret" x="28" y="83" width="3" height="10" rx="1.5" />
      <rect className="dd-f1 dd-pop" x="16" y="38" width="4" height="5" rx="1.5" />
      <rect className="dd-f1 dd-pop" x="16" y="49" width="4" height="5" rx="1.5" />
      <rect className="dd-f1 dd-pop" x="16" y="60" width="4" height="5" rx="1.5" />
      <rect className="dd-f1 dd-pop" x="16" y="71" width="4" height="5" rx="1.5" />

      <rect className="dd-win dd-shadowed dd-pop" x="170" y="8" width="80" height="96" rx="16" style={d('.12s')} />
      <rect className="dd-sheen dd-pop" x="170" y="8" width="80" height="96" rx="16" style={d('.12s')} />
      <rect className="dd-rim2 dd-pop" x="170.5" y="8.5" width="79" height="95" rx="15.5" style={d('.12s')} />
      <rect className="dd-f1 dd-pop" x="199" y="13" width="22" height="4" rx="2" style={d('.2s')} />
      <rect className="dd-photo dd-pop" x="178" y="24" width="64" height="32" rx="9" style={d('.25s')} />
      <circle className="dd-pop" cx="230" cy="34" r="4" fill="#fcfcf7" fillOpacity=".85" style={d('.3s')} />
      <path className="dd-pop" d="M178 56 L196 40 L208 50 L222 36 L242 56Z" fill="#180a40" fillOpacity=".35" style={d('.3s')} />
      <rect className="dd-f2 dd-grow" x="178" y="63" width="64" height="5" rx="2.5" style={d('0.4s')} />
      <rect className="dd-f1 dd-grow" x="178" y="72" width="42" height="5" rx="2.5" style={d('0.45s')} />
      <rect className="dd-ac dd-grow" x="178" y="83" width="64" height="13" rx="6.5" style={d('0.5s')} />
      <circle className="dd-orb-badge dd-pop" cx="156" cy="24" r="14" style={d('.35s')} />
      <path className="dd-glyph dd-pop" d="M151 20 l-4 4 l4 4 M161 20 l4 4 l-4 4 M158.6 18 l-3.2 12" style={d('.4s')} />
    </svg>
  );
}

function BrandVideoArt() {
  return (
    <svg className="dd-gfx" viewBox="0 0 260 112" aria-hidden="true">
      <rect className="dd-win dd-shadowed dd-pop" x="8" y="12" width="96" height="88" rx="14" />
      <rect className="dd-sheen dd-pop" x="8" y="12" width="96" height="88" rx="14" />
      <rect className="dd-rim2 dd-pop" x="8.5" y="12.5" width="95" height="87" rx="13.5" />
      <circle className="dd-orb dd-pop" cx="38" cy="40" r="13" style={d('.1s')} />
      <rect className="dd-f2 dd-pop" x="64" y="24" width="30" height="30" rx="9" style={d('.15s')} />
      <rect className="dd-sel dd-pop" x="21" y="23" width="34" height="34" style={d('.25s')} />
      <rect className="dd-anchor dd-pop" x="18.5" y="20.5" width="5" height="5" rx="1" style={d('.3s')} />
      <rect className="dd-anchor dd-pop" x="52.5" y="20.5" width="5" height="5" rx="1" style={d('.3s')} />
      <rect className="dd-anchor dd-pop" x="18.5" y="54.5" width="5" height="5" rx="1" style={d('.3s')} />
      <rect className="dd-anchor dd-pop" x="52.5" y="54.5" width="5" height="5" rx="1" style={d('.3s')} />
      <path className="dd-ln" d="M16 88 L34 68" />
      <path className="dd-ln" d="M94 74 L74 92" />
      <path className="dd-acs dd-draw" pathLength={1} d="M16 88 C 34 68, 74 96, 94 74" style={d('.35s')} />
      <rect className="dd-anchor dd-pop" x="13.5" y="85.5" width="5" height="5" rx="1" style={d('.5s')} />
      <rect className="dd-anchor dd-pop" x="91.5" y="71.5" width="5" height="5" rx="1" style={d('.55s')} />
      <g transform="translate(66 46)">
        <path className="dd-cursor dd-pop" d="M0 0 L0 19 L5 14.5 L9 22 L12.5 20.5 L8.5 13 L15 12.5 Z" style={d('.45s')} />
      </g>

      <rect className="dd-win dd-shadowed dd-pop" x="116" y="12" width="136" height="60" rx="14" style={d('.1s')} />
      <rect className="dd-sheen dd-pop" x="116" y="12" width="136" height="60" rx="14" style={d('.1s')} />
      <rect className="dd-rim2 dd-pop" x="116.5" y="12.5" width="135" height="59" rx="13.5" style={d('.1s')} />
      <rect className="dd-photo dd-pop" x="121" y="17" width="126" height="50" rx="10" style={d('.2s')} />
      <path className="dd-pop" d="M121 67 L150 44 L168 58 L196 36 L247 67Z" fill="#180a40" fillOpacity=".35" style={d('.25s')} />
      <circle className="dd-pop" cx="184" cy="42" r="13" fill="#fcfcf7" fillOpacity=".94" style={d('.35s')} />
      <path className="dd-ac dd-pop" d="M180 35.5 L180 48.5 L191 42 Z" style={d('.4s')} />

      <rect className="dd-win dd-shadowed dd-pop" x="116" y="80" width="136" height="22" rx="10" style={d('.25s')} />
      <rect className="dd-sheen dd-pop" x="116" y="80" width="136" height="22" rx="10" style={d('.25s')} />
      <rect className="dd-rim2 dd-pop" x="116.5" y="80.5" width="135" height="21" rx="9.5" style={d('.25s')} />
      <rect className="dd-ac dd-grow" x="122" y="85" width="30" height="12" rx="4" style={d('0.35s')} />
      <rect className="dd-f3 dd-grow" x="156" y="85" width="22" height="12" rx="4" style={d('0.4s')} />
      <rect className="dd-f2 dd-grow" x="182" y="85" width="40" height="12" rx="4" style={d('0.45s')} />
      <rect className="dd-f1 dd-grow" x="226" y="85" width="20" height="12" rx="4" style={d('0.5s')} />
      <rect className="dd-pop" x="179" y="78" width="2.4" height="26" rx="1.2" fill="#c5b0ff" style={d('.55s')} />
    </svg>
  );
}

function GrowthMarketingArt() {
  return (
    <svg className="dd-gfx" viewBox="0 0 260 112" aria-hidden="true">
      <rect className="dd-win dd-shadowed dd-pop" x="8" y="10" width="150" height="92" rx="14" />
      <rect className="dd-sheen dd-pop" x="8" y="10" width="150" height="92" rx="14" />
      <rect className="dd-rim2 dd-pop" x="8.5" y="10.5" width="149" height="91" rx="13.5" />
      <path className="dd-grid dd-pop" d="M20 38 H146 M20 56 H146 M20 74 H146" />
      <rect className="dd-f2 dd-rise" x="22" y="76" width="10" height="14" rx="4" style={d('0.05s')} />
      <rect className="dd-f2 dd-rise" x="40" y="66" width="10" height="24" rx="4" style={d('0.11s')} />
      <rect className="dd-f2 dd-rise" x="58" y="70" width="10" height="20" rx="4" style={d('0.17s')} />
      <rect className="dd-f2 dd-rise" x="76" y="56" width="10" height="34" rx="4" style={d('0.23s')} />
      <rect className="dd-f2 dd-rise" x="94" y="46" width="10" height="44" rx="4" style={d('0.29s')} />
      <rect className="dd-bar-hi dd-rise" x="112" y="32" width="10" height="58" rx="4" style={d('0.35s')} />
      <path className="dd-area dd-pop" d="M26 70 C 50 62, 62 66, 88 50 S 124 34, 134 26 L134 90 L26 90 Z" style={d('.3s')} />
      <path className="dd-acs dd-draw" pathLength={1} d="M26 70 C 50 62, 62 66, 88 50 S 124 34, 134 26" style={d('.3s')} />
      <circle className="dd-halo dd-pop" cx="134" cy="26" r="8" style={d('.6s')} />
      <circle className="dd-dot dd-pop" cx="134" cy="26" r="3.5" style={d('.65s')} />

      <circle className="dd-lens-fill dd-pop" cx="206" cy="50" r="27" style={d('.15s')} />
      <circle className="dd-lens dd-pop" cx="206" cy="50" r="27" style={d('.15s')} />
      <path className="dd-lens-h dd-pop" d="M226 71 L244 90" style={d('.2s')} />
      <rect className="dd-ac dd-rise" x="193" y="52" width="7" height="14" rx="3.5" style={d('.45s')} />
      <rect className="dd-ac dd-rise" x="204" y="42" width="7" height="24" rx="3.5" style={d('.5s')} />
      <rect className="dd-ac dd-rise" x="215" y="32" width="7" height="34" rx="3.5" style={d('.55s')} />
      <circle className="dd-orb-badge dd-pop" cx="168" cy="24" r="13" style={d('.5s')} />
      <path className="dd-glyph dd-pop" d="M168 30 V19 M163 24 l5 -5 l5 5" style={d('.55s')} />
    </svg>
  );
}

const ARTWORKS = [SystemsArt, BrandVideoArt, GrowthMarketingArt];

export default function ServicesMegaMenu({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div className="bar-drop-panel dd" aria-label="Services">
      <div className="dd-shell">
        <div className="dd-core">
          {GROUPS.map((group) => {
            const Art = ARTWORKS[group.index]!;
            return (
              <div
                key={group.title}
                className="dd-grp"
                style={{ '--g': group.index } as CSSProperties}
              >
                <div className="dd-art">
                  <Art />
                </div>
                <div className="dd-ghead">
                  <span>{group.title}</span>
                  <span className="dd-gn">{group.count}</span>
                </div>
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="dd-item"
                    aria-current={pathname === item.href ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <span className="dd-num">{item.num}</span>
                    <span className="dd-label">{item.label}</span>
                  </Link>
                ))}
              </div>
            );
          })}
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

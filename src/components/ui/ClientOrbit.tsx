import type { CSSProperties } from 'react';
import type { ClientLogo } from '@/lib/landing-pages';
import './client-orbit.css';

/**
 * Client logos riding a ring around a glowing core (Projects and service page closers).
 * Every mark is shown whole: logos are fitted inside their tile, never cropped to fill it.
 */
export default function ClientOrbit({
  logos,
  tone = 'dark',
  className = '',
}: {
  logos: ClientLogo[];
  /** Surface it sits on: the violet card ('dark') or the lavender band ('light'). */
  tone?: 'dark' | 'light';
  className?: string;
}) {
  // A client can have two case studies sharing one logo: it rides the ring once.
  const tiles = logos.filter((l, i) => l.logo && logos.findIndex((o) => o.logo === l.logo) === i).slice(0, 6);

  return (
    <div className={`orbit orbit--${tone} ${className}`} aria-hidden="true">
      <span className="orbit-ring" />
      <span className="orbit-ring orbit-ring--inner" />
      <span className="orbit-ring orbit-ring--glow" />
      <span className="orbit-core" />
      <div className="orbit-spin">
        {tiles.map((l, k) => (
          <span key={l.logo} className="orbit-item" style={{ '--a': `${(360 / tiles.length) * k}deg` } as CSSProperties}>
            <span className={`${l.dark || l.cover ? 'is-dark' : ''} ${l.badge ? 'is-badge' : ''} ${l.cover ? 'is-cover' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.logo} alt="" loading="lazy" decoding="async" />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

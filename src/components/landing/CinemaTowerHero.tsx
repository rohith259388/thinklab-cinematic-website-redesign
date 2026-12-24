'use client';

import { useState, type CSSProperties, type PointerEvent } from 'react';
import { Pause, Play } from 'lucide-react';
import { Btn } from './ui';

export type CinemaTile =
  | { kind: 'photo'; src: string; alt: string; label: string; aspect?: 'tall' | 'wide' | 'square' }
  | { kind: 'poster'; text: string; tone: 'violet' | 'cream' | 'ink'; tag?: string };

export interface CinemaTowerHeroProps {
  title: string;
  accent?: string;
  lead: string;
  cta: string;
  ctaHref?: string;
  leftColumn: CinemaTile[];
  rightColumn: CinemaTile[];
  cms?: boolean;
}

function Tile({ tile, lcp, dup }: { tile: CinemaTile; lcp?: boolean; dup?: boolean }) {
  if (tile.kind === 'poster') {
    return (
      <figure className={`ctow-tile ctow-poster ctow-tone-${tile.tone}`}>
        {tile.tag && <span className="ctow-poster-tag">{tile.tag}</span>}
        <p>{tile.text}</p>
      </figure>
    );
  }
  return (
    <figure className={`ctow-tile ctow-aspect-${tile.aspect ?? 'tall'}`}>
      <img
        src={tile.src}
        alt={dup ? '' : tile.alt}
        draggable={false}
        decoding="async"
        fetchPriority={lcp ? 'high' : dup ? 'low' : undefined}
        loading={dup ? 'lazy' : undefined}
      />
      <span className="ctow-tile-scrim" aria-hidden="true" />
      <figcaption className="ctow-tile-label">{tile.label}</figcaption>
    </figure>
  );
}

/**
 * Spatial 3D dual-column cinema tower hero for the Brand & Video category:
 * Brand Strategy, PR & Events, Reels & Shorts, and Video Editing.
 * Two counter-scrolling vertical columns float in tilted perspective across the
 * right side of the frame and drift gently into darkness behind the display headline.
 */
export default function CinemaTowerHero({
  title,
  accent,
  lead,
  cta,
  ctaHref = '/contact',
  leftColumn,
  rightColumn,
  cms = false,
}: CinemaTowerHeroProps) {
  const [paused, setPaused] = useState(false);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--cx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty('--cy', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  const onLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--cx', '0');
    e.currentTarget.style.setProperty('--cy', '0');
  };

  const titleLen = `${title}${accent ? ` ${accent}` : ''}`.length;

  return (
    <section
      className="ctow-hero"
      aria-label={accent ? `${title} ${accent}` : title}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="ctow-glow" aria-hidden="true" />

      {/* Background soaring tilted 3D counter-scrolling cinema tower */}
      <div className="ctow-tower-wrap" data-paused={paused ? 'true' : undefined}>
        <div className="ctow-tower">
          <div className="ctow-col ctow-col-up" style={{ '--ctow-dur': '34s' } as CSSProperties}>
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className={`ctow-track${copy === 1 ? ' ctow-dup' : ''}`}
                aria-hidden={copy === 1 ? true : undefined}
              >
                {leftColumn.map((tile, i) => (
                  <Tile key={`${copy}-l-${i}`} tile={tile} lcp={copy === 0 && i === 0} dup={copy === 1} />
                ))}
              </div>
            ))}
          </div>

          <div className="ctow-col ctow-col-down" style={{ '--ctow-dur': '38s' } as CSSProperties}>
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className={`ctow-track${copy === 1 ? ' ctow-dup' : ''}`}
                aria-hidden={copy === 1 ? true : undefined}
              >
                {rightColumn.map((tile, i) => (
                  <Tile key={`${copy}-r-${i}`} tile={tile} dup={copy === 1} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Velvety directional fade so display headline always pops cleanly */}
      <div className="ctow-scrim" aria-hidden="true" />

      {/* Foreground editorial copy */}
      <div className="ctow-copy">
        <h1
          data-cms-entry={cms ? 'title' : undefined}
          className={`ctow-title${titleLen > 24 ? ' ctow-title-long' : ''}`}
        >
          {title}
          {accent && (
            <>
              <br />
              <span>{accent}</span>
            </>
          )}
        </h1>

        <p data-cms-entry={cms ? 'summary' : undefined} className="ctow-lead">
          {lead}
        </p>

        <div className="ctow-actions">
          <Btn href={ctaHref} className="w-fit">
            {cta}
          </Btn>
          <button
            type="button"
            className="ctow-toggle"
            aria-label={paused ? 'Play gallery motion' : 'Pause gallery motion'}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

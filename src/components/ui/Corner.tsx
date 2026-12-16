/**
 * Pen-doodle corner flourish, drawn for a top-left corner and mirrored into place by CSS. The
 * strokes draw themselves when an ancestor gets .is-drawn.
 */
export default function Corner({ className = '' }: { className?: string }) {
  return (
    <svg className={`tb-corner ${className}`} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path pathLength={1} d="M8 94C6 58 10 35 23 23S58 6 94 8" />
      <path pathLength={1} d="M42 12C50 29 74 33 78 21C80 12 68 11 67 19" />
      <path pathLength={1} d="M12 42C29 50 33 74 21 78C12 80 11 68 19 67" />
      <path pathLength={1} d="M23 23C37 28 47 38 47 49C46 58 36 56 38 49" />
      <g className="tb-corner-dots">
        <circle cx="90" cy="18" r="1.8" />
        <circle cx="18" cy="90" r="1.8" />
        <circle cx="55" cy="38" r="1.4" />
        <circle cx="35" cy="64" r="1.4" />
        <path d="M60 51Q60 60 69 60Q60 60 60 69Q60 60 51 60Q60 60 60 51Z" />
      </g>
    </svg>
  );
}

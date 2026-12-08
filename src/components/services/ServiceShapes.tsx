/**
 * One quiet, animated lavender shape per service, in the homepage's flower
 * language (lavender #a898c0 on paper, ink accents).
 */
export default function ServiceShape({ id }: { id: string }) {
  switch (id) {
    case 'digital-marketing':
      // Six-petal flower: attention radiating outward.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape srv-spin">
          {[0, 30, 60, 90, 120, 150].map((r) => (
            <ellipse key={r} cx="100" cy="100" rx="84" ry="24" transform={`rotate(${r} 100 100)`} />
          ))}
        </svg>
      );
    case 'website-development':
      // Stacked browser windows.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape srv-float">
          <rect x="22" y="28" width="120" height="88" rx="10" className="srv-soft" />
          <rect x="44" y="54" width="120" height="88" rx="10" className="srv-mid" />
          <rect x="66" y="80" width="120" height="88" rx="10" />
          <circle cx="80" cy="93" r="3.5" className="srv-ink" />
          <circle cx="92" cy="93" r="3.5" className="srv-ink" />
          <circle cx="104" cy="93" r="3.5" className="srv-ink" />
          <rect x="80" y="112" width="70" height="7" rx="3.5" className="srv-paper" />
          <rect x="80" y="126" width="48" height="7" rx="3.5" className="srv-paper" />
        </svg>
      );
    case 'brand-strategy':
      // Concentric rings around a solid core: a recognisable centre.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape srv-spin-slow">
          <circle cx="100" cy="100" r="86" className="srv-ring" strokeDasharray="4 8" />
          <circle cx="100" cy="100" r="64" className="srv-soft" />
          <circle cx="100" cy="100" r="42" className="srv-mid" />
          <circle cx="100" cy="100" r="20" />
          <circle cx="100" cy="14" r="5" className="srv-ink" />
        </svg>
      );
    case 'workflow-automation':
      // A connected grid of nodes; signals pulse through it.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape">
          <path d="M40 40 H160 M40 100 H160 M40 160 H160 M40 40 V160 M100 40 V160 M160 40 V160" className="srv-line" />
          {[40, 100, 160].flatMap((y, r) =>
            [40, 100, 160].map((x, c) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={x === 100 && y === 100 ? 16 : 10}
                className={x === 100 && y === 100 ? 'srv-ink' : 'srv-pulse'}
                style={{ animationDelay: `${(r + c) * 0.25}s` }}
              />
            )),
          )}
        </svg>
      );
    case 'crm-services':
      // Overlapping circles: every relationship in one place.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape srv-float">
          <circle cx="78" cy="82" r="50" className="srv-soft" />
          <circle cx="122" cy="82" r="50" className="srv-mid" />
          <circle cx="100" cy="122" r="50" />
          <circle cx="100" cy="96" r="8" className="srv-ink" />
        </svg>
      );
    case 'strategic-planning':
      // A rising roadmap with milestones.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape">
          <path d="M24 168 C 60 160, 64 118, 96 112 S 140 70, 176 34" className="srv-path" />
          {[
            [24, 168],
            [96, 112],
            [138, 74],
            [176, 34],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 3 ? 13 : 9} className={i === 3 ? 'srv-ink' : ''} />
          ))}
        </svg>
      );
    default:
      // PR & Events: a starburst, a moment people gather around.
      return (
        <svg viewBox="0 0 200 200" className="srv-shape srv-spin-slow">
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="96" y="12" width="8" height="56" rx="4" transform={`rotate(${i * 30} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="28" className="srv-ink" />
        </svg>
      );
  }
}

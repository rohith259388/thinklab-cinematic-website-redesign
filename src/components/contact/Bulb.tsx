/** A clear glass bulb in its socket, hung from the top. `.ct-lit` is its light: faded in and out by ContactSwing through --lit. */
export default function Bulb() {
  const glass = 'M71 92C71 124 20 140 20 194A80 80 0 0 0 180 194C180 140 129 124 129 92Z';
  const coil = 'M74 178q3.2-11 6.5 0t6.5 0 6.5 0 6.5 0 6.5 0 6.5 0 6.5 0 6.5 0';
  return (
    <svg viewBox="0 0 200 280" aria-hidden="true">
      <defs>
        {/* Clear in the middle, denser where the glass turns away at its rim */}
        <radialGradient id="ct-glass" cx="100" cy="190" r="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".66" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".88" stopColor="#a9a8a2" stopOpacity=".2" />
          <stop offset="1" stopColor="#4d4c48" stopOpacity=".46" />
        </radialGradient>
        <radialGradient id="ct-light" cx="100" cy="180" r="86" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset=".24" stopColor="#ffeec2" stopOpacity=".95" />
          <stop offset=".62" stopColor="#ffd98a" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffc861" stopOpacity=".16" />
        </radialGradient>
        <linearGradient id="ct-socket" x1="0" x2="1">
          <stop offset="0" stopColor="#0e0e0d" />
          <stop offset=".28" stopColor="#5a5955" />
          <stop offset=".42" stopColor="#292826" />
          <stop offset="1" stopColor="#0b0b0a" />
        </linearGradient>
        <linearGradient id="ct-metal" x1="0" x2="1">
          <stop offset="0" stopColor="#77756f" />
          <stop offset=".26" stopColor="#fffefa" />
          <stop offset=".5" stopColor="#b3b1a9" />
          <stop offset=".8" stopColor="#55534e" />
          <stop offset="1" stopColor="#8f8d86" />
        </linearGradient>
        <linearGradient id="ct-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d8b85" />
          <stop offset=".5" stopColor="#55534e" />
          <stop offset="1" stopColor="#2f2e2b" />
        </linearGradient>
        <linearGradient id="ct-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity=".35" />
        </linearGradient>
        <filter id="ct-soft" x="0" y="60" width="200" height="220" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="ct-fine" x="0" y="60" width="200" height="220" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="1.3" /></filter>
        <clipPath id="ct-inside"><path d={glass} /></clipPath>
      </defs>

      <path d={glass} fill="url(#ct-glass)" />
      <g clipPath="url(#ct-inside)">
        <path className="ct-lit" d={glass} fill="url(#ct-light)" />
        {/* Stem, wires and filament */}
        <path d="M90 88h20l-5 46q-5 7-10 0Z" fill="#fff" fillOpacity=".5" stroke="#7a7871" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M96 130 74 178M104 130l22 48M100 134v36" fill="none" stroke="#4a4843" strokeWidth="1.8" strokeLinecap="round" />
        <path d={coil} fill="none" stroke="#5b4a36" strokeWidth="2.8" strokeLinecap="round" />
        <g className="ct-lit" fill="none" strokeLinecap="round">
          <path d={coil} stroke="#ff9f1f" strokeWidth="11" opacity=".75" filter="url(#ct-soft)" />
          <path d={coil} stroke="#fff8e4" strokeWidth="3.6" />
        </g>
        {/* The thickness of the glass: a dark edge with a bright line just inside it */}
        <path d={glass} fill="none" stroke="#3b3a36" strokeWidth="9" opacity=".3" filter="url(#ct-soft)" />
        <path d="M27 196a73 73 0 0 0 146 0" fill="none" stroke="#fff" strokeWidth="2.6" opacity=".85" filter="url(#ct-fine)" />
        {/* Reflections: a window on the left, a strip on the right, light caught at the bottom */}
        <path d="M36 190c0-28 16-45 35-58 5-3 11 3 6 9-14 15-20 28-20 48 0 10-21 11-21 1Z" fill="url(#ct-shine)" />
        <path d="M41 214q4 15 15 26" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M158 160q16 38-10 74" fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" opacity=".9" filter="url(#ct-fine)" />
        <path d="M121 108q4 16 20 28" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
        <ellipse cx="104" cy="262" rx="38" ry="6" fill="#fff" opacity=".8" filter="url(#ct-fine)" />
        <circle cx="131" cy="152" r="4" fill="#fff" />
      </g>
      <path d={glass} fill="none" stroke="url(#ct-rim)" strokeWidth="1.8" />

      {/* Socket and its metal collar */}
      <rect x="92" y="0" width="16" height="16" rx="5" fill="url(#ct-metal)" />
      <path d="M78 12h44q9 0 10 10l4 46H64l4-46q1-10 10-10Z" fill="url(#ct-socket)" />
      <rect x="61" y="66" width="78" height="13" rx="5" fill="url(#ct-metal)" />
      <rect x="67" y="79" width="66" height="8" rx="4" fill="url(#ct-socket)" />
      <rect x="69" y="87" width="62" height="8" rx="4" fill="url(#ct-metal)" />
    </svg>
  );
}

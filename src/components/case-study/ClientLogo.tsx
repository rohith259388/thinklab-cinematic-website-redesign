import type { CSSProperties } from 'react';
import { logoMark, markShape } from '@/lib/logo-marks';

/** A client's logo as large as its box allows, without the empty space around it in its file. */
export default function ClientLogo({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  const mark = logoMark(src);
  const [l, t, r, b] = mark?.box ?? [0, 0, 1, 1];
  const load = eager ? ({ loading: 'eager', fetchPriority: 'high' } as const) : ({ loading: 'lazy' } as const);
  return (
    <span className="cs-logo" data-whole={!mark || undefined} style={mark && ({ '--shape': markShape(mark) } as CSSProperties)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the CMS image, already sized */}
      <img
        src={src}
        alt={alt}
        width={mark?.w}
        height={mark?.h}
        decoding="async"
        {...load}
        data-pt-logo=""
        style={mark && { width: `${100 / (r - l)}%`, height: `${100 / (b - t)}%`, left: `${(-100 * l) / (r - l)}%`, top: `${(-100 * t) / (b - t)}%` }}
      />
    </span>
  );
}

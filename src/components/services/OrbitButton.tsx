import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

/**
 * The homepage's round button: words turning around a lilac disc.
 * Without `href` it is only the drawing, for use inside a card that is already a link.
 */
export default function OrbitButton({ id, text, label, href }: { id: string; text: string; label?: string; href?: string }) {
  const art = (
    <>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><path id={`sx-orb-${id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
        <text>
          <textPath href={`#sx-orb-${id}`} textLength="287" lengthAdjust="spacingAndGlyphs">{`${text} · ${text} ·`}</textPath>
        </text>
      </svg>
      <i aria-hidden="true"><ArrowUpRight size={24} /></i>
    </>
  );
  return href
    ? <Link href={href} className="sx-orb" aria-label={label ?? text}>{art}</Link>
    : <span className="sx-orb" aria-hidden="true">{art}</span>;
}

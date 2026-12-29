'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { watchInView } from '@/lib/inview';
import { CLIENTS } from './clients';

/**
 * Measured results, not targets: the figures are the ones on each published case study,
 * so change them there and here together.
 */
const RESULTS = [
  // The live address; the bundled copy of this project has an older one.
  { client: 'clarins', href: '/projects/clarins-australia-seo-ads', value: 78, label: 'Organic growth', also: 'With a 38% rise in conversion velocity.' },
  { client: 'hreemkarpapers', href: '/projects/hreemkarpapers', value: 70, label: 'More business enquiries', also: 'With 52% more product page visits.' },
  { client: 'impactgrad', href: '/projects/impactgrad', value: 87, label: 'More website engagement', also: 'With 50% more traffic.' },
].map((r) => ({ ...r, logo: CLIENTS.find((c) => c.id === r.client)! }));

/** The home page's big silk figures on their staircase (.hx-steps), here for client results. */
export default function ServicesResults() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stops = [...list.current!.children].map((row, i) => {
      const el = row as HTMLElement;
      const figure = el.querySelector('.hx-step-num > span')!;
      const set = (p: number) => {
        figure.textContent = String(Math.round(RESULTS[i].value * p));
      };
      let raf = 0;
      let played = false;
      set(0);
      const stop = watchInView(el, 22, () => {
        if (played) return;
        played = true;
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / 1700));
          set(1 - (1 - t) ** 4);
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      });
      return () => { stop(); cancelAnimationFrame(raf); set(1); };
    });
    return () => stops.forEach((stop) => stop());
  }, []);

  return (
    <ul ref={list} className="hx-steps sv-results">
      {RESULTS.map((r) => (
        <li key={r.client} className="hx-step">
          <Link href={r.href} aria-label={`${r.logo.name}: ${r.value}% ${r.label.toLowerCase()}. ${r.also} Read the case study`}>
            <span className="hx-step-num"><span>{r.value}</span>%</span>
            <h3>{r.label}</h3>
            <p>{r.also}</p>
            <span className="sv-result-foot">
              {/* eslint-disable-next-line @next/next/no-img-element -- small, already-optimised logo */}
              <img src={`/images/clients/mono/${r.client}.webp`} alt="" width={r.logo.w} height={r.logo.h} style={{ '--w': Math.sqrt(r.logo.w / r.logo.h).toFixed(3) } as CSSProperties} loading="lazy" decoding="async" />
              <i><ArrowUpRight size={20} /></i>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

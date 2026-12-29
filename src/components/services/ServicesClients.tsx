import type { CSSProperties } from 'react';
import Link from 'next/link';
import { CmsText } from '@/components/cms/Canvas';
import { CLIENTS } from './clients';

/** Every client's logo in one ink on no background, in one sliding row.
    Each is sized to the same area, so wide and tall ones carry equal weight.
    `work` shows only those clients, each linked to its case study. */
export default function ServicesClients({ work }: { work?: { id: string; href: string }[] }) {
  const own = (work ?? []).flatMap((w) => {
    const client = CLIENTS.find((c) => c.id === w.id);
    return client ? [{ ...client, href: w.href }] : [];
  });
  const list: ((typeof CLIENTS)[number] & { href?: string })[] = own.length ? own : CLIENTS;
  // The row loops by sliding one copy of itself, so a copy has to outrun the screen.
  const row = [...list];
  while (row.length < 12) row.push(...list);

  return (
    <div className="sv-clients">
      <p><CmsText field="hero.brands.label">Brands we’ve worked with</CmsText></p>
      <div className="sv-rows">
        <div className="sv-row" style={{ '--n': row.length } as CSSProperties}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {row.map((c, i) => {
                const again = copy === 1 || i >= list.length;
                // eslint-disable-next-line @next/next/no-img-element -- small, already-optimised logo
                const logo = <img src={`/images/clients/mono/${c.id}.webp`} alt={again ? '' : c.name} width={c.w} height={c.h} decoding="async" />;
                return (
                  <li key={i} aria-hidden={again || undefined} style={{ '--w': Math.sqrt(c.w / c.h).toFixed(3) } as CSSProperties}>
                    {c.href ? <Link href={c.href} tabIndex={again ? -1 : undefined}>{logo}</Link> : logo}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

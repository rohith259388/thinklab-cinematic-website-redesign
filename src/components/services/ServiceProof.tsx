'use client';

import { useState } from 'react';
import Link from 'next/link';
import { TESTIMONIALS } from '@/lib/content';
import { CountUp, SplitWords } from '@/components/ui/Reveal';
import { CLIENTS } from './clients';
import OrbitButton from './OrbitButton';

/**
 * Case studies with measured results (not targets or projections). The figures are the ones
 * on each published case study: change them there and here together.
 */
const CASES = [
  // The live address; the bundled copy of this project has an older one.
  { logo: 'clarins', href: '/projects/clarins-australia-seo-ads', value: 78, label: 'organic growth', also: 'and 38% more conversions from SEO and Google Ads' },
  { logo: 'hreemkarpapers', href: '/projects/hreemkarpapers', value: 70, label: 'more business enquiries', also: 'and 52% more product page visits from a new website' },
  { logo: 'impactgrad', href: '/projects/impactgrad', value: 87, label: 'more website engagement', also: 'and 50% more traffic after a website redesign' },
];

const VOICES = [
  { logo: 'clarins', company: 'Clarins' },
  { logo: 'solarplus', company: 'SolarPlus' },
  { logo: 'local-valuers', company: 'Local Valuers' },
  { logo: 'ray-white', company: 'Ray White' },
].map((v) => ({ ...v, t: TESTIMONIALS.find((t) => t.company === v.company)! }));

function Logo({ id }: { id: string }) {
  const c = CLIENTS.find((x) => x.id === id)!;
  return (
    <img
      src={`/images/clients/${id}.webp`}
      alt={c.name}
      width={c.w}
      height={c.h}
      data-tone={id === 'ray-white' ? 'yellow' : undefined}
      loading="lazy"
    />
  );
}

/** Real clients: what changed for them, and what they said. */
export default function ServiceProof() {
  const [voice, setVoice] = useState(0);
  const { t } = VOICES[voice];
  return (
    <section className="sx-proof" aria-label="Client results and reviews">
      <header>
        <h2><SplitWords text="Real clients. Real results." /></h2>
        <OrbitButton id="projects" text="VIEW PROJECTS" label="View all projects" href="/projects" />
      </header>

      <ul className="sx-cases">
        {CASES.map((c) => (
          <li key={c.logo}>
            <Link href={c.href}>
              <em><Logo id={c.logo} /></em>
              <strong><CountUp end={c.value} suffix="%" /></strong>
              <span><b>{c.label}</b> {c.also}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="sx-voices">
        <figure key={voice} aria-live="polite">
          <blockquote>“{t.quote}”</blockquote>
          <figcaption>{t.name}, {t.role}, {t.company}</figcaption>
        </figure>
        <div role="group" aria-label="Choose a client review">
          {VOICES.map((v, i) => (
            <button key={v.logo} type="button" aria-pressed={i === voice} onClick={() => setVoice(i)}>
              <Logo id={v.logo} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

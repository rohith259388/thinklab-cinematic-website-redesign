import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { PrimaryButton } from '@/components/ui/SiteButton';
import PersonImage from '@/components/ui/PersonImage';

const PEOPLE = {
  duo: { src: '/images/people/duo-680.webp', srcSet: '/images/people/duo-680.webp 680w, /images/people/duo-1346.webp 1346w', width: 1346, height: 1466 },
  solo: { src: '/images/people/spokesperson.webp', srcSet: undefined, width: 579, height: 1000 },
};

/** The "Growth session" card (GrowCtaCard) as a full-width banner. Use at most once on a page. */
export default function GrowBanner({
  title,
  text,
  button,
  href = '/contact',
  person = 'duo',
  className = '',
}: {
  title: ReactNode;
  text: ReactNode;
  button: ReactNode;
  href?: string;
  person?: keyof typeof PEOPLE;
  className?: string;
}) {
  return (
    <section className={`grow-banner ${className}`} data-person={person} aria-label="Book a growth session">
      <div className="grow-banner-copy">
        <span className="grow-banner-kicker">Growth session <Sparkles size={14} aria-hidden="true" /></span>
        <h2>{title}</h2>
        <p>{text}</p>
        <PrimaryButton href={href}>{button}</PrimaryButton>
        <small><span>Strategy &amp; Scale</span><span>Direct with Founders</span></small>
      </div>
      <PersonImage {...PEOPLE[person]} sizes="(max-width: 700px) 80vw, 46vw" loading="lazy" decoding="async" />
    </section>
  );
}

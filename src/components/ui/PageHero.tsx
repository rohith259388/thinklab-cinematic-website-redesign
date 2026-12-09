import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CmsText } from '@/components/cms/Canvas';
import type { PageKey } from '@/lib/motion';
import { Reveal, SplitWords, EnergyLine } from './Reveal';

export default function PageHero({ page, kicker, title, accent, body, aside, children }: {
  page: PageKey;
  kicker: string;
  title: string;
  accent?: string;
  body?: string;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="inner-hero" data-page={page}>
      {aside ? (
        <div className="hero-grid">
          <div className="hero-main">
            <Reveal y={14}><span className="micro-label"><span className="status-dot" /><CmsText field="hero.kicker">{kicker}</CmsText> / THINKLAB®</span></Reveal>
            <h1><CmsText field="hero.title" split><SplitWords text={title} /></CmsText>{accent && <><br /><span><CmsText field="hero.accent" split><SplitWords text={accent} delay={0.12} /></CmsText></span></>}</h1>
            {body && <Reveal y={22} delay={0.25} className="inner-hero-body"><CmsText field="hero.body">{body}</CmsText></Reveal>}
            {children}
          </div>
          <div className="hero-aside">
            <Reveal delay={0.2}>{aside}</Reveal>
          </div>
        </div>
      ) : (
        <>
          <Reveal y={14}><span className="micro-label"><span className="status-dot" /><CmsText field="hero.kicker">{kicker}</CmsText> / THINKLAB®</span></Reveal>
          <h1><CmsText field="hero.title" split><SplitWords text={title} /></CmsText>{accent && <><br /><span><CmsText field="hero.accent" split><SplitWords text={accent} delay={0.12} /></CmsText></span></>}</h1>
          {body && <Reveal y={22} delay={0.25} className="inner-hero-body"><CmsText field="hero.body">{body}</CmsText></Reveal>}
          {children}
        </>
      )}
      <EnergyLine className="mt-14 md:mt-20" />
    </header>
  );
}

/** The site's hero button (as on the homepage), linking to the contact page; pass as PageHero children. */
export function HeroContact({ label = 'Contact Us' }: { label?: string }) {
  return (
    <Reveal y={22} delay={0.35} className="inner-hero-actions">
      <Link href="/contact" className="hero-cta">
        <span className="hero-cta-spark" aria-hidden="true" />
        <span className="hero-cta-label">
          <CmsText field="hero.button">{label}</CmsText>
        </span>
        <span className="hero-cta-icon" aria-hidden="true">
          <ArrowUpRight size={18} />
        </span>
      </Link>
    </Reveal>
  );
}

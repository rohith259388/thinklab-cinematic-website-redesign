import Link from 'next/link';
import { CmsText } from '@/components/cms/Canvas';
import { PrimaryButton } from '@/components/ui/SiteButton';
import { SERVICES } from '@/lib/content';

/** Opening in the style of the site's "Growth session" card: words on the left, people on the right. */
export default function ServicesHero() {
  return (
    <section className="sx-hero" aria-label="Services" data-occlude>
      <div className="sx-hero-text">
        <h1>
          <CmsText field="services.hero.title">Everything your business needs to <em>grow.</em></CmsText>
        </h1>
        <p>
          <CmsText field="services.hero.body">
            Seven services, one team. We plan it, build it and bring in the customers.
          </CmsText>
        </p>
        <PrimaryButton href="#plan">
          <CmsText field="services.hero.cta">Get Your Growth Plan</CmsText>
        </PrimaryButton>
      </div>

      <img
        src="/images/people/duo-680.webp"
        srcSet="/images/people/duo-680.webp 680w, /images/people/duo-1346.webp 1346w"
        sizes="(max-width: 700px) 100vw, 50vw"
        alt="Two smiling colleagues in blazers, one holding a laptop"
        width={1346}
        height={1466}
        fetchPriority="high"
      />

      <nav aria-label="All services">
        {SERVICES.map((s) => (
          <Link key={s.id} href={`/services/${s.id}`}>{s.title.replace('Workflow/AI', 'Workflow & AI')}</Link>
        ))}
      </nav>
    </section>
  );
}

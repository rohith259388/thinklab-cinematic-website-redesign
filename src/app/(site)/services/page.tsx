import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { HOME_FAQS, WHY_CHOOSE } from '@/lib/content';
import StageSetter from '@/components/experience/StageSetter';
import ServicesHero from '@/components/services/ServicesHero';
import ServicesStatement from '@/components/services/ServicesStatement';
import ServicesGallery from '@/components/services/ServicesGallery';
import ServiceMatcher from '@/components/services/ServiceMatcher';
import ProcessStack from '@/components/services/ProcessStack';
import Accordion from '@/components/ui/Accordion';
import { Reveal, SplitWords } from '@/components/ui/Reveal';
import { CmsText } from '@/components/cms/Canvas';
import { pageMetadata } from '@/lib/seo';

const defaultMetadata: Metadata = pageMetadata({
  title: 'SEO, Web & Digital Marketing Services',
  description:
    'Digital marketing, website development, brand strategy, workflow and AI automation, CRM services and strategic planning from one Thinklab team.',
  path: '/services',
});
export async function generateMetadata():Promise<Metadata>{const {page}=await siteContent("/services");return {...defaultMetadata,...(page?.seoTitle?{title:page.seoTitle}:{}),...(page?.seoDescription?{description:page.seoDescription}:{}),...(page?.canonical?{alternates:{canonical:page.canonical}}:{})};}

export default function ServicesPage() {
  return <CmsPage path="/services">{(
    <>
      <StageSetter page="services" />

      {/* Hero: transparent over the site's living background, like the homepage. */}
      <ServicesHero />

      {/* Paper panel, in the homepage's studio theme. */}
      <div className="studio-content srv-page">
        <ServicesStatement />

        <ServicesGallery />

        <ServiceMatcher />

        <ProcessStack />

        {/* Why choose us: big editorial rows with a lavender sweep on hover. */}
        <section className="srv-why section-pad" aria-label="Why choose us">
          <div className="section-heading">
            <h2>
              <CmsText field="services.why.title" split><SplitWords text="Why brands" /></CmsText>
              <br />
              <span className="muted">
                <CmsText field="services.why.accent" split><SplitWords text="stay with us." /></CmsText>
              </span>
            </h2>
            <p>
              <CmsText field="services.why.body">Six reasons clients keep building with us, year after year.</CmsText>
            </p>
          </div>
          <ul className="srv-why-list">
            {WHY_CHOOSE.map((w, i) => (
              <li key={w.title}>
                <Reveal y={20}>
                  <div className="srv-why-row">
                    <h3>
                      <CmsText field={`services.why.${i}.title`}>{w.title}</CmsText>
                    </h3>
                    <p>
                      <CmsText field={`services.why.${i}.desc`}>{w.description}</CmsText>
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ, exactly as on the homepage. */}
        <section className="faq-section section-pad" aria-label="Frequently asked questions">
          <div>
            <h2>
              <CmsText field="services.faq.title">Questions,</CmsText>
              <br />
              <span className="muted"><CmsText field="services.faq.accent">answered.</CmsText></span>
            </h2>
            <Link href="/contact" className="text-link">
              <CmsText field="services.faq.cta">Have another one?</CmsText> <ArrowUpRight size={17} />
            </Link>
          </div>
          <Accordion items={HOME_FAQS} />
        </section>
      </div>

    </>
  )}</CmsPage>;
}

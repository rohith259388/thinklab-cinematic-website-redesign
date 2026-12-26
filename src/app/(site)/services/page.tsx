import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import { HOME_FAQS } from '@/lib/content';
import StageSetter from '@/components/experience/StageSetter';
import ServicesHero from '@/components/services/ServicesHero';
import ServicesGallery from '@/components/services/ServicesGallery';
import ServiceMatcher from '@/components/services/ServiceMatcher';
import ProcessStack from '@/components/services/ProcessStack';
import WhyBento from '@/components/services/WhyBento';
import Accordion from '@/components/ui/Accordion';
import { CmsText } from '@/components/cms/Canvas';
import { SecondaryButton } from '@/components/ui/SiteButton';
import { pageMetadata } from '@/lib/seo';

const defaultMetadata: Metadata = pageMetadata({
  title: 'SEO, Web & Digital Marketing Services',
  description:
    'Digital marketing, websites, brand strategy, workflow and AI automation, CRM services and strategic planning from one Thinklab Digital Solutions team.',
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
        <ServicesGallery />

        <ServiceMatcher />

        <ProcessStack />

        <WhyBento />

        {/* FAQ, exactly as on the homepage. */}
        <section className="faq-section section-pad" aria-label="Frequently asked questions">
          <div>
            <h2>
              <CmsText field="services.faq.title">Questions,</CmsText>
              <br />
              <span className="muted"><CmsText field="services.faq.accent">answered.</CmsText></span>
            </h2>
            <SecondaryButton href="/contact">
              <CmsText field="services.faq.cta">Have another one?</CmsText>
            </SecondaryButton>
          </div>
          <Accordion items={HOME_FAQS} />
        </section>
      </div>

    </>
  )}</CmsPage>;
}

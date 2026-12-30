import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import { Mail, Phone } from 'lucide-react';
import { BRAND, HOME_FAQS } from '@/lib/content';
import StageSetter from '@/components/experience/StageSetter';
import ContactBook from '@/components/home/ContactBook';
import BookTestimonials from '@/components/home/BookTestimonials';
import ServicesClients from '@/components/services/ServicesClients';
import ServicesRibbons from '@/components/services/ServicesRibbons';
import ServicesResults from '@/components/services/ServicesResults';
import ServicesShow from '@/components/services/ServicesShow';
import Accordion from '@/components/ui/Accordion';
import GrowBanner from '@/components/ui/GrowBanner';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { pageMetadata } from '@/lib/seo';
import '@/components/home/home-sections.css';
import '@/components/home/contact-book.css';
import '@/components/services/services.css';

const defaultMetadata: Metadata = pageMetadata({
  title: 'SEO, Web & Digital Marketing Services',
  description:
    'Digital marketing, websites, brand strategy, workflow and AI automation, CRM services and strategic planning from one Thinklab Digital Solutions team.',
  path: '/services',
});
export async function generateMetadata():Promise<Metadata>{const {page}=await siteContent("/services");return {...defaultMetadata,...(page?.seoTitle?{title:page.seoTitle}:{}),...(page?.seoDescription?{description:page.seoDescription}:{}),...(page?.canonical?{alternates:{canonical:page.canonical}}:{})};}

/** The home page's design from "Great work." down: paper, large type and silk light (.hx),
    with this page's own compositions (.sv). */
export default function ServicesPage() {
  return (
    <CmsPage path="/services">
      <StageSetter page="services" />

      <div className="studio-content home-ink hx sv">
        {/* 1. OPENING — seven ribbons, one per service, join into one that ends at the button */}
        <header className="sv-open section-pad">
          <ServicesRibbons />
          <h1>
            <span><CmsText field="services.hero.line1" split><SplitWords text="Our services" /></CmsText></span>{' '}
            <span className="sv-accent"><CmsText field="services.hero.line2" split><SplitWords text="change everything." /></CmsText></span>
          </h1>
          <p className="sv-open-lead">
            <CmsText field="services.open.body">Everything your business needs to grow online, planned and built together.</CmsText>
          </p>
          <div className="sv-open-cta">
            <PrimaryButton href="#contact"><CmsText field="services.hero.cta">Get Your Growth Plan</CmsText></PrimaryButton>
          </div>
          <ServicesClients />
        </header>

        {/* 2. SERVICES — one at a time; the heading's last word follows */}
        <ServicesShow />

        {/* 3. RESULTS — the home page's big figures, here showing what changed for three clients */}
        <section className="sv-great section-pad">
          <header className="hx-process-intro">
            <h2>
              <CmsText field="services.results.title" split><SplitWords text="Real clients." /></CmsText>
              <br />
              <span className="muted"><CmsText field="services.results.accent" split><SplitWords text="Real results." /></CmsText></span>
            </h2>
            <div>
              <p>
                <CmsText field="services.results.body">What changed for our clients after we worked together. Open any one for the full story.</CmsText>
              </p>
              <div className="hx-ctas">
                <PrimaryButton href="#contact"><CmsText field="services.process.cta">Start Your Project</CmsText></PrimaryButton>
                <SecondaryButton href="/projects"><CmsText field="services.process.more">See Our Work</CmsText></SecondaryButton>
              </div>
            </div>
          </header>
          <ServicesResults />
        </section>

        {/* 4. REVIEWS — as on the home page */}
        <section className="hx-reviews section-pad">
          <header className="hx-reviews-head">
            <h2>
              <CmsText field="services.reviews.title" split><SplitWords text="In their" /></CmsText>{' '}
              <span className="muted"><CmsText field="services.reviews.accent" split><SplitWords text="own words." /></CmsText></span>
            </h2>
          </header>
          <BookTestimonials cta={<SecondaryButton href="/reviews"><CmsText field="services.reviews.cta">View All Reviews</CmsText></SecondaryButton>} />
        </section>

        <div className="sv-cta-wrap">
          <GrowBanner
            person="solo"
            className="sv-cta"
            title={<CmsText field="services.banner.title">Not sure where to start?</CmsText>}
            text={<CmsText field="services.banner.body">Book a session with the team. We’ll look at your business and tell you what to do first.</CmsText>}
            button={<CmsText field="services.banner.cta">Book Now</CmsText>}
          />
        </div>

        {/* 5. FAQ — as on the home page */}
        <section className="hx-faq section-pad">
          <header className="hx-head">
            <h2>
              <CmsText field="services.faq.title">Questions,</CmsText>
              <br />
              <span className="muted"><CmsText field="services.faq.accent">answered.</CmsText></span>
            </h2>
            <div className="hx-head-aside">
              <SecondaryButton href="#contact"><CmsText field="services.faq.cta">Have another one?</CmsText></SecondaryButton>
            </div>
          </header>
          <div className="hx-faq-list"><Accordion items={HOME_FAQS} /></div>
        </section>

        {/* 6. CONTACT — as on the home page */}
        <section id="contact" className="home-contact hx-enquiry" aria-label="Contact Thinklab Digital Solutions">
          <ContactBook source="services">
            <h2>
              <CmsText field="services.contact.title" split><SplitWords text="Tell us your goal." /></CmsText>
              <br />
              <span className="muted"><CmsText field="services.contact.accent" split><SplitWords text="We’ll plan it." /></CmsText></span>
            </h2>
            <p>
              <CmsText field="services.contact.body">Share a few details and we’ll tell you which services will help first.</CmsText>
            </p>
            <ul className="home-contact-lines">
              <li>
                <a href={`mailto:${BRAND.email}`}>
                  <span className="home-contact-icon"><Mail size={16} /></span>
                  {BRAND.email}
                </a>
              </li>
              {BRAND.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href}>
                    <span className="home-contact-icon"><Phone size={16} /></span>
                    {p.label} <span className="micro-label">{p.region}</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="home-contact-next">
              <h3><CmsText field="services.next.title">What happens next</CmsText></h3>
              <ol>
                <li><CmsText field="services.next.1">We reply within one business day.</CmsText></li>
                <li><CmsText field="services.next.2">We get to know your goals on an introductory call.</CmsText></li>
                <li><CmsText field="services.next.3">We propose the right scope of work for you.</CmsText></li>
              </ol>
            </div>
          </ContactBook>
        </section>
      </div>
    </CmsPage>
  );
}

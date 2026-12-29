import CmsPage from '@/components/cms/Page';
import { toProjectCard } from '@/lib/live';
import { siteContent, entries } from '@/lib/cms/public';
import type { Metadata } from 'next';
import StageSetter from '@/components/experience/StageSetter';
import ProjectsVoice from '@/components/projects/ProjectsVoice';
import ProjectsWall from '@/components/projects/ProjectsWall';
import { speakers } from '@/components/projects/voice';
import ServicesResults from '@/components/services/ServicesResults';
import ContactBook from '@/components/home/ContactBook';
import BookTestimonials from '@/components/home/BookTestimonials';
import GrowBanner from '@/components/ui/GrowBanner';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { SplitWords } from '@/components/ui/Reveal';
import { CmsText } from '@/components/cms/Canvas';
import { BRAND } from '@/lib/content';
import { Mail, Phone } from 'lucide-react';
import '@/components/home/home-sections.css';
import '@/components/home/contact-book.css';
import '@/components/services/services.css';
import '@/components/projects/projects-page.css';
import { pageMetadata } from '@/lib/seo';

const defaultMetadata: Metadata = pageMetadata({
  title: 'Marketing & Website Case Studies',
  description: 'Websites, Shopify stores, branding, social media and marketing work for clients in real estate, retail, education, fitness, food and technology.',
  path: '/projects',
});

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await siteContent("/projects");
  return {
    ...defaultMetadata,
    ...(page?.seoTitle ? { title: page.seoTitle } : {}),
    ...(page?.seoDescription ? { description: page.seoDescription } : {}),
    ...(page?.canonical ? { alternates: { canonical: page.canonical } } : {}),
  };
}

export default async function ProjectsPage() {
  const projects = (await entries('projects')).map(toProjectCard);
  return (
    <CmsPage path="/projects">
      <StageSetter page="projects" />

      <div className="studio-content home-ink hx sv">
        <header className="sv-open pv-hero section-pad">
          <h1>
            <span><CmsText field="projects.voice.title" split><SplitWords text="Work that" /></CmsText></span>{' '}
            <span className="sv-accent"><CmsText field="projects.voice.accent" split><SplitWords text="speaks." /></CmsText></span>
          </h1>
          <ProjectsVoice projects={speakers(projects)} />
          <div className="sv-open-cta">
            <PrimaryButton href="#contact"><CmsText field="projects.voice.button">Start a Project</CmsText></PrimaryButton>
          </div>
        </header>

        <section id="work" className="pv-all section-pad">
          <header className="hx-head">
            <h2>
              <CmsText field="projects.wall.title" split><SplitWords text="Selected" /></CmsText>{' '}
              <span className="muted"><CmsText field="projects.wall.accent" split><SplitWords text="work." /></CmsText></span>
            </h2>
            <div className="hx-head-aside">
              <p><CmsText field="projects.voice.body">Brands, websites and campaigns we have built with our clients.</CmsText></p>
            </div>
          </header>
          <ProjectsWall projects={projects} />
        </section>

        <section className="sv-great section-pad">
          <header className="hx-process-intro">
            <h2>
              <CmsText field="projects.results.title" split><SplitWords text="Real clients." /></CmsText>
              <br />
              <span className="muted"><CmsText field="projects.results.accent" split><SplitWords text="Real results." /></CmsText></span>
            </h2>
            <div>
              <p><CmsText field="projects.results.body">What changed for our clients after we worked together. Open any one for the full story.</CmsText></p>
              <div className="hx-ctas">
                <SecondaryButton href="/services"><CmsText field="projects.grow.secondary">Explore our services</CmsText></SecondaryButton>
              </div>
            </div>
          </header>
          <ServicesResults />
        </section>

        <section className="hx-reviews section-pad">
          <header className="hx-reviews-head">
            <h2>
              <CmsText field="projects.reviews.title" split><SplitWords text="In their" /></CmsText>{' '}
              <span className="muted"><CmsText field="projects.reviews.accent" split><SplitWords text="own words." /></CmsText></span>
            </h2>
          </header>
          <BookTestimonials cta={<SecondaryButton href="/reviews"><CmsText field="projects.reviews.cta">View All Reviews</CmsText></SecondaryButton>} />
        </section>

        <div className="sv-cta-wrap">
          <GrowBanner
            person="solo"
            className="sv-cta"
            title={<CmsText field="projects.grow.title">Yours could be next.</CmsText>}
            text={<CmsText field="projects.grow.body">Tell us where you want to grow. We’ll show you how we’d get there.</CmsText>}
            button={<CmsText field="projects.grow.button">Book Now</CmsText>}
          />
        </div>

        <section id="contact" className="home-contact hx-enquiry" aria-label="Contact Thinklab Digital Solutions">
          <ContactBook source="projects">
            <h2>
              <CmsText field="projects.contact.title" split><SplitWords text="Have a project?" /></CmsText>
              <br />
              <span className="muted"><CmsText field="projects.contact.accent" split><SplitWords text="Let’s talk." /></CmsText></span>
            </h2>
            <p><CmsText field="projects.contact.body">Share a few details and we’ll reply with a clear next step.</CmsText></p>
            <ul className="home-contact-lines">
              <li>
                <a href={`mailto:${BRAND.email}`}><span className="home-contact-icon"><Mail size={16} /></span>{BRAND.email}</a>
              </li>
              {BRAND.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href}><span className="home-contact-icon"><Phone size={16} /></span>{p.label} <span className="micro-label">{p.region}</span></a>
                </li>
              ))}
            </ul>
            <div className="home-contact-next">
              <h3><CmsText field="projects.next.title">What happens next</CmsText></h3>
              <ol>
                <li><CmsText field="projects.next.1">We reply within one business day.</CmsText></li>
                <li><CmsText field="projects.next.2">We get to know your goals on an introductory call.</CmsText></li>
                <li><CmsText field="projects.next.3">We propose the right scope of work for you.</CmsText></li>
              </ol>
            </div>
          </ContactBook>
        </section>
      </div>
    </CmsPage>
  );
}

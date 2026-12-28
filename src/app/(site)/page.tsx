import dynamic from "next/dynamic";
import { Loader } from '@/components/ui/Loader';
import CmsPage from "@/components/cms/Page";
import { toProjectCard } from "@/lib/live";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail, Phone, Star } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "@/components/ui/SiteButton";
import {
  BRAND,
  SERVICES,
  HOME_FAQS,
  WHY_US,
  FEATURES,
  TESTIMONIALS,
  BLOGS,
} from "@/lib/content";
import GrowBanner from "@/components/ui/GrowBanner";
import StageSetter from "@/components/experience/StageSetter";
import HomeJourney from "@/components/home/HomeJourney";
import ContactBook from "@/components/home/ContactBook";
import InsightsBento from "@/components/home/InsightsBento";
import { entries, siteContent } from "@/lib/cms/public";
import { CmsText } from "@/components/cms/Canvas";
import { Reveal, SplitWords } from "@/components/ui/Reveal";

const ProjectBendGallery = dynamic(() => import("@/components/home/ProjectBendGallery"), {
  loading: () => <Loader minHeight={500} />,
});
const BookTestimonials = dynamic(() => import("@/components/home/BookTestimonials"), {
  loading: () => <Loader minHeight={300} />,
});
const Accordion = dynamic(() => import("@/components/ui/Accordion"), {
  loading: () => <Loader minHeight={200} />,
});

export async function generateMetadata(): Promise<Metadata> {
  const fallback: Metadata = {
    // Set as an absolute title so the root layout's "%s | Thinklab Digital Solutions" template
    // doesn't repeat the brand a second time. Brand first: the company name is what most
    // people search for, and it stays visible if Google shortens the end of a long title.
    title: { absolute: "Thinklab Digital Solutions | Digital Marketing in Vijayawada" },
    description:
      "Thinklab Digital Solutions is a digital marketing agency in Vijayawada and Sydney: SEO, Google Ads, social media, websites and branding. Talk to our team.",
    alternates: { canonical: "/" },
    openGraph: { url: "https://www.thinklabdigitalsolutions.com/", images: ["/images/og-default.png"] },
  };
  const { page } = await siteContent("/");
  return {
    ...fallback,
    ...(page?.seoTitle ? { title: page.seoTitle } : {}),
    ...(page?.seoDescription ? { description: page.seoDescription } : {}),
    ...(page?.canonical ? { alternates: { canonical: page.canonical } } : {}),
  };
}

export default async function HomePage() {
  const [projects, articles] = await Promise.all([
    entries("projects"),
    entries("blog"),
  ]);
  const projectCards = projects.map(toProjectCard);

  // Every service, in site order
  const primaryServices = SERVICES;

  // Latest insights: newly created insights appear on top (5 blogs in balanced 2+3 Bento layout)
  const homeInsights = (articles && articles.length > 0)
    ? articles.slice(0, 5).map((a) => {
        const words = (a.blocks ?? []).reduce((sum, b) => sum + (b.text ? b.text.split(/\s+/).length : 0), 0);
        const mins = Math.max(2, Math.round(words / 160));
        // A longer preview from the article's opening paragraphs, for cards with room to show it.
        const summary = (a.summary || '').trim();
        const paras = (a.blocks ?? [])
          .filter((b) => b.type === 'p' && b.text)
          .map((b) => b.text!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
          .filter((t) => t.length > 40 && !summary.startsWith(t.slice(0, 40)));
        const excerpt = [summary, ...paras].filter(Boolean).join(' ').slice(0, 900);
        return {
          title: a.title,
          summary,
          excerpt,
          date: a.date || '',
          tag: a.category || 'Insights',
          slug: a.slug,
          image: a.image,
          imageSize: a.imageSize,
          readTime: `${mins} min read`,
        };
      })
    : BLOGS.slice(0, 5);

  return (
    <CmsPage path="/">
      {
        <>
          <StageSetter page="home" />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: BRAND.name,
                url: "https://www.thinklabdigitalsolutions.com/",
              }),
            }}
          />
          {/* 1. HERO SECTION */}
          <HomeJourney />

          <div className="studio-content home-ink">
            {/* 1. SERVICES */}
            <section id="services" className="services-section section-pad">
              <div className="services-grid">
                <div className="services-intro">
                  <h2>
                    <CmsText field="home.services.title" split><SplitWords text="Different skills." /></CmsText>
                    <br />
                    <span className="muted">
                      <CmsText field="home.services.accent" split><SplitWords text="One big picture." /></CmsText>
                    </span>
                  </h2>
                  <p>
                    <CmsText field="home.services.body">
                      From the first conversation to your next breakthrough.
                      Everything your brand needs, working together.
                    </CmsText>
                  </p>
                  <SecondaryButton href="/services">
                    <CmsText field="home.services.cta">View All Services</CmsText>
                  </SecondaryButton>
                  <div className="capability-mark" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="service-list">
                  {primaryServices.map((s, i) => (
                    <Reveal key={s.id} y={22}>
                      <Link href={`/services/${s.id}`} className="service-row">
                        <span className="micro-label">{s.index}</span>
                        <div>
                          <h2>
                            <CmsText field={`home.service.${i}.title`}>
                              {s.title.replace("Workflow/AI", "Workflow / AI")}
                            </CmsText>
                          </h2>
                          <div className="service-row-desc">
                            <p>
                              <CmsText field={`home.service.${i}.desc`}>
                                {s.description}
                              </CmsText>
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight size={23} />
                      </Link>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. HOW WE WORK (PROCESS) */}
            <section className="process-section section-pad">
              <div className="section-heading">
                <h2>
                  <CmsText field="home.process.title" split><SplitWords text="Great work." /></CmsText>
                  <br />
                  <span className="muted">
                    <CmsText field="home.process.accent" split><SplitWords text="No guesswork." /></CmsText>
                  </span>
                </h2>
                <div className="process-aside">
                  <div className="process-cta">
                    <PrimaryButton href="/contact">
                      <CmsText field="home.process.cta.primary">Start Your Project</CmsText>
                    </PrimaryButton>
                    <SecondaryButton href="/projects">
                      <CmsText field="home.process.cta.secondary">See Our Work</CmsText>
                    </SecondaryButton>
                  </div>
                  <p>
                    <CmsText field="home.process.body">
                      A clear process. An open conversation.
                      <br />A shared commitment to getting it right.
                    </CmsText>
                  </p>
                </div>
              </div>
              <div className="process-grid">
                {FEATURES.map((stage, i) => (
                  <Reveal key={stage.title}>
                    <article>
                      <span className="process-number">0{i + 1}</span>
                      <h3><CmsText field={`home.feature.${i}.title`}>{stage.title}</CmsText></h3>
                      <p><CmsText field={`home.feature.${i}.desc`}>{stage.description}</CmsText></p>
                    </article>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* 3. PROJECTS */}
            <section id="works" className="selected-work section-pad">
              <div className="section-heading">
                <h2>
                  <CmsText field="home.projects.title" split><SplitWords text="Projects" /></CmsText>
                  <span className="project-heading-count">
                    {" "}
                    / {projectCards.length}
                  </span>
                </h2>
                <Reveal>
                  <p>
                    <CmsText field="home.projects.body">
                      A few of the brands we’ve helped
                      <br />
                      find their next chapter.
                    </CmsText>
                  </p>
                  <SecondaryButton href="/projects">
                    <CmsText field="home.projects.cta">View All Projects</CmsText>
                  </SecondaryButton>
                </Reveal>
              </div>
              <ProjectBendGallery projects={projectCards.slice(0, 4)} pageBg="#f0f0e9" cardBg="#ffffff" />
            </section>

            {/* 4. TESTIMONIALS */}
            <section className="testimonials-section section-pad">
              <div className="section-heading">
                <h2>
                  <CmsText field="home.testimonials.title" split><SplitWords text="In their" /></CmsText>
                  <br />
                  <span className="muted">
                    <CmsText field="home.testimonials.accent" split><SplitWords text="own words." /></CmsText>
                  </span>
                </h2>
                <Reveal>
                  <p>
                    <CmsText field="home.testimonials.body">
                      Hear what our clients have to say about
                      <br />
                      working with Thinklab Digital Solutions.
                    </CmsText>
                  </p>
                  <SecondaryButton href="/reviews">
                    <CmsText field="home.testimonials.cta">View All Reviews</CmsText>
                  </SecondaryButton>
                </Reveal>
              </div>

              <BookTestimonials />
            </section>

            <div className="px-4 pb-16 md:px-10 md:pb-24">
              <GrowBanner
                title={<CmsText field="home.banner.title">Are you ready to grow?</CmsText>}
                text={<CmsText field="home.banner.body">Book a session with the team and leave with a clear next step for your business.</CmsText>}
                button={<CmsText field="home.banner.cta">Book Now</CmsText>}
              />
            </div>

            {/* 5. ABOUT US */}
            <section id="studio" className="studio-intro section-pad">
              <div className="intro-grid">
                <Reveal>
                  <svg
                    className="intro-symbol"
                    viewBox="0 0 120 120"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <ellipse cx="60" cy="60" rx="16" ry="54" />
                    <ellipse cx="60" cy="60" rx="16" ry="54" transform="rotate(60 60 60)" />
                    <ellipse cx="60" cy="60" rx="16" ry="54" transform="rotate(120 60 60)" />
                  </svg>
                  <p className="small-note">
                    <CmsText field="home.intro.note">
                      Helping Brands
                      <br />
                      Grow Faster Online.
                    </CmsText>
                  </p>
                </Reveal>
                <div>
                  <h2 className="statement">
                    <CmsText field="home.intro.title" split><SplitWords text="About Thinklab" /></CmsText>
                    <br />
                    <span className="muted">
                      <CmsText field="home.intro.accent" split><SplitWords text="Digital Solutions." delay={0.1} /></CmsText>
                    </span>
                  </h2>
                  <div className="intro-bottom">
                    <Reveal>
                      <div className="space-y-4 text-base md:text-lg leading-relaxed text-[#0b0b12]/80 dark:text-white/80">
                        <p>
                          <CmsText field="home.intro.body1">
                            Thinklab Digital Solutions is a full-service digital agency providing digital marketing, website development, automation, CRM, and strategic consulting services.
                          </CmsText>
                        </p>
                        <p>
                          <CmsText field="home.intro.body2">
                            We help businesses improve visibility, generate qualified leads, and streamline operations through data-driven solutions tailored to their growth goals.
                          </CmsText>
                        </p>
                      </div>
                    </Reveal>
                    <Reveal delay={0.15}>
                      <SecondaryButton href="/about">
                        <CmsText field="home.intro.cta">Meet the minds</CmsText>
                      </SecondaryButton>
                    </Reveal>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. FAQ'S */}
            <section className="faq-section section-pad">
              <div>
                <h2>
                  <CmsText field="home.faq.title">Frequently Asked</CmsText>
                  <br />
                  <span className="muted"><CmsText field="home.faq.accent">Questions.</CmsText></span>
                </h2>
                <SecondaryButton href="/contact">
                  <CmsText field="home.faq.cta">Have another one?</CmsText>
                </SecondaryButton>
              </div>
              <Accordion items={HOME_FAQS} />
            </section>

            {/* 7. INSIGHTS */}
            <section className="insights-section section-pad">
              <div className="section-heading">
                <h2>
                  <CmsText field="home.insights.title" split><SplitWords text="Dive into our collection of" /></CmsText>
                  <br />
                  <span className="muted">
                    <CmsText field="home.insights.accent" split><SplitWords text="engaging blog posts." /></CmsText>
                  </span>
                </h2>
                <Reveal>
                  <p>
                    <CmsText field="home.insights.body">
                      Strategic ideas, modern frameworks, and practical guides.
                    </CmsText>
                  </p>
                  <SecondaryButton href="/blog">
                    <CmsText field="home.insights.cta">Read Blogs</CmsText>
                  </SecondaryButton>
                </Reveal>
              </div>
              <InsightsBento insights={homeInsights.slice(0, 2)} />
            </section>

            {/* 9. CONTACT */}
            <section id="contact" className="home-contact" aria-label="Contact Thinklab Digital Solutions">
              <ContactBook>
                <h2>
                  <CmsText field="home.contact.title" split><SplitWords text="It starts with" /></CmsText>
                  <br />
                  <span className="muted">
                    <CmsText field="home.contact.accent" split><SplitWords text="a conversation." /></CmsText>
                  </span>
                </h2>
                <p>
                  <CmsText field="home.contact.body">
                    Share a few details about your project and we’ll take it from there.
                  </CmsText>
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
                  <h3><CmsText field="home.contact.next.title">What happens next</CmsText></h3>
                  <ol>
                    <li><CmsText field="home.contact.next.1">We reply within one business day.</CmsText></li>
                    <li><CmsText field="home.contact.next.2">We get to know your goals on an introductory call.</CmsText></li>
                    <li><CmsText field="home.contact.next.3">We propose the right scope of work for you.</CmsText></li>
                  </ol>
                </div>
              </ContactBook>
            </section>
          </div>
        </>
      }
    </CmsPage>
  );
}

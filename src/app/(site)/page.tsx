import dynamic from "next/dynamic";
import { Loader } from '@/components/ui/Loader';
import CmsPage from "@/components/cms/Page";
import { toProjectCard } from "@/lib/live";
import type { Metadata } from "next";
import Image from "next/image";
import { PrimaryButton, SecondaryButton } from "@/components/ui/SiteButton";
import {
  BRAND,
  HOME_FAQS,
  FEATURES,
  BLOGS,
} from "@/lib/content";
import GrowBanner from "@/components/ui/GrowBanner";
import StageSetter from "@/components/experience/StageSetter";
import HomeHero from "@/components/home/HomeHero";
import ServicesShow from "@/components/services/ServicesShow";
import ContactBook from "@/components/home/ContactBook";
import InsightsBento from "@/components/home/InsightsBento";
import { entries, siteContent } from "@/lib/cms/public";
import { CmsText } from "@/components/cms/Canvas";
import { Reveal, SplitWords } from "@/components/ui/Reveal";
import "@/components/home/home-sections.css";
import "@/components/services/services.css";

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
          <HomeHero />

          <div className="studio-content home-ink hx">
            {/* SERVICES — the Services page's section, with the first four */}
            <ServicesShow
              limit={4}
              cta={
                <PrimaryButton href="/services">
                  <CmsText field="home.services.cta">View All Services</CmsText>
                </PrimaryButton>
              }
            />

            {/* 1. HOW WE WORK — three stepped columns under numerals cut out of light */}
            <section className="hx-process section-pad">
              <header className="hx-process-intro">
                  <h2>
                    <CmsText field="home.process.title" split><SplitWords text="Great work." /></CmsText>
                    <br />
                    <span className="muted">
                      <CmsText field="home.process.accent" split><SplitWords text="No guesswork." /></CmsText>
                    </span>
                  </h2>
                  <div>
                  <p>
                    <CmsText field="home.process.body">
                      A clear process. An open conversation.
                      <br />A shared commitment to getting it right.
                    </CmsText>
                  </p>
                  <div className="hx-ctas">
                    <PrimaryButton href="/contact">
                      <CmsText field="home.process.cta.primary">Start Your Project</CmsText>
                    </PrimaryButton>
                    <SecondaryButton href="/projects">
                      <CmsText field="home.process.cta.secondary">See Our Work</CmsText>
                    </SecondaryButton>
                  </div>
                  </div>
              </header>
                <ol className="hx-steps">
                  {FEATURES.map((stage, i) => (
                    <li key={stage.title}>
                      <Reveal y={26} delay={i * 0.12}>
                        <article className="hx-step">
                          <span className="hx-step-num" aria-hidden="true">{i + 1}</span>
                          <h3><CmsText field={`home.feature.${i}.title`}>{stage.title}</CmsText></h3>
                          <p><CmsText field={`home.feature.${i}.desc`}>{stage.description}</CmsText></p>
                        </article>
                      </Reveal>
                    </li>
                  ))}
                </ol>
            </section>

            {/* 2. PROJECTS — an interlocking wall of large and small sheets */}
            <section id="works" className="hx-work section-pad">
              <header className="hx-head">
                <h2>
                  <CmsText field="home.projects.title" split><SplitWords text="Projects" /></CmsText>
                </h2>
                <Reveal className="hx-head-aside">
                  <p>
                    <CmsText field="home.projects.body">
                      A few of the brands we’ve helped{" "}
                      <br />
                      find their next chapter.
                    </CmsText>
                  </p>
                  <SecondaryButton href="/projects">
                    <CmsText field="home.projects.cta">View All Projects</CmsText>
                  </SecondaryButton>
                </Reveal>
              </header>
              <ProjectBendGallery projects={projectCards.slice(0, 4)} pageBg="#f0f0e9" cardBg="#ffffff" flat />
            </section>

            {/* 3. TESTIMONIALS — a turning ring of cards, the one in front lit from within */}
            <section className="hx-reviews section-pad">
              <header className="hx-reviews-head">
                <h2>
                  <CmsText field="home.testimonials.title" split><SplitWords text="In their" /></CmsText>
                  {" "}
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
                </Reveal>
              </header>

              <BookTestimonials
                cta={
                  <SecondaryButton href="/reviews">
                    <CmsText field="home.testimonials.cta">View All Reviews</CmsText>
                  </SecondaryButton>
                }
              />
            </section>

            <div className="hx-banner-wrap">
              <GrowBanner
                className="grow-banner--home"
                title={<CmsText field="home.banner.title">Are you ready to grow?</CmsText>}
                text={<CmsText field="home.banner.body">Book a session with the team and leave with a clear next step for your business.</CmsText>}
                button={<CmsText field="home.banner.cta">Book Now</CmsText>}
              />
            </div>

            {/* 4. ABOUT US — the emblem as a window onto the light, the words set around it */}
            <section id="studio" className="hx-about section-pad">
              <h2 className="statement">
                <CmsText field="home.intro.title" split><SplitWords text="About Thinklab" /></CmsText>
                <br />
                <span className="muted">
                  <CmsText field="home.intro.accent" split><SplitWords text="Digital Solutions." delay={0.1} /></CmsText>
                </span>
              </h2>
              <div className="hx-about-emblem" aria-hidden="true">
                <Image src="/images/art/silk-tile.webp" alt="" fill unoptimized sizes="(max-width: 1000px) 60vw, 34vw" />
              </div>
              <Reveal className="hx-about-note">
                <p>
                  <CmsText field="home.journey.title">
                    From first idea
                    <br />
                    to lasting growth.
                  </CmsText>
                </p>
              </Reveal>
              <Reveal className="hx-about-body" delay={0.1}>
                <ol className="hx-journey">
                  <li>
                    <h3><CmsText field="home.journey.then.label">Then</CmsText></h3>
                    <p>
                      <CmsText field="home.journey.then">
                        We began as a team of strategists and engineers who believed digital growth should be measurable, honest and built to last.
                      </CmsText>
                    </p>
                  </li>
                  <li>
                    <h3><CmsText field="home.journey.now.label">Now</CmsText></h3>
                    <p>
                      <CmsText field="home.journey.now">
                        A full-service digital agency bringing marketing, websites, automation, CRM and consulting together.
                      </CmsText>
                    </p>
                  </li>
                  <li>
                    <h3><CmsText field="home.journey.next.label">Next</CmsText></h3>
                    <p>
                      <CmsText field="home.journey.next">
                        Giving every ambitious business the same intelligent, integrated digital systems.
                      </CmsText>
                    </p>
                  </li>
                </ol>
                <SecondaryButton href="/about">
                  <CmsText field="home.intro.cta">Meet the minds</CmsText>
                </SecondaryButton>
              </Reveal>
            </section>

            {/* 5. FAQ'S — a sheet of large questions that open in place */}
            <section className="hx-faq section-pad">
              <header className="hx-head">
                <h2>
                  <CmsText field="home.faq.title">Frequently Asked</CmsText>
                  <br />
                  <span className="muted"><CmsText field="home.faq.accent">Questions.</CmsText></span>
                </h2>
                <div className="hx-head-aside">
                  <SecondaryButton href="/contact">
                    <CmsText field="home.faq.cta">Have another one?</CmsText>
                  </SecondaryButton>
                </div>
              </header>
              <div className="hx-faq-list">
                <Accordion items={HOME_FAQS} />
              </div>
            </section>

            {/* 6. INSIGHTS — a lead story and a second, set like a magazine spread */}
            <section className="hx-insights section-pad">
              <div className="hx-insights-grid">
                <header className="hx-insights-intro">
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
                </header>
                <InsightsBento insights={homeInsights.slice(0, 2)} />
              </div>
            </section>

            {/* 7. CONTACT */}
            <section id="contact" className="hx-contact" aria-label="Contact Thinklab Digital Solutions">
              <div className="hx-contact-main">
                <header>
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
                </header>
                <ul className="hx-contact-lines">
                  <li>
                    <span>Email</span>
                    <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
                  </li>
                  {BRAND.phones.map((p) => (
                    <li key={p.href}>
                      <span>{p.region}</span>
                      <a href={p.href}>{p.label}</a>
                    </li>
                  ))}
                </ul>
                <ContactBook />
              </div>
              <div className="hx-contact-photo">
                <img
                  src="/images/services/studio/crm-services-full.webp"
                  srcSet="/images/services/studio/crm-services-640.webp 640w, /images/services/studio/crm-services-full.webp 896w"
                  sizes="(max-width: 1000px) 90vw, 40vw"
                  width={896}
                  height={1152}
                  alt="A woman smiling on a phone call while taking notes at her desk"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </section>
          </div>
        </>
      }
    </CmsPage>
  );
}

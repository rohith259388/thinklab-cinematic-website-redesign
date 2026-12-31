import dynamic from 'next/dynamic';
import { Loader } from '@/components/ui/Loader';
import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import Image from 'next/image';
import { coverProps } from '@/lib/dims';
import { team } from '@/lib/live';
import { ArrowUpRight } from 'lucide-react';
import { ABOUT, ABOUT_FAQS, CTA } from '@/lib/content';
import StageSetter from '@/components/experience/StageSetter';
import GrowBanner from '@/components/ui/GrowBanner';
import ServicesRibbons from '@/components/services/ServicesRibbons';
import ServicesClients from '@/components/services/ServicesClients';
import Marquee from '@/components/ui/Marquee';
import { Reveal, SplitWords } from '@/components/ui/Reveal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { CmsText } from '@/components/cms/Canvas';
import { pageMetadata } from '@/lib/seo';
import '@/components/home/home-sections.css';
import '@/components/services/services.css';
import '@/components/about/about.css';

const Accordion = dynamic(() => import('@/components/ui/Accordion'), {
  loading: () => <Loader minHeight={200} />,
});

const defaultMetadata: Metadata = pageMetadata({
  title: 'About Our Digital Marketing Agency',
  description:
    'Who we are: the history, mission and vision of Thinklab Digital Solutions, the founders and the squad turning molten ideas into measurable digital growth.',
  path: '/about',
});
export async function generateMetadata():Promise<Metadata>{const {page}=await siteContent("/about");return {...defaultMetadata,...(page?.seoTitle?{title:page.seoTitle}:{}),...(page?.seoDescription?{description:page.seoDescription}:{}),...(page?.canonical?{alternates:{canonical:page.canonical}}:{})};}

/** A section heading with its closing words greyed; `field` keeps the CMS keys the page already uses. */
function Title({ field, title, accent }: { field: string; title: string; accent: string }) {
  return (
    <h2>
      <CmsText field={`${field}.title`} split><SplitWords text={title} /></CmsText>
      <br />
      <span className="muted">
        <CmsText field={`${field}.accent`} split><SplitWords text={accent} delay={0.1} /></CmsText>
      </span>
    </h2>
  );
}

export default function AboutPage() {
  return <CmsPage path="/about">{(
    <>
      <StageSetter page="about" />
      {/* The home page's light surface (.hx), with About's own pieces (.abt). */}
      <div className="studio-content home-ink hx abt">
        {/* ——— OPENING: the service pages' hero; strategists, designers and engineers are three ribbons that join into one ——— */}
        <div className="sv">
          <header className="sv-open section-pad">
            <ServicesRibbons count={3} seed={2} />
            <h1>
              <span><CmsText field="hero.title" split><SplitWords text="Curious minds." /></CmsText></span>{' '}
              <span className="sv-accent"><CmsText field="hero.accent" split><SplitWords text="Real ambition." /></CmsText></span>
            </h1>
            <p className="sv-open-lead">
              <CmsText field="hero.body">We are strategists, designers and engineers with one shared belief: your next big idea deserves a team that cares as much as you do.</CmsText>
            </p>
            <div className="sv-open-cta">
              <PrimaryButton href="/contact">{CTA.contact}</PrimaryButton>
            </div>
            <ServicesClients />
          </header>
        </div>

        {/* ——— HISTORY / MISSION / VISION: stepped columns under silk numerals ——— */}
        <section className="section-pad">
          <header className="hx-head">
            <Title field="about.story" title="About our" accent="Company." />
          </header>
          <ol className="hx-steps">
            {ABOUT.pillars.map((p, i) => (
              <li key={p.title}>
                <Reveal y={26} delay={i * 0.12}>
                  <article className="hx-step">
                    <span className="hx-step-num" aria-hidden="true">{i + 1}</span>
                    <h3><CmsText field={`about.pillar.${i}.title`}>{p.title}</CmsText></h3>
                    <p><CmsText field={`about.pillar.${i}.body`}>{p.body}</CmsText></p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* ——— FOUNDER: a sheet, the words beside the portrait ——— */}
        <section className="abt-founder">
          <div className="abt-founder-copy">
            <Title field="section.about-founder" title="Ajay Kumar" accent="Kattamuri" />
            <Reveal delay={0.2}>
              <p><CmsText field="about.founder.bio">{ABOUT.founder.body}</CmsText></p>
              <ul>
                {ABOUT.founder.traits.map((t, i) => (
                  <li key={t}><CmsText field={`about.founder.trait.${i}`}>{t}</CmsText></li>
                ))}
              </ul>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <div className="team-photo"><Image src={team[0].image} alt="Ajay Kumar Kattamuri, founder of Thinklab Digital Solutions" {...coverProps(team[0].imageSize)} sizes="(max-width: 900px) 90vw, 40vw" loading="lazy" /></div>
          </Reveal>
        </section>

        {/* ——— CITIES ——— */}
        <section className="abt-strip">
          <p><CmsText field="about.cities.label">Working across cities</CmsText></p>
          <Marquee items={ABOUT.featuredIn} />
        </section>

        {/* ——— PROCESS: four stages on one line, on a silk panel ——— */}
        <section className="abt-process">
          <Title field="section.how-we-work" title="Our 4 Stage" accent="Process" />
          <ol>
            {ABOUT.process.stages.map((s, i) => (
              <li key={s.title}>
                <Reveal delay={i * 0.1}>
                  <span className="abt-stop">{s.index}</span>
                  <h3><CmsText field={`about.process.${i}.title`}>{s.title}</CmsText></h3>
                  <p><CmsText field={`about.process.${i}.body`}>{s.body}</CmsText></p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* ——— TEAM ——— */}
        <section className="section-pad">
          <header className="hx-head">
            <Title field="section.team-members" title="Say Hello to" accent="Our Squad" />
            <Reveal className="hx-head-aside">
              <p><CmsText field="section.team-members.body">{ABOUT.team.body}</CmsText></p>
            </Reveal>
          </header>
          <div className="team-portraits">
            {team.map((person, i) => (
              <Reveal key={person.name} delay={i * 0.1}>
                <a href={person.linkedin} target="_blank" rel="noreferrer">
                  <div className="team-photo"><Image src={person.image} alt={person.name} {...coverProps(person.imageSize)} sizes="(max-width: 700px) 90vw, 30vw" loading="lazy" /></div>
                  <h3>{person.name}</h3>
                  <p>{person.role}<ArrowUpRight size={18} aria-hidden="true" /></p>
                </a>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ——— ABOUT FAQ ——— */}
        <section className="hx-faq section-pad">
          <header className="hx-head">
            <Title field="section.frequently-asked-questions" title="Got Questions?" accent="We’ve Got Answers!" />
            <div className="hx-head-aside">
              <SecondaryButton href="/contact"><CmsText field="about.faq.cta">Have another one?</CmsText></SecondaryButton>
            </div>
          </header>
          <div className="hx-faq-list">
            <Accordion items={ABOUT_FAQS} />
          </div>
        </section>

        <div className="hx-banner-wrap">
          <GrowBanner
            className="grow-banner--home"
            person="solo"
            title={<CmsText field="about.banner.title">Let’s build something good.</CmsText>}
            text={<CmsText field="about.banner.body">Tell us what you’re building. We’ll tell you, honestly, how we can help.</CmsText>}
            button={CTA.contact}
          />
        </div>
      </div>
    </>
  )}</CmsPage>;
}

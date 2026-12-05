import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { WHY_CHOOSE, CTA } from '@/lib/content';
import StageSetter from '@/components/experience/StageSetter';
import PageHero from '@/components/ui/PageHero';
import ServiceRoad from '@/components/services-road/ServiceRoad';
import WalkStage from '@/components/services-walk/WalkStage';
import HeroChapter from '@/components/services-walk/HeroChapter';
import WhyChapter from '@/components/services-walk/WhyChapter';
import SectionIntro from '@/components/ui/SectionIntro';
import Magnetic from '@/components/ui/Magnetic';
import { Reveal, EnergyLine } from '@/components/ui/Reveal';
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
      <div className="ink-surface">
        {/* The character walks in, clicks his fingers and the accent words light up. */}
        <HeroChapter>
          <PageHero
            page="services"
            kicker="Services"
            title="Built around"
            accent="your ambition."
            body="Seven connected disciplines, one team. Here's how each one works."
          />
        </HeroChapter>

        {/* Pinned walk on every device; falls back to the ServiceExplorer itself
            for reduced motion or no WebGL. Not wrapped in <Reveal>: the stage is sticky. */}
        <ServiceRoad />

        {/* ——— WHY CHOOSE US ——— pinned walk, card by card; the plain grid is its fallback. */}
        <WhyChapter
          items={WHY_CHOOSE.map(({ title, description }) => ({ title, description }))}
          cta={CTA.contact}
          fallback={
        <section className="border-t border-[rgba(197,176,255,0.08)] py-24 md:py-28">
          <div className="mx-auto max-w-[1500px] px-5 md:px-10">
            <SectionIntro kicker="Why Choose Us" title="Why we are your" accent="best choice" align="center" />
            <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {WHY_CHOOSE.map((w, i) => (
                <Reveal key={w.title} delay={(i % 3) * 0.09}>
                  <article className="glass sheen group h-full p-7 transition-transform duration-700 hover:-translate-y-1.5 md:p-8">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-3xl italic text-[rgba(162,128,255,0.55)]">0{i + 1}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#a280ff] shadow-[0_0_12px_rgba(162,128,255,0.9)] transition-all duration-700 group-hover:scale-150" />
                    </div>
                    <h3 className="mt-6 font-display text-[21px] tracking-tight text-[#fcfcf7]">
                      <CmsText field={`services.why.${i}.title`}>{w.title}</CmsText>
                    </h3>
                    <p className="mt-3.5 text-[13.5px] leading-relaxed text-[#bdb9c9]">
                      <CmsText field={`services.why.${i}.desc`}>{w.description}</CmsText>
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.2} className="mt-16 text-center">
              <Magnetic>
                <Link href="/contact" className="btn-drop sheen px-8 py-4 text-sm font-medium">
                  <CmsText field="services.cta">{CTA.contact}</CmsText>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </Magnetic>
            </Reveal>
          </div>
        </section>
          }
        />

        <div className="mx-auto max-w-[1500px] px-5 pb-10 md:px-10">
          <EnergyLine />
        </div>
      </div>
      {/* One 3D stage for the whole page: outside .ink-surface, whose backdrop-filter would pin it to the surface instead of the screen. */}
      <WalkStage />
    </>
  )}</CmsPage>;
}

import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Quote, Star } from 'lucide-react';
import { Glass } from 'glisse';
import 'glisse/styles.css';
import CmsPage from '@/components/cms/Page';
import { CmsText } from '@/components/cms/Canvas';
import StageSetter from '@/components/experience/StageSetter';
import PageHero, { HeroContact } from '@/components/ui/PageHero';
import Marquee from '@/components/ui/Marquee';
import { Reveal, EnergyLine } from '@/components/ui/Reveal';
import { siteContent } from '@/lib/cms/public';
import { TESTIMONIALS } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

const defaultMetadata: Metadata = pageMetadata({
  title: 'Client Reviews of Our Marketing Agency',
  description: 'What clients and collaborators say about working with Thinklab Digital Solutions on websites, branding, social media and digital marketing.',
  path: '/reviews',
});

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await siteContent('/reviews');
  return {
    ...defaultMetadata,
    ...(page?.seoTitle ? { title: page.seoTitle } : {}),
    ...(page?.seoDescription ? { description: page.seoDescription } : {}),
    ...(page?.canonical ? { alternates: { canonical: page.canonical } } : {}),
  };
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function FiveStars({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 text-[#e4c390] ${className}`} aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star key={idx} size={14} fill="currentColor" stroke="none" />
      ))}
    </div>
  );
}

const transparentGlassVars = {
  '--lg-corner-shape': 'squircle',
  '--lg-press-stretch': 'none',
  '--lg-glass-clear': 'rgba(225, 218, 255, 0.055)',
  '--lg-glass-clear-active': 'rgba(225, 218, 255, 0.12)',
  '--lg-blur': '1.5px',
  '--lg-rim-shine': '0.32',
  '--lg-glass-bend': '2.2',
  '--lg-glass-dispersion': '0.95',
} as CSSProperties;

export default function ReviewsPage() {
  const lead = TESTIMONIALS[0];
  const gridReviews = TESTIMONIALS.slice(1);
  const partnerNames = TESTIMONIALS.map((t) => t.company);

  return (
    <CmsPage path="/reviews">
      <div data-theme="dark" style={transparentGlassVars} className="relative">
        <StageSetter page="about" />

        <PageHero
          page="about"
          kicker="In their own words"
          title="Good work."
          accent="Better partnerships."
          body="The people behind the projects. Hear what our clients have to say about working with Thinklab."
          aside={
            <Glass
              variant="clear"
              interactive
              style={{ borderRadius: 24, padding: '26px 28px' }}
              className="w-full text-[#fcfcf7]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.25em] text-[#d6c9ff] uppercase">
                  Client Perspectives · 0{TESTIMONIALS.length}
                </span>
                <FiveStars />
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-[#ece8f6]">
                First-hand stories from founders, CEOs, and managing directors building digital brands and growth systems with Thinklab.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {TESTIMONIALS.map((item, idx) => (
                  <a
                    key={item.company}
                    href={`#review-${idx}`}
                    className="chapter-chip rounded-full px-3.5 py-1.5 font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.14em] text-[#fcfcf7] uppercase transition-colors hover:border-[#9f8cff]/70 hover:bg-white/10"
                  >
                    {item.company}
                  </a>
                ))}
              </div>
            </Glass>
          }
        >
          <HeroContact />
        </PageHero>

        {/* ——— PARTNER COMPANIES TICKER ——— */}
        <section className="border-y border-[rgba(197,176,255,0.08)] bg-[rgba(13,13,13,0.4)] backdrop-blur-sm py-8 md:py-10">
          <p className="mb-5 text-center font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.38em] text-[#78748a] uppercase">
            Voices across industries
          </p>
          <Marquee items={partnerNames} glow />
        </section>

        {/* ——— TRANSPARENT LIQUID GLASS REVIEWS STAGE ——— */}
        <section className="relative overflow-x-clip">
          <div className="mx-auto max-w-[1500px] px-5 py-16 md:px-10 md:py-24">
            {/* 01 — Featured Transparent Apple Liquid Glass Spotlight Card */}
            {lead && (
              <Reveal delay={0.04}>
                <Glass
                  id="review-0"
                  variant="clear"
                  interactive
                  style={{ borderRadius: 28, padding: 'clamp(28px, 4vw, 52px)' }}
                  className="scroll-mt-28 w-full text-[#fcfcf7]"
                >
                  <figure className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
                    <div className="lg:col-span-8">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-full bg-[#7e6ff0]/90 px-3.5 py-1 font-mono text-[length:max(var(--fs-floor),10px)] font-medium tracking-[0.2em] text-white uppercase shadow-[0_0_20px_rgba(126,111,240,0.45)]">
                          01 · Featured
                        </span>
                        <span className="micro-label !text-[#d8ccff]">
                          <CmsText field="reviews.item.0.label">CLIENT PERSPECTIVE / 01</CmsText>
                        </span>
                        <FiveStars className="ml-auto sm:ml-2" />
                      </div>

                      <div className="relative mt-7">
                        <Quote
                          size={44}
                          className="pointer-events-none -ml-1 mb-3 text-[#c5b0ff]/55"
                          aria-hidden="true"
                        />
                        <blockquote className="select-text font-display text-[24px] leading-[1.32] tracking-[-0.025em] text-[#fcfcf7] sm:text-[30px] lg:text-[36px]">
                          “<CmsText field="reviews.item.0.quote">{lead.quote}</CmsText>”
                        </blockquote>
                      </div>
                    </div>

                    <figcaption className="flex flex-col justify-between gap-6 border-t border-white/15 pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/[0.07] font-display text-lg font-medium text-[#fcfcf7]">
                          {getInitials(lead.name)}
                        </div>
                        <div>
                          <div className="font-display text-xl tracking-tight text-[#fcfcf7]">
                            <CmsText field="reviews.item.0.name">{lead.name}</CmsText>
                          </div>
                          <p className="mt-1 font-mono text-[length:max(var(--fs-floor),11px)] tracking-[0.14em] text-[#d6c9ff] uppercase">
                            <CmsText field="reviews.item.0.role">{lead.role}</CmsText> · {lead.company}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                        <span className="block font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.2em] text-[#b4adc7] uppercase">
                          Partner Focus
                        </span>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#ece8f6]">
                          Brand refinement, retention architecture, and personalised digital strategy for {lead.company}.
                        </p>
                      </div>

                      <Link
                        href="/projects"
                        className="inline-flex items-center gap-2 self-start font-mono text-[length:max(var(--fs-floor),11px)] tracking-[0.18em] text-[#d6c9ff] uppercase transition-colors hover:text-white"
                      >
                        See case studies <ArrowUpRight size={15} />
                      </Link>
                    </figcaption>
                  </figure>
                </Glass>
              </Reveal>
            )}

            {/* 02..05 — 2×2 Transparent Apple Liquid Glass Review Cards */}
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-7 lg:gap-7">
              {gridReviews.map((review, offset) => {
                const i = offset + 1;
                return (
                  <Reveal key={review.name} delay={(offset % 2) * 0.08 + 0.06} className="h-full">
                    <Glass
                      id={`review-${i}`}
                      variant="clear"
                      interactive
                      style={{ borderRadius: 24, padding: 'clamp(26px, 2.8vw, 38px)' }}
                      className="scroll-mt-28 h-full w-full text-[#fcfcf7]"
                    >
                      <figure className="flex h-full flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="micro-label !text-[#c8bedf]">
                              <CmsText field={`reviews.item.${i}.label`}>
                                {`CLIENT PERSPECTIVE / 0${i + 1}`}
                              </CmsText>
                            </span>
                            <div className="flex items-center gap-2.5">
                              <span className="rounded-full border border-white/25 bg-white/[0.06] px-3 py-1 font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.14em] text-[#ece5ff] uppercase">
                                {review.company}
                              </span>
                              <FiveStars />
                            </div>
                          </div>

                          <div className="relative mt-7">
                            <Quote
                              size={28}
                              className="pointer-events-none mb-2.5 text-[#c5b0ff]/60"
                              aria-hidden="true"
                            />
                            <blockquote className="select-text font-display text-[21px] leading-[1.38] tracking-[-0.02em] text-[#fcfcf7] md:text-[25px]">
                              “<CmsText field={`reviews.item.${i}.quote`}>{review.quote}</CmsText>”
                            </blockquote>
                          </div>
                        </div>

                        <figcaption className="mt-8 flex items-center justify-between gap-4 border-t border-white/15 pt-5">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/[0.07] font-mono text-xs font-medium text-[#fcfcf7]">
                              {getInitials(review.name)}
                            </div>
                            <div>
                              <div className="font-display text-[17px] tracking-tight text-[#fcfcf7]">
                                <CmsText field={`reviews.item.${i}.name`}>{review.name}</CmsText>
                              </div>
                              <p className="mt-0.5 font-mono text-[length:max(var(--fs-floor),11px)] tracking-[0.12em] text-[#c7c0d9] uppercase">
                                <CmsText field={`reviews.item.${i}.role`}>{review.role}</CmsText> · {review.company}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[length:max(var(--fs-floor),11px)] tracking-[0.2em] text-white/45">
                            0{i + 1}
                          </span>
                        </figcaption>
                      </figure>
                    </Glass>
                  </Reveal>
                );
              })}
            </div>

            <EnergyLine className="my-14 md:my-20" />

            {/* ——— TRANSPARENT LIQUID GLASS CLOSING CTA ——— */}
            <Reveal delay={0.08}>
              <Glass
                variant="clear"
                interactive
                style={{ borderRadius: 28, padding: 'clamp(28px, 4vw, 56px)' }}
                className="w-full text-[#fcfcf7]"
              >
                <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
                  <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-2 font-mono text-[length:max(var(--fs-floor),10px)] tracking-[0.28em] text-[#d6c9ff] uppercase">
                      <span className="status-dot" /> Next partnership
                    </span>
                    <h2 className="mt-3 font-display text-[28px] leading-[1.14] tracking-tight text-[#fcfcf7] md:text-[40px]">
                      Ready to build digital work your team is proud to talk about?
                    </h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#dfd9ee]">
                      Share your goals with our strategists, designers, and engineers, and let’s map out a clear path from concept to measurable traction.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                    <Link className="btn-drop px-7 py-4" href="/contact">
                      <CmsText field="reviews.cta">Let’s build something together</CmsText>{' '}
                      <ArrowUpRight size={18} />
                    </Link>
                    <Link
                      href="/projects"
                      className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-6 py-4 text-[13px] font-medium text-[#fcfcf7] transition-colors hover:border-[#d6c9ff]/70 hover:bg-white/[0.14]"
                    >
                      View our work <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>
              </Glass>
            </Reveal>
          </div>
        </section>
      </div>
    </CmsPage>
  );
}

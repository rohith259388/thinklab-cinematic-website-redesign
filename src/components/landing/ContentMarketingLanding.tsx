'use client';

import { LANDING_IMG } from "@/lib/landing-pages";
import { Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(3);

const services = [
  { t: "SEO Blog Writing", d: "Search-informed articles that answer real questions and earn attention over time." },
  { t: "Website Content", d: "Clear, confident page copy that explains what you do and why it matters." },
  { t: "Brand Storytelling", d: "The narrative behind your brand — shaped into words people remember." },
  { t: "Social Media Content", d: "Platform-native writing that keeps your voice consistent everywhere." },
  { t: "Campaign Copywriting", d: "Headlines, scripts and messaging built around a single, strong idea." },
  { t: "Content Strategy", d: "A plan for what to say, to whom, where and why — before a word is written." },
];

const articles = [
  { img: LANDING_IMG.content.article2, cat: "Brand Storytelling", t: "Finding the story only your brand can tell", read: "Editorial" },
  { img: LANDING_IMG.content.article3, cat: "Content Strategy", t: "Building a content library that compounds", read: "Long-form" },
  { img: LANDING_IMG.content.article4, cat: "SEO Writing", t: "Writing for people first, search engines second", read: "Guide" },
  { img: LANDING_IMG.content.article5, cat: "Campaign Copy", t: "One idea, told well, across every channel", read: "Campaign" },
];

const process = [
  { n: "01", t: "Research", d: "We study your audience, competitors, search landscape and the questions your customers are really asking.", label: "Insight" },
  { n: "02", t: "Strategise", d: "We define themes, formats, tone of voice and a publishing plan tied to your business goals.", label: "Direction" },
  { n: "03", t: "Develop", d: "Writers and editors craft content with care — drafted, refined and reviewed with you.", label: "Craft" },
  { n: "04", t: "Optimise", d: "We review how content performs and refine what we publish next, keeping everything relevant.", label: "Refinement" },
];

const faqs: QA[] = [
  { q: "What kind of content do you write?", a: "Blog articles, website pages, brand stories, social media content, campaign copy and more. Everything starts from a strategy so each piece has a clear purpose." },
  { q: "Can you write in our brand's tone of voice?", a: "Yes. We begin by understanding — or helping define — your tone of voice, then apply it consistently across every piece of content we create." },
  { q: "Do you handle SEO as part of content writing?", a: "Our SEO blog writing includes keyword research, search intent and on-page structure, while keeping the writing natural and genuinely useful for readers." },
  { q: "How does the review process work?", a: "You'll receive drafts for feedback before anything is finalised. We build revision rounds into our process so the final piece feels right for your brand." },
  { q: "Do you also publish the content?", a: "We can prepare content ready to publish or handle publishing on your website and social channels, depending on what works best for your team." },
];

export default function ContentMarketingLanding() {
  return (
    <div data-light-surface className="lp-root bg-lp-cream text-lp-ink">
      {/* HERO — editorial masthead */}
      <section data-light-surface className="relative bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-10 md:pt-32">
          <div className="flex items-center justify-between border-y border-lp-ink/15 py-3 text-[11px] font-bold uppercase tracking-[0.25em] text-lp-ink/50">
            <span>ThinkLab Journal</span>
            <span className="hidden sm:inline">Content Marketing — Issue 02</span>
            <span>Words · Strategy · Story</span>
          </div>
          <div className="grid gap-12 pb-24 pt-14 lg:grid-cols-12 lg:gap-16 lg:pt-20">
            <div className="animate-lp-rise flex flex-col justify-between lg:col-span-7">
              <div>
                <Eyebrow className="text-lp-ink/50">Content Marketing</Eyebrow>
                <h1 className="mt-10 text-[12vw] font-black leading-[0.9] tracking-[-0.045em] sm:text-7xl xl:text-[112px]">
                  Don&apos;t just create content. <span className="font-lp-serif font-normal italic tracking-[-0.02em] text-[#7a5bc7]">Create a reason to remember.</span>
                </h1>
              </div>
              <div className="mt-14 grid gap-10 border-t border-lp-ink/15 pt-10 sm:grid-cols-2">
                <p className="text-lg leading-relaxed text-lp-ink/65">
                  Good content gets attention. Great content builds trust. We develop meaningful content strategies that help your brand communicate, connect and stay relevant.
                </p>
                <div className="flex items-end sm:justify-end">
                  <Btn variant="dark">Create With Us</Btn>
                </div>
              </div>
            </div>
            <div className="relative lg:col-span-5">
              <div className="group overflow-hidden rounded-[6px]">
                <img src={LANDING_IMG.content.hero} alt="Writer planning content with notebook and laptop" className="animate-lp-kenburns aspect-[3/4] w-full object-cover lg:aspect-auto lg:h-[720px]" />
              </div>
              <p className="mt-3 flex justify-between text-xs text-lp-ink/45">
                <span className="font-lp-serif text-base italic">Fig. 1 — The draft before the story.</span>
                <span>p. 02</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 02 BRAND STORY — typography-led */}
      <section data-light-surface className="border-t border-lp-ink/10 bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-2">
              <p className="font-lp-serif text-7xl italic text-lp-ink/20">02</p>
            </Reveal>
            <Reveal className="lg:col-span-10" delay={100}>
              <h2 className="text-6xl font-black leading-[0.92] tracking-[-0.045em] md:text-[132px]">
                Every brand has something <span className="font-lp-serif font-normal italic">worth saying.</span>
              </h2>
              <div className="mt-14 grid gap-10 md:grid-cols-2">
                <p className="text-xl leading-relaxed text-lp-ink/70 first-letter:float-left first-letter:mr-3 first-letter:font-lp-serif first-letter:text-7xl first-letter:leading-[0.8] first-letter:text-lp-ink">
                  The challenge isn&apos;t having a story — it&apos;s finding the words that make people care. We uncover what makes your brand distinct and shape it into content with clarity, character and a point of view.
                </p>
                <p className="text-lg leading-relaxed text-lp-ink/55">
                  From a single article to a complete content ecosystem, we give your ideas structure and your message direction — so every piece you publish feels considered, consistent and genuinely useful.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
        <Reveal>
          <div className="group overflow-hidden">
            <img src={LANDING_IMG.content.workspace} alt="Editorial workspace with printed scripts and documents" className="lp-img-zoom h-[60vh] w-full object-cover md:h-[80vh]" loading="lazy" />
          </div>
        </Reveal>
      </section>

      {/* 03 SERVICES — two-column editorial grid */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <div className="grid gap-16 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <div className="lg:sticky lg:top-32">
                <Eyebrow className="text-lp-ink/50">03 — Content Services</Eyebrow>
                <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-6xl">
                  Words with direction. <span className="font-lp-serif font-normal italic">Content with purpose.</span>
                </h2>
                <div className="mt-10 hidden grid-cols-2 gap-3 lg:grid">
                  <img src={LANDING_IMG.content.svc1} alt="Open magazines" className="aspect-[3/4] w-full rounded object-cover" loading="lazy" />
                  <img src={LANDING_IMG.content.svc2} alt="Editorial magazine spread" className="mt-10 aspect-[3/4] w-full rounded object-cover" loading="lazy" />
                </div>
              </div>
            </Reveal>
            <div className="grid gap-x-12 sm:grid-cols-2 lg:col-span-8">
              {services.map((s, i) => (
                <Reveal key={s.t} delay={(i % 2) * 120}>
                  <article className="group border-t border-lp-ink/15 py-10">
                    <div className="flex items-baseline justify-between">
                      <span className="font-lp-serif text-2xl italic text-lp-ink/35">No. {String(i + 1).padStart(2, "0")}</span>
                      <span className="text-xl text-lp-ink/30 transition-all duration-300 group-hover:translate-x-1 group-hover:text-lp-ink">→</span>
                    </div>
                    <h3 className="mt-8 text-3xl font-bold tracking-tight transition-colors group-hover:text-[#7a5bc7]">{s.t}</h3>
                    <p className="mt-4 max-w-sm leading-relaxed text-lp-ink/60">{s.d}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 04 SHOWCASE — digital magazine */}
      <section className="bg-lp-ink text-lp-cream">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-6 border-b border-lp-cream/15 pb-10 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-lp-lav">04 — Content Showcase</Eyebrow>
              <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-8xl">
                Ideas turned <span className="font-lp-serif font-normal italic text-lp-lav">into impact.</span>
              </h2>
            </div>
            <PlaceholderTag className="border border-lp-cream/20 text-lp-cream/50">Sample articles · replace with client work</PlaceholderTag>
          </Reveal>

          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-7">
              <a href="#contact" className="group block">
                <div className="overflow-hidden rounded">
                  <img src={LANDING_IMG.content.feature} alt="Open magazine pages" className="lp-img-zoom aspect-[4/3] w-full object-cover" loading="lazy" />
                </div>
                <div className="mt-8 flex items-center gap-4 text-xs font-bold uppercase tracking-[0.2em]">
                  <span className="text-lp-lav">Cover Story</span>
                  <span className="h-px w-10 bg-lp-cream/30" />
                  <span className="text-lp-cream/50">Content Strategy</span>
                </div>
                <h3 className="mt-5 max-w-2xl text-4xl font-black leading-[1] tracking-tight md:text-6xl">
                  Why the most memorable brands sound like <span className="font-lp-serif font-normal italic">people.</span>
                </h3>
                <p className="mt-5 max-w-xl text-lg text-lp-cream/60">A sample long-form feature format — a deep, editorial piece that positions your brand as a source of genuine insight.</p>
              </a>
            </Reveal>
            <div className="lg:col-span-5">
              {articles.map((a, i) => (
                <Reveal key={a.t} delay={i * 100}>
                  <a href="#contact" className="group grid grid-cols-[120px_1fr] gap-6 border-b border-lp-cream/10 py-6 first:pt-0 sm:grid-cols-[150px_1fr]">
                    <div className="overflow-hidden rounded">
                      <img src={a.img} alt={a.t} className="lp-img-zoom aspect-[4/5] w-full object-cover" loading="lazy" />
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lp-lav">{a.cat}</p>
                      <h4 className="mt-3 text-xl font-bold leading-snug tracking-tight transition-colors group-hover:text-lp-lav md:text-2xl">{a.t}</h4>
                      <p className="mt-3 font-lp-serif text-sm italic text-lp-cream/45">{a.read}</p>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 05 PROCESS — vertical editorial timeline */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="max-w-4xl">
            <Eyebrow className="text-lp-ink/50">05 — Content Process</Eyebrow>
            <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl">
              A better story starts with a <span className="font-lp-serif font-normal italic">better process.</span>
            </h2>
          </Reveal>
          <div className="mt-20">
            {process.map((p, i) => (
              <Reveal key={p.n} delay={i * 80}>
                <div className="group grid items-start gap-6 border-t border-lp-ink/15 py-10 transition-colors md:grid-cols-12 md:py-14">
                  <p className="font-lp-serif text-[88px] leading-[0.8] text-lp-ink/15 transition-colors duration-500 group-hover:text-[#7a5bc7] md:col-span-3 md:text-[140px]">{p.n}</p>
                  <div className="md:col-span-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-lp-ink/40">{p.label}</p>
                    <h3 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">{p.t}</h3>
                  </div>
                  <p className="text-lg leading-relaxed text-lp-ink/60 md:col-span-5">{p.d}</p>
                </div>
              </Reveal>
            ))}
            <div className="border-t border-lp-ink/15" />
          </div>
        </div>
      </section>

      {/* 06 TESTIMONIAL */}
      <section data-light-surface className="border-t border-lp-ink/10 bg-[#f2efe7] text-lp-ink">
        <div className="mx-auto max-w-[1200px] px-6 py-28 md:px-10 md:py-40">
          <Reveal>
            <Eyebrow className="text-lp-ink/50">06 — Testimonial</Eyebrow>
            <h2 className="mt-6 max-w-3xl text-4xl font-black tracking-[-0.04em] md:text-6xl">When the message connects, the impact follows.</h2>
          </Reveal>
          <Reveal delay={120} className="relative mt-16">
            <span aria-hidden className="pointer-events-none absolute -left-2 -top-24 font-lp-serif text-[260px] leading-none text-lp-lav md:-left-16 md:-top-32 md:text-[380px]">“</span>
            <blockquote className="relative font-lp-serif text-4xl italic leading-[1.15] md:text-6xl">{testimonial.quote}</blockquote>
            <div className="mt-12 flex flex-wrap items-center gap-6 border-t border-lp-ink/15 pt-8">
              <p className="font-bold">{testimonial.name}</p>
              <span className="h-px w-8 bg-lp-ink/30" />
              <p className="text-lp-ink/55">{testimonial.role}</p>
              <PlaceholderTag className="ml-auto bg-lp-lilac text-lp-ink/55">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1000px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="text-center">
            <Eyebrow className="justify-center text-lp-ink/50">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">
              Good to <span className="font-lp-serif font-normal italic">know.</span>
            </h2>
          </Reveal>
          <Reveal className="mt-16" delay={100}>
            <FAQ items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA */}
      <section id="contact" className="relative overflow-hidden bg-lp-ink text-lp-cream">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-lp-lav/15 blur-[140px]" />
        <div className="relative mx-auto max-w-[1440px] px-6 py-32 md:px-10 md:py-48">
          <Reveal>
            <Eyebrow className="text-lp-lav">Begin the next chapter</Eyebrow>
            <h2 className="mt-10 max-w-6xl text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[140px]">
              Give your ideas a <span className="font-lp-serif font-normal italic text-lp-lav">bigger purpose.</span>
            </h2>
            <div className="mt-14 flex flex-wrap items-center gap-8">
              <Btn href="/contact">Create With Us</Btn>
              <p className="max-w-xs text-lp-cream/50">Tell us what you want to say. We&apos;ll help you say it well.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="content-marketing" />
    </div>
  );
}

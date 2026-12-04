'use client';

import { LANDING_IMG } from "@/lib/landing-pages";
import { Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(1);

const services = [
  { t: "Social Media Strategy", d: "A clear plan for where you show up, what you say and why it matters to your audience.", img: LANDING_IMG.social.strategy, span: "md:col-span-2 md:row-span-2", big: true },
  { t: "Content Planning", d: "Monthly calendars built around your goals, launches and moments worth talking about.", img: LANDING_IMG.social.planning, span: "" },
  { t: "Creative Post Design", d: "Thumb-stopping visuals designed to feel unmistakably like your brand.", img: LANDING_IMG.social.design, span: "" },
  { t: "Caption Writing", d: "Words that sound human, spark replies and give every post a reason to exist.", img: LANDING_IMG.social.captions, span: "" },
  { t: "Social Media Management", d: "Consistent publishing and day-to-day care of your channels, handled for you.", img: LANDING_IMG.social.management, span: "" },
  { t: "Audience Engagement", d: "Conversations, comments and community — the part of social that builds loyalty.", img: LANDING_IMG.social.engagement, span: "md:col-span-2" },
];

const work = [
  { img: LANDING_IMG.social.work1, cat: "Beauty · Product Content", t: "Product-first content for a skincare launch", d: "Studio product photography and carousel content designed for feed and stories." },
  { img: LANDING_IMG.social.work2, cat: "Fashion · Campaign Production", t: "Behind-the-scenes campaign storytelling", d: "Turning a single shoot day into weeks of social-native content." },
  { img: LANDING_IMG.social.work3, cat: "Food & Drink · Social Creative", t: "Menu moments made for sharing", d: "Styled food content and short-form edits built around a seasonal menu." },
];

const steps = [
  { n: "01", t: "Understand", d: "Your brand, your audience and the conversations already happening around you." },
  { n: "02", t: "Create", d: "Strategy-led content, designed and written to feel native to every platform." },
  { n: "03", t: "Connect", d: "Publishing, community management and real two-way conversations." },
  { n: "04", t: "Improve", d: "Reviewing what resonates and refining the plan, month after month." },
];

const faqs: QA[] = [
  { q: "Which platforms do you work with?", a: "We typically work across Instagram, Facebook, LinkedIn, TikTok and YouTube. We'll recommend the channels that make most sense for your audience rather than trying to be everywhere at once." },
  { q: "Do you create the content as well as the strategy?", a: "Yes. We can handle everything from strategy and planning through to post design, captions and publishing — or slot into your existing team where you need support most." },
  { q: "How often will you post for my brand?", a: "Posting frequency depends on your goals, platforms and resources. We agree a realistic rhythm together during planning, focusing on consistency and quality over volume." },
  { q: "Will I approve content before it goes live?", a: "Always. You'll see a content calendar and creative in advance, with time for feedback and revisions before anything is published." },
  { q: "How do we get started?", a: "Start with a conversation. We'll learn about your brand, goals and current channels, then outline a recommended approach and next steps." },
];

export default function SocialMediaLanding() {
  return (
    <div className="lp-root">
      {/* HERO — asymmetric split */}
      <section className="relative overflow-hidden bg-lp-ink">
        <div className="pointer-events-none absolute -left-40 top-20 h-[520px] w-[520px] rounded-full bg-lp-lav/10 blur-[120px]" />
        <div className="mx-auto grid min-h-screen max-w-[1440px] items-center gap-12 px-6 pb-16 pt-32 md:px-10 lg:grid-cols-12 lg:pt-28">
          <div className="animate-lp-rise lg:col-span-6 xl:col-span-6">
            <Eyebrow className="text-lp-lav">Social Media Marketing</Eyebrow>
            <h1 className="mt-8 text-[13vw] font-black leading-[0.92] tracking-[-0.04em] sm:text-7xl xl:text-[104px]">
              Make your brand <span className="text-lp-lav">impossible</span> to scroll past.
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-lp-cream/65">
              Your audience is already scrolling. Give them something worth stopping for. We create social media strategies that bring your brand closer to the people who matter.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Btn>Let&apos;s Grow Together</Btn>
              <Btn href="#work" variant="ghost-light">Explore Our Work</Btn>
            </div>
          </div>

          <div className="relative lg:col-span-6 xl:col-span-6">
            <div className="relative ml-auto aspect-[4/5] w-full max-w-[560px] overflow-hidden rounded-[28px] lg:rounded-[36px]">
              <img src={LANDING_IMG.social.hero} alt="Content creator setting up a smartphone rig and camera in a studio" className="animate-lp-kenburns h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-lp-ink/60 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between text-xs font-bold uppercase tracking-[0.2em] text-lp-cream/80">
                <span>Studio session</span>
                <span className="flex items-center gap-2"><span className="animate-lp-rec h-2 w-2 rounded-full bg-lp-lav" />Creating</span>
              </div>
            </div>
            {/* floating content previews */}
            <div className="absolute -left-2 top-10 hidden w-56 rotate-[-6deg] rounded-2xl bg-lp-cream p-3 text-lp-ink shadow-2xl shadow-black/40 md:block lg:-left-10">
              <div className="flex items-center gap-2 px-1 pb-2">
                <span className="h-6 w-6 rounded-full bg-lp-lav" />
                <span className="text-[11px] font-bold">thinklab.studio</span>
              </div>
              <div className="grid aspect-square w-full place-items-center rounded-lg bg-lp-ink p-5 text-center">
                <p className="text-2xl font-black leading-[0.95] tracking-tight text-lp-cream">Stop.<br />Scroll.<br /><span className="text-lp-lav">Remember.</span></p>
              </div>
              <p className="px-1 pt-2 text-[11px] font-medium text-lp-ink/60">Carousel concept · slide 1 of 6</p>
            </div>
            <div className="absolute -bottom-4 right-4 hidden rounded-2xl bg-lp-lav px-5 py-4 text-lp-ink shadow-2xl md:block lg:-right-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Today&apos;s plan</p>
              <p className="mt-1 text-sm font-bold">Reel · Carousel · Story</p>
            </div>
          </div>
        </div>

        {/* marquee */}
        <div className="border-y border-lp-cream/10 py-5">
          <div className="flex w-max animate-lp-marquee gap-12 whitespace-nowrap text-2xl font-bold tracking-tight text-lp-cream/30 md:text-3xl">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-12">
                {["Strategy", "Reels", "Carousels", "Stories", "Captions", "Community", "Campaigns", "Creators"].map((w) => (
                  <span key={w} className="flex items-center gap-12">{w}<span className="text-lp-lav">✦</span></span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 02 INTRO */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <Eyebrow className="text-lp-ink/50">02 — Introduction</Eyebrow>
            <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.035em] md:text-7xl">Every post should move you forward.</h2>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-lp-ink/65">
              Posting for the sake of posting doesn&apos;t build a brand. We connect every piece of content to a purpose — awareness, trust, community or action — so your social channels work as hard as the rest of your business.
            </p>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-3 text-sm font-bold">
              {["Recognise", "Engage", "Grow"].map((w) => (
                <span key={w} className="rounded-full border border-lp-ink/15 px-4 py-3 text-center">{w}</span>
              ))}
            </div>
          </Reveal>
          <Reveal className="relative lg:col-span-6 lg:col-start-7" delay={150}>
            <div className="group overflow-hidden rounded-[32px]">
              <img src={LANDING_IMG.social.intro} alt="Creator filming social content with a ring light" className="lp-img-zoom aspect-[5/4] w-full object-cover" loading="lazy" />
            </div>
            <div className="absolute -bottom-8 -left-4 rounded-3xl bg-lp-ink px-7 py-6 text-lp-cream md:-left-10">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-lp-lav">The goal</p>
              <p className="mt-2 max-w-[200px] text-lg font-bold leading-tight">Content with a reason to exist.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 03 SERVICES — bento */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <Reveal>
              <Eyebrow className="text-lp-lav">03 — Our Services</Eyebrow>
              <h2 className="mt-6 text-5xl font-black tracking-[-0.035em] md:text-8xl">More than just posting.</h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="max-w-sm text-lp-cream/60">Six connected disciplines that turn your channels into a consistent, recognisable brand presence.</p>
            </Reveal>
          </div>
          <div className="mt-16 grid auto-rows-[minmax(240px,auto)] gap-4 md:grid-cols-4">
            {services.map((s, i) => (
              <Reveal key={s.t} delay={i * 70} className={s.span}>
                <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] border border-lp-cream/10 bg-lp-ink-2 p-7 transition-colors duration-500 hover:border-lp-lav/50">
                  {s.big ? (
                    <>
                      <img src={s.img} alt="" className="lp-img-zoom absolute inset-0 h-full w-full object-cover opacity-50" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-lp-ink via-lp-ink/70 to-lp-ink/10" />
                    </>
                  ) : null}
                  <div className="relative flex items-start justify-between">
                    <span className="text-xs font-bold text-lp-cream/40">0{i + 1}</span>
                    {!s.big && (
                      <img src={s.img} alt="" className="h-16 w-16 rounded-2xl object-cover grayscale transition-all duration-500 group-hover:rotate-3 group-hover:grayscale-0" loading="lazy" />
                    )}
                  </div>
                  <div className="relative mt-10">
                    <h3 className={s.big ? "text-4xl font-black tracking-tight md:text-5xl" : "text-2xl font-bold tracking-tight"}>{s.t}</h3>
                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-lp-cream/60">{s.d}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 SELECTED WORK */}
      <section data-light-surface id="work" className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="max-w-3xl">
            <Eyebrow className="text-lp-ink/50">04 — Selected Work</Eyebrow>
            <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.035em] md:text-8xl">Real brands. Real conversations.</h2>
          </Reveal>
          <div className="mt-16 grid gap-6 lg:grid-cols-12">
            {work.map((w, i) => (
              <Reveal
                key={w.t}
                delay={i * 120}
                className={i === 0 ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-5"}
              >
                <a href="#contact" className="group block">
                  <div className="overflow-hidden rounded-[28px]">
                    <img src={w.img} alt={w.t} className={`lp-img-zoom w-full object-cover ${i === 0 ? "aspect-[4/5] lg:aspect-[5/6]" : "aspect-[16/10]"}`} loading="lazy" />
                  </div>
                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-lp-ink/45">{w.cat}</p>
                      <h3 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">{w.t}</h3>
                      <p className="mt-2 max-w-md text-lp-ink/60">{w.d}</p>
                      <PlaceholderTag className="mt-4 bg-lp-lilac text-lp-ink/60" />
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-lp-ink/15 transition-all group-hover:-rotate-45 group-hover:bg-lp-ink group-hover:text-lp-cream">→</span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 05 PROCESS — horizontal timeline */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal>
            <Eyebrow className="text-lp-lav">05 — Our Process</Eyebrow>
            <h2 className="mt-6 max-w-4xl text-5xl font-black tracking-[-0.035em] md:text-8xl">From presence to performance.</h2>
          </Reveal>
          <div className="relative mt-20">
            <div className="absolute left-0 right-0 top-[18px] hidden h-px bg-lp-cream/15 lg:block" />
            <div className="grid gap-12 lg:grid-cols-4 lg:gap-8">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 120} className="group relative">
                  <span className="relative z-10 block h-9 w-9 rounded-full border border-lp-cream/20 bg-lp-ink transition-colors duration-500 group-hover:border-lp-lav group-hover:bg-lp-lav" />
                  <p className="mt-10 text-[96px] font-black leading-none tracking-tighter text-lp-cream/10 transition-colors duration-500 group-hover:text-lp-lav md:text-[120px]">{s.n}</p>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight">{s.t}</h3>
                  <p className="mt-4 max-w-xs text-lp-cream/55">{s.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 06 TESTIMONIAL */}
      <section data-light-surface className="bg-lp-lilac text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-ink/50">06 — Testimonial</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.035em] md:text-6xl">In their own words.</h2>
          </Reveal>
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={120}>
            <p className="text-3xl font-medium leading-[1.25] tracking-tight md:text-[42px]">“{testimonial.quote}”</p>
            <div className="mt-10 flex items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-lp-lav text-lg font-black">{testimonial.initials}</span>
              <div>
                <p className="font-bold">{testimonial.name}</p>
                <p className="text-sm text-lp-ink/55">{testimonial.role}</p>
              </div>
              <PlaceholderTag className="ml-auto border border-lp-ink/15 text-lp-ink/50">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-ink/50">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.035em] md:text-7xl">Good to know.</h2>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <FAQ items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA */}
      <section data-light-surface id="contact" className="bg-lp-lav text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 text-center md:px-10 md:py-44">
          <Reveal>
            <Eyebrow className="justify-center text-lp-ink/60" dot={false}>Let&apos;s talk social</Eyebrow>
            <h2 className="mx-auto mt-8 max-w-5xl text-6xl font-black leading-[0.92] tracking-[-0.045em] md:text-[120px]">Your next audience is already online.</h2>
            <div className="mt-12 flex justify-center">
              <Btn href="/contact" variant="dark">Let&apos;s Grow Together</Btn>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="social-media-marketing" />
    </div>
  );
}

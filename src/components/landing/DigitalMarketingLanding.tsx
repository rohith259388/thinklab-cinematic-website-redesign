'use client';

import Link from "next/link";
import { LANDING_IMG, landingPathFor } from "@/lib/landing-pages";
import { Arrow, Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(0);

const work = [
  { img: LANDING_IMG.digital.w1, t: "Beauty studio campaign", c: "Campaign Production", cls: "md:col-span-7", r: "aspect-[16/10]" },
  { img: LANDING_IMG.digital.w3, t: "Denim lifestyle edit", c: "Social Content", cls: "md:col-span-5", r: "aspect-[4/5]" },
  { img: LANDING_IMG.digital.w2, t: "Cosmetics product set", c: "Product Photography", cls: "md:col-span-4", r: "aspect-[4/5]" },
  { img: LANDING_IMG.digital.w4, t: "Restaurant kitchen story", c: "Brand Video", cls: "md:col-span-4 md:mt-20", r: "aspect-[4/5]" },
  { img: LANDING_IMG.digital.w5, t: "Sneaker studio shoot", c: "E-commerce Creative", cls: "md:col-span-4", r: "aspect-[4/5]" },
];

const stages = [
  { n: "01", t: "Discover", d: "Understanding your business, audience, market and digital presence today." },
  { n: "02", t: "Strategise", d: "Choosing the right channels, messages and priorities — one clear direction." },
  { n: "03", t: "Execute", d: "Creating and launching content, campaigns and video across every channel." },
  { n: "04", t: "Optimise", d: "Learning from what works and continuously refining the plan." },
];

const faqs: QA[] = [
  { q: "What services does ThinkLab offer?", a: "Social media marketing, content marketing, social media management, Instagram Reels and YouTube Shorts marketing, and professional video editing — available individually or as a connected digital marketing partnership." },
  { q: "Can you handle our entire digital marketing?", a: "Yes. Many brands work with us across multiple channels so strategy, content and video all work together. We can also focus on a single service if that's what you need." },
  { q: "How do you decide which channels to focus on?", a: "It starts with discovery. We look at your audience, goals and resources, then recommend the channels where your brand can make the most meaningful impact." },
  { q: "Do you work with businesses outside our industry?", a: "We work with brands across many sectors. Our process is designed to quickly understand your industry, audience and what makes your business different." },
  { q: "What's the first step?", a: "A conversation. Tell us where your business is today and where you want to take it — we'll suggest the best place to start." },
];

export default function DigitalMarketingLanding() {
  return (
    <div className="lp-root">
      {/* HERO — asymmetric */}
      <section className="relative overflow-hidden bg-lp-ink">
        <div className="pointer-events-none absolute right-0 top-0 h-[700px] w-[700px] rounded-full bg-lp-lav/10 blur-[160px]" />
        <div className="relative mx-auto grid min-h-[85vh] max-w-[1440px] gap-12 px-6 pb-20 pt-28 md:px-10 md:pb-24 md:pt-32 lg:grid-cols-12 lg:items-center">
          <div className="animate-lp-rise lg:col-span-7">
            <Eyebrow className="text-lp-lav">Digital Marketing Agency</Eyebrow>
            <h1 className="mt-6 text-[12.5vw] font-black leading-[0.9] tracking-[-0.05em] sm:text-7xl xl:text-[112px]">
              Turn your digital presence into your next <span className="text-lp-lav">advantage.</span>
            </h1>
            <div className="mt-9 grid gap-7 sm:grid-cols-[1fr_auto] sm:items-center">
              <p className="max-w-lg text-lg leading-relaxed text-lp-cream/65">
                Your audience is online. Your competitors are online. Your next opportunity is online too. We bring creativity, strategy and digital expertise together to help your business build a stronger presence.
              </p>
              <Btn>Let&apos;s Talk Growth</Btn>
            </div>
          </div>
          <div className="relative lg:col-span-5">
            <div className="relative overflow-hidden rounded-t-[200px] rounded-b-[32px]">
              <img src={LANDING_IMG.digital.hero} alt="Creative agency team planning a campaign in a modern studio" className="animate-lp-kenburns aspect-[4/5] w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-lp-ink/70 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* 02 INTRO */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-8">
              <Eyebrow className="text-lp-ink/50">02 — Introduction</Eyebrow>
              <h2 className="mt-6 text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[120px]">Every digital move should have a direction.</h2>
            </Reveal>
            <Reveal className="lg:col-span-4" delay={120}>
              <p className="text-lg leading-relaxed text-lp-ink/65">
                Disconnected tactics rarely build lasting momentum. ThinkLab connects strategy, content, social and video into one clear plan — so every channel supports the same goal and your brand grows with intent.
              </p>
            </Reveal>
          </div>
          <Reveal className="mt-20" delay={100}>
            <div className="group overflow-hidden rounded-[32px]">
              <img src={LANDING_IMG.digital.intro} alt="Agency team collaborating at computers in a modern office" className="lp-img-zoom aspect-[16/9] w-full object-cover md:aspect-[21/9]" loading="lazy" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 03 SERVICES — five distinct cards */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="grid gap-8 md:grid-cols-2 md:items-end">
            <div>
              <Eyebrow className="text-lp-lav">03 — Our Services</Eyebrow>
              <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-8xl">Different channels. One clear direction.</h2>
            </div>
            <p className="max-w-md text-lp-cream/60 md:justify-self-end">Five specialist services, designed to work on their own or together as a complete digital marketing partnership.</p>
          </Reveal>

          <div className="mt-16 grid gap-5 md:grid-cols-12">
            {/* 01 — wide split, dark */}
            <Reveal className="md:col-span-12 lg:col-span-7">
              <Link href={landingPathFor("social-media-marketing")} className="group grid h-full overflow-hidden rounded-[32px] border border-lp-cream/10 bg-lp-ink-2 sm:grid-cols-2">
                <div className="flex flex-col justify-between p-8 md:p-10">
                  <span className="text-sm font-bold text-lp-lav">01</span>
                  <div className="mt-16">
                    <h3 className="text-4xl font-black tracking-tight">Social Media Marketing</h3>
                    <p className="mt-4 text-lp-cream/60">Strategies and creative that make your brand impossible to scroll past.</p>
                    <span className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-lp-lav">Explore Service <Arrow className="transition-transform group-hover:translate-x-1" /></span>
                  </div>
                </div>
                <div className="overflow-hidden">
                  <img src={LANDING_IMG.digital.smm} alt="Creator vlogging with a smartphone" className="lp-img-zoom h-full min-h-[280px] w-full object-cover" loading="lazy" />
                </div>
              </Link>
            </Reveal>

            {/* 02 — cream editorial */}
            <Reveal className="md:col-span-6 lg:col-span-5" delay={100}>
              <Link href={landingPathFor("content-marketing")} className="group flex h-full flex-col overflow-hidden rounded-[32px] bg-lp-cream p-4 text-lp-ink">
                <div className="overflow-hidden rounded-[22px]">
                  <img src={LANDING_IMG.digital.cm} alt="Writer working on a laptop with notes" className="lp-img-zoom aspect-[16/10] w-full object-cover" loading="lazy" />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-3xl font-black tracking-tight">Content <span className="font-lp-serif font-normal italic">Marketing</span></h3>
                    <span className="text-sm font-bold text-lp-ink/40">02</span>
                  </div>
                  <p className="mt-3 text-lp-ink/60">Meaningful content strategies that build trust and stay relevant.</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold">Explore Service <Arrow className="transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            </Reveal>

            {/* 03 — lilac */}
            <Reveal className="md:col-span-6 lg:col-span-4">
              <Link href={landingPathFor("social-media-agency")} className="group relative flex h-full min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-lp-lilac p-8 text-lp-ink">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-lp-ink/50">03</span>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-lp-ink text-lp-cream transition-transform group-hover:-rotate-45"><Arrow /></span>
                </div>
                <div className="my-6 overflow-hidden rounded-full">
                  <img src={LANDING_IMG.digital.mgmt} alt="Two colleagues reviewing work on a laptop" className="lp-img-zoom aspect-[2/1] w-full object-cover" loading="lazy" />
                </div>
                <div>
                  <h3 className="text-3xl font-black tracking-tight">Social Media Management</h3>
                  <p className="mt-3 text-lp-ink/60">A dedicated team managing your channels with consistency and care.</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold">Explore Service <Arrow /></span>
                </div>
              </Link>
            </Reveal>

            {/* 04 — vertical 9:16 */}
            <Reveal className="md:col-span-5 lg:col-span-3" delay={100}>
              <Link href={landingPathFor("reels-shorts")} className="group relative block h-full min-h-[460px] overflow-hidden rounded-[32px]">
                <img src={LANDING_IMG.digital.reels} alt="Creator filming with a smartphone gimbal" className="lp-img-zoom absolute inset-0 h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                <span className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] backdrop-blur">
                  <span className="animate-lp-rec h-2 w-2 rounded-full bg-red-500" /> 04 · 9:16
                </span>
                <div className="absolute bottom-0 p-6">
                  <h3 className="text-3xl font-black leading-none tracking-tight">Reels &amp; Shorts Marketing</h3>
                  <p className="mt-3 text-sm text-lp-cream/70">Short-form video built to capture attention.</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-lp-lav">Explore Service <Arrow /></span>
                </div>
              </Link>
            </Reveal>

            {/* 05 — cinematic dark */}
            <Reveal className="md:col-span-7 lg:col-span-5" delay={200}>
              <Link href={landingPathFor("video-editing")} className="group relative block h-full min-h-[460px] overflow-hidden rounded-[32px] border border-lp-cream/10">
                <img src={LANDING_IMG.digital.video} alt="Two editors working on a video edit" className="lp-img-zoom absolute inset-0 h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-r from-lp-ink via-lp-ink/70 to-lp-ink/10" />
                <div className="relative flex h-full flex-col justify-between p-8">
                  <span className="font-mono text-xs text-lp-lav">05 / POST-PRODUCTION</span>
                  <div className="max-w-xs">
                    <h3 className="text-4xl font-black tracking-tight">Video Editing</h3>
                    <p className="mt-3 text-lp-cream/65">Raw footage turned into polished, platform-ready stories.</p>
                    <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-lp-lav">Explore Service <Arrow className="transition-transform group-hover:translate-x-1" /></span>
                  </div>
                  <div className="mt-6 flex h-6 gap-1">
                    {[18, 26, 14, 30, 12].map((w, i) => (
                      <span key={i} className="h-full rounded-sm bg-lp-lav/70" style={{ width: `${w}%` }} />
                    ))}
                  </div>
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 04 SELECTED WORK */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-lp-ink/50">04 — Selected Work</Eyebrow>
              <h2 className="mt-6 text-5xl font-black tracking-[-0.045em] md:text-8xl">Real brands. Real work.</h2>
            </div>
            <PlaceholderTag className="w-fit bg-lp-lilac text-lp-ink/60" />
          </Reveal>
          <div className="mt-16 grid gap-x-6 gap-y-12 md:grid-cols-12">
            {work.map((w, i) => (
              <Reveal key={w.t} className={w.cls} delay={(i % 3) * 100}>
                <a href="#contact" className="group block">
                  <div className="overflow-hidden rounded-[24px]">
                    <img src={w.img} alt={w.t} className={`lp-img-zoom w-full object-cover ${w.r}`} loading="lazy" />
                  </div>
                  <div className="mt-5 flex items-center justify-between border-b border-lp-ink/10 pb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-lp-ink/45">{w.c}</p>
                      <h3 className="mt-1 text-2xl font-bold tracking-tight">{w.t}</h3>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-full border border-lp-ink/15 transition-all group-hover:bg-lp-ink group-hover:text-lp-cream"><Arrow /></span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 05 APPROACH — connected system */}
      <section className="relative overflow-hidden bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="text-center">
            <Eyebrow className="justify-center text-lp-lav">05 — Our Approach</Eyebrow>
            <h2 className="mx-auto mt-6 max-w-4xl text-5xl font-black tracking-[-0.045em] md:text-8xl">From ideas to digital impact.</h2>
          </Reveal>
          <div className="relative mt-24">
            <svg className="absolute left-0 top-[44px] hidden h-[120px] w-full lg:block" viewBox="0 0 1200 120" preserveAspectRatio="none" fill="none" aria-hidden>
              <path d="M150 20 C 300 20, 300 100, 450 100 S 600 20, 750 20 S 900 100, 1050 100" stroke="#C6A8FF" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="6 8" />
            </svg>
            <div className="grid gap-14 lg:grid-cols-4 lg:gap-6">
              {stages.map((s, i) => (
                <Reveal key={s.n} delay={i * 130} className={`group text-center ${i % 2 === 1 ? "lg:mt-20" : ""}`}>
                  <div className="relative mx-auto grid h-[88px] w-[88px] place-items-center rounded-full border border-lp-lav/40 bg-lp-ink transition-all duration-500 group-hover:scale-110 group-hover:bg-lp-lav">
                    <span className="absolute inset-2 rounded-full border border-lp-cream/10" />
                    <span className="text-xl font-black text-lp-lav transition-colors group-hover:text-lp-ink">{s.n}</span>
                  </div>
                  <h3 className="mt-8 text-3xl font-bold tracking-tight">{s.t}</h3>
                  <p className="mx-auto mt-3 max-w-[260px] text-lp-cream/55">{s.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 06 TESTIMONIAL */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1200px] px-6 py-32 text-center md:px-10 md:py-48">
          <Reveal>
            <Eyebrow className="justify-center text-lp-ink/50">06 — Testimonial</Eyebrow>
            <h2 className="mt-6 text-4xl font-black tracking-[-0.04em] md:text-6xl">Real relationships. Meaningful progress.</h2>
            <span className="mx-auto mt-14 block h-px w-24 bg-lp-lav" />
            <blockquote className="mt-14 text-3xl font-medium leading-[1.3] tracking-tight md:text-5xl">“{testimonial.quote}”</blockquote>
            <div className="mt-12 flex flex-col items-center gap-2">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-lp-lilac text-lg font-black">{testimonial.initials}</span>
              <p className="mt-2 font-bold">{testimonial.name}</p>
              <p className="text-sm text-lp-ink/55">{testimonial.role}</p>
              <PlaceholderTag className="mt-2 border border-lp-ink/15 text-lp-ink/45">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section data-light-surface className="border-t border-lp-ink/10 bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-ink/50">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">Good to know.</h2>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <FAQ items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA — lavender + geometric */}
      <section data-light-surface id="contact" className="relative overflow-hidden bg-lp-lav text-lp-ink">
        <svg className="pointer-events-none absolute -right-40 top-1/2 h-[900px] w-[900px] -translate-y-1/2 opacity-40" viewBox="0 0 400 400" fill="none" aria-hidden>
          {[40, 80, 120, 160, 200].map((r) => (
            <circle key={r} cx="200" cy="200" r={r - 2} stroke="#110D19" strokeOpacity="0.35" strokeWidth="0.6" />
          ))}
          <line x1="0" y1="200" x2="400" y2="200" stroke="#110D19" strokeOpacity="0.3" strokeWidth="0.6" />
          <line x1="200" y1="0" x2="200" y2="400" stroke="#110D19" strokeOpacity="0.3" strokeWidth="0.6" />
          <circle cx="200" cy="40" r="5" fill="#110D19" />
          <circle cx="320" cy="200" r="4" fill="#110D19" />
        </svg>
        <div className="relative mx-auto max-w-[1440px] px-6 py-32 md:px-10 md:py-48">
          <Reveal>
            <Eyebrow className="text-lp-ink/60" dot={false}>Let&apos;s talk growth</Eyebrow>
            <h2 className="mt-8 max-w-5xl text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[120px]">
              Your business has somewhere to go. Let&apos;s take it there.
            </h2>
            <div className="mt-14 flex flex-wrap items-center gap-8">
              <Btn href="/contact" variant="dark">Let&apos;s Talk Growth</Btn>
              <div className="flex flex-wrap gap-2">
                {(["social-media-marketing", "content-marketing", "reels-shorts", "video-editing"] as const).map((k) => (
                  <Link key={k} href={landingPathFor(k)} className="rounded-full border border-lp-ink/20 px-4 py-2 text-xs font-bold transition-colors hover:bg-lp-ink hover:text-lp-cream">
                    {k === "social-media-marketing" ? "Social" : k === "content-marketing" ? "Content" : k === "reels-shorts" ? "Reels & Shorts" : "Video Editing"}
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="digital-marketing-agency" />
    </div>
  );
}

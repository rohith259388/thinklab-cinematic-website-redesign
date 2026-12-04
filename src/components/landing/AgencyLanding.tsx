'use client';

import { LANDING_IMG } from "@/lib/landing-pages";
import { Arrow, Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(2);

const caps = [
  { n: "01", t: "Brand Discovery", d: "We get to know your business, audience, competitors and voice before we create anything.", img: LANDING_IMG.agency.cap1 },
  { n: "02", t: "Strategic Direction", d: "A social strategy aligned with your business goals — platforms, pillars, tone and rhythm.", img: LANDING_IMG.agency.cap2 },
  { n: "03", t: "Creative Execution", d: "Design, copy, photography and video produced by a team that understands your brand.", img: LANDING_IMG.agency.cap3 },
  { n: "04", t: "Continuous Management", d: "Ongoing publishing, community care and refinement — a partner who stays involved.", img: LANDING_IMG.agency.cap4 },
];

const portfolio = [
  { img: LANDING_IMG.agency.p1, t: "Heritage fashion label", c: "Brand Presence", d: "A refined social identity built around editorial portraiture and timeless styling.", cls: "md:col-span-5", ratio: "aspect-[4/5]" },
  { img: LANDING_IMG.agency.p4, t: "Footwear product launch", c: "Launch Campaign", d: "Studio product content and launch storytelling planned for every stage of release.", cls: "md:col-span-7 md:mt-32", ratio: "aspect-[4/3]" },
  { img: LANDING_IMG.agency.p2, t: "Fine dining restaurant", c: "Content & Community", d: "Behind-the-pass content that brings guests closer to the kitchen.", cls: "md:col-span-4", ratio: "aspect-[3/4]" },
  { img: LANDING_IMG.agency.p3, t: "Specialty coffee roaster", c: "Social Management", d: "Craft-focused storytelling and an always-on community approach.", cls: "md:col-span-4 md:mt-24", ratio: "aspect-[3/4]" },
  { img: LANDING_IMG.agency.p5, t: "Fragrance house", c: "Creative Direction", d: "Minimal, luxurious product imagery shaped into a consistent visual language.", cls: "md:col-span-4 md:mt-48", ratio: "aspect-[3/4]" },
];

const timeline = [
  { n: "01", t: "Understand", label: "Weeks 1–2 · Discovery", d: "Workshops, audits and conversations to understand where your brand is today and where it needs to go." },
  { n: "02", t: "Build", label: "Foundation", d: "Strategy, content pillars, visual direction and a calendar — the foundations of your social presence." },
  { n: "03", t: "Execute", label: "Ongoing", d: "Our team produces, publishes and manages content, keeping you informed and involved at every step." },
  { n: "04", t: "Grow", label: "Partnership", d: "Regular reviews and honest conversations about what's working, so the strategy evolves with your business." },
];

const faqs: QA[] = [
  { q: "What makes ThinkLab different from a posting service?", a: "We work as a strategic partner. That means discovery, strategy, creative production and ongoing management — all connected to your business goals rather than just filling a calendar." },
  { q: "Who will I be working with?", a: "You'll work with a dedicated ThinkLab team covering strategy, creative and account management, with a clear point of contact for day-to-day communication." },
  { q: "Do you work with businesses of all sizes?", a: "We work with growing businesses and established brands. What matters most is a shared commitment to building a meaningful, long-term social presence." },
  { q: "How involved will our team need to be?", a: "As involved as you'd like. We handle the heavy lifting, but we value regular check-ins, approvals and your insight into your customers and business." },
  { q: "How do we begin a partnership?", a: "It starts with an introductory call. From there we'll suggest a discovery phase and propose the right scope of work for your goals." },
];

export default function AgencyLanding() {
  return (
    <div className="lp-root">
      {/* HERO — full-width cinematic */}
      <section className="relative h-screen min-h-[680px] overflow-hidden bg-lp-ink">
        <img src={LANDING_IMG.agency.hero} alt="Creative team reviewing a campaign together in a studio" className="animate-lp-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-lp-ink via-lp-ink/55 to-lp-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-lp-ink/80 via-lp-ink/20 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1440px] flex-col justify-end px-6 pb-16 md:px-10 md:pb-24">
          <div className="animate-lp-rise max-w-4xl">
            <Eyebrow className="text-lp-lav">Your Social Media Growth Partner</Eyebrow>
            <h1 className="mt-8 text-[12vw] font-black leading-[0.92] tracking-[-0.045em] sm:text-7xl xl:text-[108px]">
              Your brand deserves more than just another post.
            </h1>
          </div>
          <div className="mt-10 flex flex-col gap-8 border-t border-lp-cream/15 pt-8 md:flex-row md:items-center md:justify-between">
            <p className="max-w-xl text-lg leading-relaxed text-lp-cream/75">
              It deserves a presence people recognise, content people engage with and a strategy that moves your business forward.
            </p>
            <Btn>Work With Our Team</Btn>
          </div>
        </div>
      </section>

      {/* 02 INTRO */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <Eyebrow className="text-lp-ink/50">02 — The Agency</Eyebrow>
            <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl">
              Behind every strong social presence is a clear strategy.
            </h2>
            <p className="mt-8 text-lg leading-relaxed text-lp-ink/65">
              ThinkLab is a team of strategists, creatives and social specialists who work alongside your business. We bring structure, ideas and execution together — so your brand shows up with purpose and consistency.
            </p>
            <ul className="mt-10 space-y-4 border-t border-lp-ink/15 pt-8">
              {["A dedicated team that knows your brand", "Strategy connected to business goals", "Creative production under one roof"].map((x) => (
                <li key={x} className="flex items-center gap-4 font-medium">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-lp-lav text-[10px]">✓</span>
                  {x}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="lg:col-span-7" delay={150}>
            <div className="group overflow-hidden rounded-[32px]">
              <img src={LANDING_IMG.agency.intro} alt="Team planning a strategy on a glass wall" className="lp-img-zoom aspect-[4/3] w-full object-cover lg:aspect-[6/5]" loading="lazy" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 03 CAPABILITIES */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="grid gap-8 md:grid-cols-2 md:items-end">
            <div>
              <Eyebrow className="text-lp-lav">03 — Capabilities</Eyebrow>
              <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-8xl">Strategy meets creativity.</h2>
            </div>
            <p className="max-w-md text-lp-cream/60 md:justify-self-end">Four capabilities, one connected team. Hover to see the people and moments behind each stage.</p>
          </Reveal>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {caps.map((c, i) => (
              <Reveal key={c.n} delay={i * 90}>
                <article className="group relative flex h-[440px] flex-col justify-between overflow-hidden rounded-[28px] border border-lp-cream/10 bg-lp-ink-2 p-8">
                  <img src={c.img} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-0 transition-all duration-700 group-hover:scale-100 group-hover:opacity-60" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-lp-ink via-lp-ink/60 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
                  <div className="relative flex items-center justify-between">
                    <span className="text-5xl font-black tracking-tighter text-lp-lav">{c.n}</span>
                    <span className="grid h-11 w-11 place-items-center rounded-full border border-lp-cream/20 transition-all duration-500 group-hover:rotate-[-45deg] group-hover:border-lp-lav group-hover:bg-lp-lav group-hover:text-lp-ink">
                      <Arrow />
                    </span>
                  </div>
                  <div className="relative">
                    <h3 className="text-3xl font-bold tracking-tight">{c.t}</h3>
                    <p className="mt-4 text-sm leading-relaxed text-lp-cream/60 transition-colors group-hover:text-lp-cream/85">{c.d}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 PORTFOLIO */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-4xl">
              <Eyebrow className="text-lp-ink/50">04 — Client Portfolio</Eyebrow>
              <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl">
                Different brands. Different stories. One creative approach.
              </h2>
            </div>
            <PlaceholderTag className="w-fit bg-lp-lilac text-lp-ink/60" />
          </Reveal>
          <div className="mt-20 grid gap-x-6 gap-y-16 md:grid-cols-12">
            {portfolio.map((p, i) => (
              <Reveal key={p.t} className={p.cls} delay={(i % 3) * 120}>
                <a href="#contact" className="group block">
                  <div className="relative overflow-hidden rounded-[24px]">
                    <img src={p.img} alt={p.t} className={`lp-img-zoom w-full object-cover ${p.ratio}`} loading="lazy" />
                    <span className="absolute left-5 top-5 rounded-full bg-lp-cream/90 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] backdrop-blur">{p.c}</span>
                  </div>
                  <div className="mt-6 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight md:text-3xl">{p.t}</h3>
                      <p className="mt-2 max-w-md text-lp-ink/60">{p.d}</p>
                    </div>
                    <span className="mt-1 text-sm font-bold text-lp-ink/40">0{i + 1}</span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 05 PROCESS — vertical timeline */}
      <section className="bg-lp-ink-2">
        <div className="mx-auto grid max-w-[1440px] gap-16 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Eyebrow className="text-lp-lav">05 — Collaboration</Eyebrow>
              <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl">A partnership built around progress.</h2>
              <p className="mt-8 max-w-md text-lp-cream/60">Clear stages, honest communication and a team that stays close to your business long after launch.</p>
            </div>
          </Reveal>
          <div className="relative lg:col-span-6 lg:col-start-7">
            <div className="absolute bottom-6 left-[27px] top-6 w-px bg-gradient-to-b from-lp-lav via-lp-cream/20 to-transparent" />
            {timeline.map((s, i) => (
              <Reveal key={s.n} delay={i * 100} className="relative pb-16 pl-24 last:pb-0">
                <span className="absolute left-0 top-0 grid h-14 w-14 place-items-center rounded-full border border-lp-lav/40 bg-lp-ink text-sm font-bold text-lp-lav">{s.n}</span>
                <p className="pt-1 text-[11px] font-bold uppercase tracking-[0.25em] text-lp-cream/40">{s.label}</p>
                <h3 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">{s.t}</h3>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-lp-cream/60">{s.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 06 TESTIMONIAL */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="relative overflow-hidden rounded-[40px] bg-lp-lilac px-8 py-16 md:px-20 md:py-24">
            <span aria-hidden className="absolute -right-6 -top-20 text-[340px] font-black leading-none text-lp-lav/60 md:text-[480px]">”</span>
            <Eyebrow className="relative text-lp-ink/50">06 — Client Testimonial</Eyebrow>
            <h2 className="relative mt-6 max-w-2xl text-4xl font-black tracking-[-0.04em] md:text-6xl">Good partnerships create better outcomes.</h2>
            <blockquote className="relative mt-14 max-w-4xl text-2xl font-medium leading-[1.35] md:text-4xl">“{testimonial.quote}”</blockquote>
            <div className="relative mt-12 flex flex-wrap items-center gap-5">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-lp-ink text-lp-cream">{testimonial.initials}</span>
              <div>
                <p className="font-bold">{testimonial.name}</p>
                <p className="text-sm text-lp-ink/55">{testimonial.role}</p>
              </div>
              <PlaceholderTag className="border border-lp-ink/15 text-lp-ink/50">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 pb-28 md:px-10 md:pb-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-ink/50">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">Good to know.</h2>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <FAQ items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA */}
      <section id="contact" className="lp-grain relative overflow-hidden bg-[#1b1229]">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lp-lav/20 blur-[160px]" />
        <div className="relative mx-auto max-w-[1440px] px-6 py-32 text-center md:px-10 md:py-48">
          <Reveal>
            <Eyebrow className="justify-center text-lp-lav">Let&apos;s work together</Eyebrow>
            <h2 className="mx-auto mt-10 max-w-6xl text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[128px]">
              Let&apos;s make your brand the one they remember.
            </h2>
            <div className="mt-14 flex flex-col items-center justify-center gap-6 sm:flex-row">
              <Btn href="/contact">Work With Our Team</Btn>
              <a href="mailto:info@thinklabdigitalsolutions.com" className="border-b border-lp-cream/30 pb-1 text-lp-cream/70 transition-colors hover:border-lp-lav hover:text-lp-lav">info@thinklabdigitalsolutions.com</a>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="social-media-agency" />
    </div>
  );
}

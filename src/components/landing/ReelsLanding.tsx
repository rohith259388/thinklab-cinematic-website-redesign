'use client';

import { useEffect, useState } from "react";
import { LANDING_IMG } from "@/lib/landing-pages";
import { Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(4);

function Timecode() {
  const [f, setF] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setF((x) => x + 1), 1000 / 24);
    return () => clearInterval(id);
  }, []);
  const s = Math.floor(f / 24);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="font-mono tabular-nums">
      00:{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)}:{pad(f % 24)}
    </span>
  );
}

function Play({ size = "md" }: { size?: "md" | "lg" }) {
  const s = size === "lg" ? "h-20 w-20" : "h-12 w-12";
  return (
    <span className={`grid ${s} place-items-center rounded-full bg-lp-cream/15 backdrop-blur-md transition-all duration-500 group-hover:scale-110 group-hover:bg-lp-lav`}>
      <svg viewBox="0 0 24 24" className="ml-0.5 h-1/3 w-1/3 fill-lp-cream transition-colors group-hover:fill-lp-ink"><path d="M7 4.5v15l13-7.5z" /></svg>
    </span>
  );
}

const services = [
  { n: "01", t: "Content Ideation", d: "Concepts and formats built around your audience and what makes them stop.", img: LANDING_IMG.reels.ideation },
  { n: "02", t: "Hook & Script Development", d: "Opening seconds and tight scripts written to hold attention to the final frame.", img: LANDING_IMG.reels.script },
  { n: "03", t: "Reels & Shorts Creation", d: "Filming, directing and editing vertical content that feels native to the feed.", img: LANDING_IMG.reels.creation },
  { n: "04", t: "Platform Optimisation", d: "Formatting, captions, covers and timing tailored for Instagram and YouTube.", img: LANDING_IMG.reels.optimise },
];

const showcase = [
  { img: LANDING_IMG.reels.product1, c: "Product Promotional", t: "Skincare hero product", len: "0:15" },
  { img: LANDING_IMG.reels.lifestyle1, c: "Lifestyle Reel", t: "Colour, confidence, character", len: "0:22" },
  { img: LANDING_IMG.reels.story1, c: "Brand Storytelling", t: "The craft behind the plate", len: "0:45" },
  { img: LANDING_IMG.reels.edu1, c: "Educational Short", t: "Expert tips in under a minute", len: "0:58" },
  { img: LANDING_IMG.reels.product2, c: "Product Promotional", t: "Texture & detail study", len: "0:12" },
  { img: LANDING_IMG.reels.lifestyle2, c: "Lifestyle Reel", t: "Morning ritual, slowed down", len: "0:18" },
  { img: LANDING_IMG.reels.story2, c: "Brand Storytelling", t: "Meet the people behind the bar", len: "0:40" },
  { img: LANDING_IMG.reels.edu2, c: "Educational Short", t: "Conversation clips, repurposed", len: "0:35" },
];

const steps = [
  { n: "01", t: "Understand", d: "Brand, audience, goals and the stories worth telling." },
  { n: "02", t: "Develop", d: "Concepts, hooks, scripts and shot lists ready for production." },
  { n: "03", t: "Produce", d: "Filming and editing with pace, rhythm and polish." },
  { n: "04", t: "Optimise", d: "Platform-ready exports, captions and continuous refinement." },
];

const faqs: QA[] = [
  { q: "Do you film the content or do we provide footage?", a: "Both work. We can plan and film content with you, edit footage you've already captured, or combine the two depending on your goals and resources." },
  { q: "How long should a Reel or Short be?", a: "It depends on the message and platform. We focus on the shortest length that tells the story well — and on making the first few seconds count." },
  { q: "Can one video work on Instagram and YouTube?", a: "Often, yes. We adapt exports, captions, covers and text placement so each version feels at home on its platform." },
  { q: "Do you write the scripts and hooks?", a: "Yes. Hook and script development is a core part of our process, so every video has a clear structure and a strong opening." },
  { q: "How many revisions are included?", a: "We include feedback rounds in every project and agree the details upfront, so you're always comfortable with the final cut." },
];

export default function ReelsLanding() {
  return (
    <div className="lp-root bg-black">
      {/* HERO — full-screen cinematic */}
      <section className="relative h-screen min-h-[700px] overflow-hidden">
        <img src={LANDING_IMG.reels.hero} alt="Videographer operating a cinema camera in a production studio" className="animate-lp-kenburns absolute inset-0 h-full w-full object-cover object-[70%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />
        {/* viewfinder */}
        <div className="pointer-events-none absolute inset-6 hidden md:block md:inset-10 md:top-28">
          {["left-0 top-0 border-l border-t", "right-0 top-0 border-r border-t", "left-0 bottom-0 border-l border-b", "right-0 bottom-0 border-r border-b"].map((c) => (
            <span key={c} className={`absolute h-8 w-8 border-lp-cream/50 ${c}`} />
          ))}
          <div className="absolute right-10 top-4 flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-lp-cream/80">
            <span className="animate-lp-rec h-2.5 w-2.5 rounded-full bg-red-500" /> REC <Timecode />
          </div>
          <div className="absolute bottom-4 right-10 text-xs font-bold tracking-[0.2em] text-lp-cream/50">9:16 · 4K · 24FPS</div>
        </div>
        <div className="relative mx-auto flex h-full max-w-[1440px] items-center px-6 md:px-16">
          <div className="animate-lp-rise max-w-3xl">
            <Eyebrow className="text-lp-lav">Short-Form Video Marketing</Eyebrow>
            <h1 className="mt-8 text-[15vw] font-black leading-[0.86] tracking-[-0.05em] sm:text-8xl xl:text-[140px]">
              Short videos.<br /><span className="text-lp-lav">Big possibilities.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-lp-cream/70">
              In a world that moves fast, your brand has seconds to make an impression. We create short-form video content that captures attention, communicates your message and gives people a reason to watch.
            </p>
            <div className="mt-10">
              <Btn>Create Your Next Reel</Btn>
            </div>
          </div>
        </div>
      </section>

      {/* 02 INTRO — phone frame */}
      <section className="relative overflow-hidden bg-lp-ink">
        <div className="mx-auto grid max-w-[1440px] items-center gap-16 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Eyebrow className="text-lp-lav">02 — Introduction</Eyebrow>
            <h2 className="mt-6 text-6xl font-black leading-[0.88] tracking-[-0.05em] md:text-[120px]">
              The first few seconds <span className="text-lp-lav">change</span> everything.
            </h2>
            <div className="mt-12 grid max-w-2xl gap-8 sm:grid-cols-2">
              <p className="text-lg leading-relaxed text-lp-cream/65">People decide almost instantly whether to keep watching. We design every video around that moment — a strong hook, clear storytelling and a reason to stay.</p>
              <div className="space-y-4 border-l border-lp-cream/15 pl-6">
                {["Hook", "Story", "Payoff"].map((w, i) => (
                  <div key={w} className="flex items-baseline gap-4">
                    <span className="text-xs font-bold text-lp-lav">0{i + 1}</span>
                    <span className="text-2xl font-bold">{w}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal className="flex justify-center lg:col-span-5" delay={150}>
            <div className="relative">
              <div className="absolute -inset-10 rounded-full bg-lp-lav/20 blur-[80px]" />
              <div className="relative w-[280px] rounded-[48px] border-[10px] border-[#1d1726] bg-black p-1 shadow-2xl shadow-black md:w-[320px]">
                <div className="absolute left-1/2 top-3 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
                <div className="group relative aspect-[9/19] overflow-hidden rounded-[38px]">
                  <img src={LANDING_IMG.reels.phone} alt="Creator filming vertical video on a smartphone gimbal" className="lp-img-zoom h-full w-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                  <div className="absolute left-4 right-4 top-12 h-0.5 overflow-hidden rounded bg-lp-cream/30">
                    <div className="h-full w-1/3 bg-lp-cream" />
                  </div>
                  <div className="absolute bottom-6 left-5 right-5">
                    <p className="text-sm font-bold">@yourbrand</p>
                    <p className="mt-1 text-xs text-lp-cream/70">Hook in the first second. Story by the third.</p>
                  </div>
                  <div className="absolute inset-0 grid place-items-center"><Play /></div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 03 SERVICES — 9:16 previews */}
      <section className="bg-black">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-lp-lav">03 — Our Services</Eyebrow>
              <h2 className="mt-6 max-w-4xl text-5xl font-black tracking-[-0.045em] md:text-8xl">From the first frame to the final view.</h2>
            </div>
          </Reveal>
          <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s, i) => (
              <Reveal key={s.n} delay={i * 100} className={i % 2 === 1 ? "lg:mt-16" : ""}>
                <article className="group">
                  <div className="relative aspect-[9/16] overflow-hidden rounded-[24px]">
                    <img src={s.img} alt={s.t} className="lp-img-zoom h-full w-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                    <span className="absolute left-5 top-5 text-6xl font-black tracking-tighter text-lp-cream/90">{s.n}</span>
                    <div className="absolute bottom-0 p-6">
                      <h3 className="text-2xl font-bold tracking-tight">{s.t}</h3>
                      <p className="mt-3 max-h-0 overflow-hidden text-sm leading-relaxed text-lp-cream/70 opacity-0 transition-all duration-500 group-hover:max-h-32 group-hover:opacity-100">{s.d}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-lp-cream/55 lg:hidden">{s.d}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 SHOWCASE — largest section */}
      <section className="relative bg-lp-ink">
        <div className="mx-auto max-w-[1600px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="mx-auto max-w-5xl text-center">
            <Eyebrow className="justify-center text-lp-lav">04 — Video Showcase</Eyebrow>
            <h2 className="mt-6 text-5xl font-black leading-[0.92] tracking-[-0.045em] md:text-[104px]">
              Made to catch the eye. <span className="text-lp-cream/40">Created to hold attention.</span>
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {["Product Promotional", "Lifestyle Reels", "Brand Storytelling", "Educational Shorts"].map((c) => (
                <span key={c} className="rounded-full border border-lp-cream/15 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-lp-cream/70">{c}</span>
              ))}
            </div>
            <PlaceholderTag className="mt-6 text-lp-cream/40">Sample formats · replace with client work</PlaceholderTag>
          </Reveal>
          <div className="mt-20 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            {[0, 1, 2, 3].map((col) => (
              <div key={col} className={`flex flex-col gap-4 md:gap-5 ${col === 1 ? "md:mt-24" : col === 2 ? "md:-mt-10" : col === 3 ? "md:mt-40" : ""}`}>
                {[showcase[col], showcase[col + 4]].map((v, k) => (
                  <Reveal key={v.t} delay={(col * 2 + k) * 60}>
                    <a href="#contact" className="group relative block aspect-[9/16] overflow-hidden rounded-[22px] md:rounded-[28px]">
                      <img src={v.img} alt={v.t} className="lp-img-zoom h-full w-full object-cover" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/30" />
                      <div className="absolute left-4 right-4 top-4 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.15em] md:left-5 md:right-5 md:top-5">
                        <span className="rounded-full bg-black/40 px-3 py-1.5 backdrop-blur">{v.c}</span>
                        <span className="font-mono">{v.len}</span>
                      </div>
                      <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-500 group-hover:opacity-100"><Play size="lg" /></div>
                      <h3 className="absolute bottom-4 left-4 right-4 text-base font-bold leading-tight md:bottom-6 md:left-5 md:text-xl">{v.t}</h3>
                    </a>
                  </Reveal>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 PROCESS — film strip timeline */}
      <section className="bg-black">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal>
            <Eyebrow className="text-lp-lav">05 — Production Process</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.045em] md:text-8xl">From concept to content.</h2>
          </Reveal>
          <Reveal className="mt-16 overflow-hidden rounded-[20px] bg-[#16111f]" delay={100}>
            <div className="film-holes h-5 bg-[#241c31]" />
            <div className="grid divide-lp-cream/10 md:grid-cols-4 md:divide-x">
              {steps.map((s) => (
                <div key={s.n} className="group relative border-b border-lp-cream/10 p-8 transition-colors duration-500 hover:bg-lp-lav hover:text-lp-ink md:border-b-0 md:p-10">
                  <div className="flex items-center justify-between text-xs font-bold tracking-[0.2em] text-lp-cream/40 group-hover:text-lp-ink/60">
                    <span>SCENE {s.n}</span>
                    <span className="font-mono">TAKE 1</span>
                  </div>
                  <p className="mt-16 text-7xl font-black tracking-tighter text-lp-lav group-hover:text-lp-ink">{s.n}</p>
                  <h3 className="mt-4 text-3xl font-bold tracking-tight">{s.t}</h3>
                  <p className="mt-3 text-lp-cream/55 group-hover:text-lp-ink/70">{s.d}</p>
                </div>
              ))}
            </div>
            <div className="film-holes h-5 bg-[#241c31]" />
          </Reveal>
        </div>
      </section>

      {/* 06 TESTIMONIAL — dark cinematic */}
      <section className="relative overflow-hidden bg-lp-ink">
        <div className="absolute inset-x-0 top-0 h-16 bg-black md:h-24" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-black md:h-24" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lp-lav/10 blur-[120px]" />
        <div className="relative mx-auto max-w-[1100px] px-6 py-40 text-center md:px-10 md:py-56">
          <Reveal>
            <Eyebrow className="justify-center text-lp-lav">06 — Client Feedback</Eyebrow>
            <h2 className="mt-6 text-4xl font-black tracking-[-0.04em] md:text-6xl">Every second should make an impression.</h2>
            <blockquote className="mt-14 text-2xl font-medium leading-[1.35] text-lp-cream/85 md:text-4xl">“{testimonial.quote}”</blockquote>
            <div className="mt-12 flex flex-col items-center gap-2">
              <p className="font-bold">{testimonial.name}</p>
              <p className="text-sm text-lp-cream/50">{testimonial.role}</p>
              <PlaceholderTag className="mt-3 border border-lp-cream/15 text-lp-cream/40">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section className="bg-black">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-lav">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">Good to know.</h2>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <FAQ items={faqs} tone="dark" icons />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA — lavender with camera */}
      <section data-light-surface id="contact" className="relative overflow-hidden bg-lp-lav text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-24 md:px-10 md:py-32 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            <Eyebrow className="text-lp-ink/60" dot={false}>● Action</Eyebrow>
            <h2 className="mt-8 text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[104px]">Your next great idea deserves the spotlight.</h2>
            <div className="mt-12">
              <Btn href="/contact" variant="dark">Create Your Next Reel</Btn>
            </div>
          </Reveal>
          <Reveal className="relative lg:col-span-6" delay={150}>
            <div className="relative rotate-[-3deg] overflow-hidden rounded-[18px] bg-lp-ink p-3 shadow-2xl shadow-lp-ink/40">
              <div className="film-holes mb-3 h-4 bg-lp-ink-3" />
              <img src={LANDING_IMG.reels.cta} alt="Professional video camera" className="aspect-[16/10] w-full rounded-lg object-cover" loading="lazy" />
              <div className="film-holes mt-3 h-4 bg-lp-ink-3" />
            </div>
            <div className="absolute -bottom-6 -left-4 rounded-2xl bg-lp-cream px-5 py-4 shadow-xl">
              <p className="font-mono text-xs text-lp-ink/60">SCENE 01 · TAKE 01</p>
              <p className="text-sm font-bold">Your brand — Action.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="reels-shorts" />
    </div>
  );
}

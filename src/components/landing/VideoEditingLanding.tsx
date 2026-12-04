'use client';

import { useRef, useState } from "react";
import { LANDING_IMG } from "@/lib/landing-pages";
import { Btn, Eyebrow, FAQ, landingTestimonial, NextService, Reveal, type QA } from "./ui";

const testimonial = landingTestimonial(1);

function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const caps = [
  { t: "Video Editing", tag: "V1 · CUT", d: "Story-led structure, pacing and rhythm that keep viewers engaged.", img: LANDING_IMG.editing.cut },
  { t: "Colour Correction", tag: "LUT · GRADE", d: "Balanced, consistent colour and a considered look for every scene.", img: LANDING_IMG.editing.colour },
  { t: "Sound Design", tag: "A1–A4 · MIX", d: "Clean dialogue, music and sound effects mixed for clarity and mood.", img: LANDING_IMG.editing.sound },
  { t: "Motion Graphics", tag: "FX · TITLES", d: "Animated titles, lower thirds and brand elements that add polish.", img: LANDING_IMG.editing.motion },
  { t: "Captions & Subtitles", tag: "SRT · TEXT", d: "Accurate, readable captions styled to match your brand.", img: LANDING_IMG.editing.captions },
  { t: "Platform Formatting", tag: "16:9 · 9:16 · 1:1", d: "Exports tailored for YouTube, Reels, Shorts, LinkedIn and web.", img: LANDING_IMG.editing.format },
];

const projects = [
  { img: LANDING_IMG.editing.showcase, t: "Live performance film", c: "Music · Narrative edit" },
  { img: LANDING_IMG.editing.still1, t: "On-location shoot", c: "Commercial · Colour" },
  { img: LANDING_IMG.editing.still2, t: "Studio production day", c: "Brand film · Sound" },
  { img: LANDING_IMG.editing.still3, t: "Cinematic portrait session", c: "Short film · Grade" },
];

const workflow = [
  { n: "01", t: "Receive Footage", d: "Secure transfer, organisation and review of every clip and asset.", tc: "00:00" },
  { n: "02", t: "Structure the Edit", d: "Assembly and rough cut that shapes the story and pacing.", tc: "00:15" },
  { n: "03", t: "Refine the Details", d: "Colour, sound, graphics and captions — polished frame by frame.", tc: "00:30" },
  { n: "04", t: "Deliver the Final Cut", d: "Platform-ready exports, delivered in the formats you need.", tc: "00:45" },
];

const faqs: QA[] = [
  { q: "What types of videos do you edit?", a: "Brand films, social content, promotional videos, interviews, events, product videos, YouTube content and more. If it starts as raw footage, we can shape it into a finished story." },
  { q: "How do I send you my footage?", a: "We'll share a secure upload link or work with your preferred cloud storage. We'll also confirm file formats and organisation before the edit begins." },
  { q: "Do you provide colour grading and sound mixing?", a: "Yes. Colour correction, grading and sound design are part of our capabilities and can be included in any editing project." },
  { q: "Can you deliver multiple formats from one edit?", a: "Absolutely. We can deliver horizontal, vertical and square versions, along with captioned and caption-free exports." },
  { q: "How many revisions are included?", a: "Revision rounds are agreed upfront for each project so you have clear opportunities to review and refine the final cut." },
];

function BeforeAfter() {
  const [pos, setPos] = useState(50);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);

  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };

  const p = projects[active];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-9">
        <div
          ref={ref}
          className="relative aspect-video cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[20px] bg-black"
          onPointerDown={(e) => {
            drag.current = true;
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
            move(e.clientX);
          }}
          onPointerMove={(e) => drag.current && move(e.clientX)}
          onPointerUp={() => (drag.current = false)}
          onPointerLeave={() => (drag.current = false)}
        >
          <img src={p.img} alt={p.t} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
            <img
              src={p.img}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              style={{ filter: "saturate(0.25) contrast(0.72) brightness(1.18)" }}
              draggable={false}
            />
          </div>
          <div className="absolute inset-y-0 w-px bg-lp-cream" style={{ left: `${pos}%` }}>
            <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-lp-cream text-xs font-black text-lp-ink shadow-xl">⟷</span>
          </div>
          <span className="absolute left-5 top-5 rounded-full bg-black/60 px-3 py-1.5 font-mono text-[11px] tracking-wider backdrop-blur">LOG · UNGRADED</span>
          <span className="absolute right-5 top-5 rounded-full bg-lp-lav px-3 py-1.5 font-mono text-[11px] tracking-wider text-lp-ink">GRADED</span>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-lp-lav">{p.c}</p>
              <p className="mt-1 text-xl font-bold md:text-2xl">{p.t}</p>
            </div>
            <p className="hidden font-mono text-xs text-lp-cream/60 sm:block">Drag to compare</p>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-lp-cream/40">
          Illustrative demo: the “ungraded” side is simulated with a CSS filter on a licensed stock still. It is not footage from a ThinkLab client project.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:col-span-3 lg:grid-cols-1">
        {projects.map((x, i) => (
          <button
            key={x.t}
            onClick={() => {
              setActive(i);
              setPos(50);
            }}
            className={cn(
              "group relative overflow-hidden rounded-[16px] border text-left transition-all duration-300",
              active === i ? "border-lp-lav" : "border-lp-cream/10 opacity-60 hover:opacity-100"
            )}
          >
            <img src={x.img} alt={x.t} className="lp-img-zoom aspect-[16/9] w-full object-cover lg:aspect-[16/8]" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3">
              <p className="font-mono text-[10px] text-lp-lav">CLIP 0{i + 1}</p>
              <p className="text-sm font-bold leading-tight">{x.t}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function VideoEditingLanding() {
  return (
    <div className="lp-root bg-[#0b0810]">
      {/* HERO — wide cinematic split */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid min-h-screen max-w-[1600px] items-center gap-12 px-6 pb-16 pt-32 md:px-10 lg:grid-cols-12">
          <div className="animate-lp-rise lg:col-span-5">
            <Eyebrow className="text-lp-lav">Professional Video Editing</Eyebrow>
            <h1 className="mt-8 text-[13vw] font-black leading-[0.9] tracking-[-0.05em] sm:text-7xl xl:text-[100px]">
              Good footage deserves a <span className="text-lp-lav">great finish.</span>
            </h1>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-lp-cream/65">
              Every frame has potential. We turn raw footage into polished visual stories through thoughtful editing, creative transitions and attention to detail.
            </p>
            <div className="mt-10 flex items-center gap-6">
              <Btn>Edit With ThinkLab</Btn>
              <span className="hidden font-mono text-xs text-lp-cream/40 sm:block">// post-production studio</span>
            </div>
          </div>
          <div className="relative lg:col-span-7">
            <div className="relative overflow-hidden rounded-[24px] border border-lp-cream/10">
              <img src={LANDING_IMG.editing.hero} alt="Video editor working at a multi-monitor colour grading workstation" className="animate-lp-kenburns aspect-[4/3] w-full object-cover lg:aspect-[16/12]" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0810] via-transparent to-transparent" />
              {/* timeline UI */}
              <div className="absolute inset-x-4 bottom-4 rounded-xl border border-lp-cream/10 bg-black/70 p-4 backdrop-blur-md">
                <div className="mb-3 flex justify-between font-mono text-[10px] text-lp-cream/40">
                  {["00:00", "00:10", "00:20", "00:30", "00:40"].map((t) => <span key={t}>{t}</span>)}
                </div>
                <div className="relative space-y-1.5">
                  <div className="flex gap-1"><span className="w-6 font-mono text-[9px] text-lp-cream/40">V2</span><div className="h-3 w-[20%] rounded-sm bg-lp-lav/40" /><div className="ml-[30%] h-3 w-[15%] rounded-sm bg-lp-lav/40" /></div>
                  <div className="flex gap-1"><span className="w-6 font-mono text-[9px] text-lp-cream/40">V1</span><div className="h-4 w-[28%] rounded-sm bg-lp-lav" /><div className="h-4 w-[22%] rounded-sm bg-lp-lav/80" /><div className="h-4 w-[30%] rounded-sm bg-lp-lav" /></div>
                  <div className="flex gap-1"><span className="w-6 font-mono text-[9px] text-lp-cream/40">A1</span><div className="h-3 w-[85%] rounded-sm bg-lp-cream/25" /></div>
                  <span className="absolute -top-1 bottom-0 left-[46%] w-px bg-red-400"><span className="absolute -left-1 -top-1 h-2 w-2 rotate-45 bg-red-400" /></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 INTRO */}
      <section className="relative">
        <Reveal>
          <div className="group relative h-[70vh] overflow-hidden md:h-[90vh]">
            <img src={LANDING_IMG.editing.intro} alt="Editing suite in a dimly lit studio" className="lp-img-zoom h-full w-full object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b0810]/95 via-[#0b0810]/60 to-transparent" />
            <div className="absolute inset-0 mx-auto flex max-w-[1600px] items-center px-6 md:px-10">
              <div className="max-w-xl">
                <Eyebrow className="text-lp-lav">02 — Introduction</Eyebrow>
                <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-8xl">The difference is in the details.</h2>
                <p className="mt-8 text-lg leading-relaxed text-lp-cream/70">
                  A cut a few frames earlier. A colour that feels just right. Sound that sits perfectly under the story. These small decisions are what turn good footage into work people remember.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 03 CAPABILITIES */}
      <section>
        <div className="mx-auto max-w-[1600px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-lp-lav">03 — Our Capabilities</Eyebrow>
              <h2 className="mt-6 text-5xl font-black tracking-[-0.045em] md:text-8xl">Every frame has a purpose.</h2>
            </div>
            <p className="max-w-sm font-mono text-xs leading-relaxed text-lp-cream/40">06 capabilities · one finishing pipeline · delivered in every format you need</p>
          </Reveal>
          <div className="mt-16 grid gap-px overflow-hidden rounded-[24px] border border-lp-cream/10 bg-lp-cream/10 sm:grid-cols-2 lg:grid-cols-3">
            {caps.map((c, i) => (
              <Reveal key={c.t} delay={(i % 3) * 90}>
                <article className="group h-full bg-[#0f0b16] p-5 transition-colors duration-500 hover:bg-lp-ink-2">
                  <div className="relative overflow-hidden rounded-[14px]">
                    <img src={c.img} alt={c.t} className="lp-img-zoom aspect-[16/10] w-full object-cover grayscale-[60%] transition-[filter] duration-700 group-hover:grayscale-0" loading="lazy" />
                    <span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-lp-lav backdrop-blur">{c.tag}</span>
                  </div>
                  <div className="flex items-start justify-between gap-4 px-2 pb-3 pt-6">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">{c.t}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-lp-cream/55">{c.d}</p>
                    </div>
                    <span className="font-mono text-xs text-lp-cream/30">0{i + 1}</span>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 BEFORE / AFTER */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1600px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="mb-14">
            <Eyebrow className="text-lp-lav">04 — Showcase</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.045em] md:text-8xl">
              Raw moments. <span className="text-lp-lav">Refined stories.</span>
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <BeforeAfter />
          </Reveal>
        </div>
      </section>

      {/* 05 WORKFLOW */}
      <section>
        <div className="mx-auto max-w-[1600px] px-6 py-28 md:px-10 md:py-40">
          <Reveal>
            <Eyebrow className="text-lp-lav">05 — Editing Workflow</Eyebrow>
            <h2 className="mt-6 max-w-5xl text-5xl font-black tracking-[-0.045em] md:text-8xl">Your vision. Our creative execution.</h2>
          </Reveal>
          <Reveal className="mt-20" delay={100}>
            {/* ruler */}
            <div className="relative hidden h-8 md:block">
              <div className="absolute inset-x-0 bottom-0 h-px bg-lp-cream/20" />
              {Array.from({ length: 61 }).map((_, i) => (
                <span key={i} className="absolute bottom-0 w-px bg-lp-cream/25" style={{ left: `${(i / 60) * 100}%`, height: i % 15 === 0 ? 20 : i % 5 === 0 ? 12 : 6 }} />
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-4 md:gap-0">
              {workflow.map((w, i) => (
                <div key={w.n} className="group relative border-lp-cream/10 pt-8 md:border-l md:px-8 md:first:border-l-0 md:first:pl-0">
                  <p className="font-mono text-xs text-lp-lav">TC {w.tc}:00</p>
                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-lp-cream/10">
                    <div className="h-full rounded-full bg-lp-lav transition-all duration-700 group-hover:w-full" style={{ width: `${(i + 1) * 25}%` }} />
                  </div>
                  <p className="mt-10 text-6xl font-black tracking-tighter text-lp-cream/15 transition-colors duration-500 group-hover:text-lp-lav">{w.n}</p>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight">{w.t}</h3>
                  <p className="mt-3 max-w-xs text-lp-cream/55">{w.d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 06 TESTIMONIAL */}
      <section className="bg-[#1b1229]">
        <div className="mx-auto grid max-w-[1600px] gap-12 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-lav">06 — Testimonial</Eyebrow>
            <h2 className="mt-6 text-4xl font-black tracking-[-0.04em] md:text-6xl">When every detail comes together.</h2>
          </Reveal>
          <Reveal className="border-l border-lp-lav/30 pl-8 lg:col-span-7 lg:col-start-6 md:pl-12" delay={100}>
            <blockquote className="text-2xl font-medium leading-[1.35] text-lp-cream/85 md:text-4xl">“{testimonial.quote}”</blockquote>
            <div className="mt-10 flex flex-wrap items-center gap-4 font-mono text-sm">
              <span className="text-lp-cream">{testimonial.name}</span>
              <span className="text-lp-cream/30">/</span>
              <span className="text-lp-cream/50">{testimonial.role}</span>
              <span className="text-lp-cream/30">/</span>
              <span className="text-lp-lav/70">{testimonial.note}</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section>
        <div className="mx-auto grid max-w-[1600px] gap-12 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Eyebrow className="text-lp-lav">07 — FAQ</Eyebrow>
            <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">Good to know.</h2>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <FAQ items={faqs} tone="dark" />
          </Reveal>
        </div>
      </section>

      {/* 08 CTA */}
      <section id="contact" className="relative overflow-hidden">
        <img src={LANDING_IMG.editing.cta} alt="Colour grading software on a monitor" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-[#0b0810]/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0810] via-transparent to-[#0b0810]" />
        <div className="relative mx-auto max-w-[1600px] px-6 py-36 md:px-10 md:py-56">
          <Reveal>
            <p className="font-mono text-xs tracking-[0.2em] text-lp-lav">● FINAL CUT — READY TO EXPORT</p>
            <h2 className="mt-8 max-w-5xl text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[128px]">Let&apos;s make every frame count.</h2>
            <div className="mt-14">
              <Btn href="/contact">Edit With ThinkLab</Btn>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="video-editing" />
    </div>
  );
}

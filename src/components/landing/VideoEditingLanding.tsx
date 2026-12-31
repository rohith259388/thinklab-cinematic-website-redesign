'use client';

import { MoveHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { LANDING_IMG } from "@/lib/landing-pages";
import { Btn, Eyebrow, FAQ, landingTestimonial, NextService, PlaceholderTag, Reveal, type QA } from "./ui";
import WallHero from "./WallHero";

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
  { n: "03", t: "Refine the Details", d: "Colour, sound, graphics and captions, polished frame by frame.", tc: "00:30" },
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
          className="relative aspect-video cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[28px] bg-black text-lp-cream"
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
            <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-lp-cream text-xs font-black text-lp-ink shadow-xl"><MoveHorizontal size={20} aria-hidden="true" /></span>
          </div>
          <span className="absolute left-5 top-5 rounded-full bg-black/60 px-3 py-1.5 font-mono text-xs tracking-wider backdrop-blur">LOG · UNGRADED</span>
          <span className="absolute right-5 top-5 rounded-full bg-lp-lav px-3 py-1.5 font-mono text-xs tracking-wider text-lp-ink">GRADED</span>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-lp-lav">{p.c}</p>
              <p className="mt-1 text-xl font-bold md:text-2xl">{p.t}</p>
            </div>
            <p className="hidden font-mono text-xs text-lp-cream/60 sm:block">Drag to compare</p>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-lp-ink/60">
          Illustrative demo: the “ungraded” side is simulated with a CSS filter on a licensed stock still. It is not footage from a Thinklab Digital Solutions client project.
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
              "group relative overflow-hidden rounded-[18px] border-2 text-left text-lp-cream transition-all duration-300",
              active === i ? "border-[#5436d2]" : "border-transparent brightness-75 hover:brightness-100"
            )}
          >
            <img src={x.img} alt={x.t} className="lp-img-zoom aspect-[16/9] w-full object-cover lg:aspect-[16/8]" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3">
              <p className="font-mono text-xs text-lp-lav">CLIP 0{i + 1}</p>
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
    <div className="lp-root">
      <WallHero
        wall="video-editing"
        title="Professional Video"
        accent="Editing"
        lead="Good footage deserves a great finish. We turn raw footage into polished visual stories through thoughtful editing, creative transitions and attention to detail."
        cta="Edit With Us"
      />

      {/* 02 INTRO */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-6 pb-24 pt-14 md:px-10 md:pb-32 md:pt-20 lg:grid-cols-12 lg:items-center lg:gap-16">
          <Reveal className="lg:col-span-5">
            <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.035em] md:text-7xl">The difference is in the details.</h2>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-lp-ink/65">
              A cut a few frames earlier. A colour that feels just right. Sound that sits perfectly under the story. These small decisions are what turn good footage into work people remember.
            </p>
          </Reveal>
          <Reveal className="lg:col-span-7" delay={150}>
            <div className="group overflow-hidden rounded-[28px]">
              <img src={LANDING_IMG.editing.intro} alt="Editing suite in a dimly lit studio" className="lp-img-zoom aspect-[5/4] w-full object-cover" loading="lazy" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 03 CAPABILITIES */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-5xl font-black tracking-[-0.035em] md:text-8xl">Every frame has a purpose.</h2>
            </div>
            <p className="max-w-sm text-lp-cream/60">Six capabilities · one finishing pipeline · delivered in every format you need</p>
          </Reveal>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {caps.map((c, i) => (
              <Reveal key={c.t} delay={(i % 3) * 90}>
                <article className="group h-full rounded-[28px] border border-lp-cream/10 bg-lp-ink-2 p-4 transition-colors duration-500 hover:border-lp-lav/50">
                  <div className="relative overflow-hidden rounded-[18px]">
                    <img src={c.img} alt={c.t} className="lp-img-zoom aspect-[16/10] w-full object-cover grayscale-[60%] transition-[filter] duration-700 group-hover:grayscale-0" loading="lazy" />
                    <span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-1 font-mono text-xs text-lp-lav backdrop-blur">{c.tag}</span>
                  </div>
                  <div className="flex items-start justify-between gap-4 px-2 pb-3 pt-6">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">{c.t}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-lp-cream/60">{c.d}</p>
                    </div>
                    <span className="font-mono text-xs text-lp-cream/40">0{i + 1}</span>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 BEFORE / AFTER */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="mb-14">
            <h2 className="text-5xl font-black tracking-[-0.035em] md:text-8xl">
              Raw moments. <span className="text-[#5436d2]">Refined stories.</span>
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <BeforeAfter />
          </Reveal>
        </div>
      </section>

      {/* 05 WORKFLOW */}
      <section className="bg-lp-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal>
            <h2 className="max-w-5xl text-5xl font-black tracking-[-0.035em] md:text-8xl">Your vision. Our creative execution.</h2>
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
      <section data-light-surface className="bg-lp-lilac text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <h2 className="text-5xl font-black tracking-[-0.035em] md:text-6xl">When every detail comes together.</h2>
          </Reveal>
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={120}>
            <blockquote className="text-3xl font-medium leading-[1.25] tracking-tight md:text-[42px]">“{testimonial.quote}”</blockquote>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-lp-lav text-lg font-black">{testimonial.initials}</span>
              <div>
                <p className="font-bold">{testimonial.name}</p>
                <p className="text-sm text-lp-ink/55">{testimonial.role}</p>
              </div>
              <PlaceholderTag className="border border-lp-ink/15 text-lp-ink/50 sm:ml-auto">{testimonial.note}</PlaceholderTag>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 07 FAQ */}
      <section data-light-surface className="bg-lp-cream text-lp-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <h2 className="text-5xl font-black tracking-[-0.035em] md:text-7xl">Good to know.</h2>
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
            <Eyebrow className="justify-center text-lp-ink/60" dot={false}>Final cut · Ready to export</Eyebrow>
            <h2 className="mx-auto mt-8 max-w-5xl text-6xl font-black leading-[0.92] tracking-[-0.045em] md:text-[120px]">Let&apos;s make every frame count.</h2>
            <div className="mt-12 flex justify-center">
              <Btn href="/contact" variant="dark">Edit With Us</Btn>
            </div>
          </Reveal>
        </div>
      </section>

      <NextService current="video-editing" />
    </div>
  );
}

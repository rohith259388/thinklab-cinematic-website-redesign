'use client';

import Link from "next/link";
import { useMemo } from "react";
import { useCanvasContent } from "@/components/cms/Canvas";
import StageSetter from "@/components/experience/StageSetter";
import { CONTACT_META, SERVICES } from "@/lib/content";
import { SERVICE_IMG, type ServiceProject } from "@/lib/landing-pages";
import type { ContentBlock, LiveEntry } from "@/lib/live";
import type { RelatedLinks } from "@/lib/related";
import { normalizeTitle } from "@/lib/seo";
import { Arrow, Btn, Eyebrow, Reveal } from "./ui";

/**
 * A /services/[slug] page in the landing-page design. One template for every service:
 * the entry's own copy (live-content.json) is read into sections by its headings, so the
 * wording on the page is always the service's own.
 */

type Untitled = { why?: string[]; process?: string[] };

/**
 * Hero treatment per service. `untitled` names the few steps the source copy has a
 * paragraph for but no heading, in the order they appear.
 */
const LAYOUT: Record<string, { hero: "arch" | "cinema"; untitled?: Untitled }> = {
  "digital-marketing": { hero: "arch" },
  "website-development": { hero: "cinema" },
  "brand-strategy": { hero: "arch", untitled: { process: ["Brand Positioning"] } },
  "workflow-automation": { hero: "cinema", untitled: { process: ["Workflow Design", "Monitoring & Optimisation"] } },
  "crm-services": { hero: "arch" },
  "strategic-planning": { hero: "cinema" },
  "pr-events": { hero: "arch", untitled: { why: ["Audience Engagement"] } },
};

type Block = ContentBlock & { i: number };
type Group = { heading?: Block; body: Block[] };
type Item = { title?: Block; fallbackTitle?: string; body: Block[] };
type Voice = { quote: Block; name: string; role: string };

const pad = (n: number) => String(n + 1).padStart(2, "0");

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase();

/** A short paragraph with no closing punctuation is a card title ("SEO Services"). */
const isLabel = (b?: Block) => Boolean(b && b.type === "p" && b.text.length <= 48 && !/[.!?:]$/.test(b.text.trim()));

/** Title + description pairs from a section body; anything before the first title is its intro. */
function toItems(body: Block[], fallback: string[] = []) {
  const intro: Block[] = [];
  const items: Item[] = [];
  let used = 0;
  body.forEach((b, k) => {
    if (/^h[3-6]$/.test(b.type)) {
      items.push({ title: b, body: [] });
      return;
    }
    if (b.type !== "p" && b.type !== "li") return;
    const next = body[k + 1];
    if (isLabel(b) && next?.type === "p" && !isLabel(next)) {
      items.push({ title: b, body: [] });
      return;
    }
    const last = items[items.length - 1];
    if (!last) intro.push(b);
    else if (last.body.length && fallback[used]) items.push({ fallbackTitle: fallback[used++], body: [b] });
    else last.body.push(b);
  });
  return { intro, items };
}

/** "Lead text: • one • two Closing sentence." -> lead, bullets and the closing sentence. */
function splitBullets(text: string) {
  if (!text.includes("•")) return { lead: text, bullets: [] as string[], tail: "" };
  const [lead, ...bullets] = text.split(/\s*•\s*/);
  let tail = "";
  const closing = bullets[bullets.length - 1]?.match(/^(.*?[a-z])\s+([A-Z].*)$/);
  if (closing) {
    bullets[bullets.length - 1] = closing[1];
    tail = closing[2];
  }
  return { lead: lead.trim(), bullets: bullets.filter(Boolean), tail };
}

/** The hero shows the opening of the summary; the rest moves to the overview. */
function splitSummary(summary: string) {
  const sentences = summary.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [summary];
  let lead = sentences[0] ?? summary;
  let k = 1;
  while (k < sentences.length && `${lead} ${sentences[k]}`.length <= 230) lead = `${lead} ${sentences[k++]}`;
  return { lead, rest: sentences.slice(k).join(" ") };
}

function parse(blocks: { type: string; text: string }[], summary: string, untitled: Untitled = {}) {
  const groups: Group[] = [{ body: [] }];
  blocks.forEach((b, i) => {
    if (!b.text?.trim()) return;
    const block = { ...b, i };
    if (b.type === "h2") groups.push({ heading: block, body: [] });
    else groups[groups.length - 1].body.push(block);
  });
  const [opening, ...rest] = groups;
  const take = (re: RegExp) => {
    const k = rest.findIndex((g) => re.test(g.heading!.text));
    return k < 0 ? undefined : rest.splice(k, 1)[0];
  };
  const what = take(/what we do/i);
  const why = take(/^why\b/i);
  const voicesGroup = take(/brands that|testimonial|clients? say/i);
  const process = take(/process|how we work/i);
  const solutions = rest.shift();

  const quotes = voicesGroup?.body.filter((b) => b.type === "li") ?? [];
  const voices: Voice[] = [];
  // Each testimonial is three list items: the quote, the name, the role.
  for (let k = 0; k + 2 < quotes.length; k += 3) {
    voices.push({ quote: quotes[k], name: quotes[k + 1].text, role: quotes[k + 2].text });
  }

  return {
    // The first paragraph repeats the summary; "Visit our events page" was a link on the old site.
    opening: opening.body.filter((b) => b.type === "p" && b.text !== summary && b.text !== "Visit our events page"),
    what,
    solutions: solutions && { heading: solutions.heading!, ...toItems(solutions.body) },
    why: why && { heading: why.heading!, ...toItems(why.body, untitled.why) },
    process: process && { heading: process.heading!, ...toItems(process.body, untitled.process) },
    voices: voicesGroup && voices.length ? { heading: voicesGroup.heading!, items: voices } : undefined,
    // Sections added later under a heading this template doesn't know still get shown.
    extra: rest,
  };
}

/** One client card in the projects strip: logo plate, name and what was delivered. */
function ProjectCard({ p, hidden }: { p: ServiceProject; hidden?: boolean }) {
  return (
    <Link
      href={p.href}
      tabIndex={hidden ? -1 : undefined}
      className="group/card flex w-[260px] shrink-0 flex-col rounded-[24px] border border-lp-cream/10 bg-lp-ink p-3 transition-colors duration-500 hover:border-lp-lav/60 md:w-[300px]"
    >
      <span className={`grid h-[132px] place-items-center overflow-hidden rounded-[18px] md:h-[150px] ${p.cover ? "" : "px-6"} ${p.dark || p.cover ? "border border-lp-cream/10 bg-[#0b0910]" : "bg-white"}`}>
        {p.logo && p.cover ? (
          <img src={p.logo} alt={hidden ? "" : p.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover/card:scale-105" />
        ) : p.logo ? (
          <img src={p.logo} alt={hidden ? "" : `${p.title} logo`} loading="lazy" decoding="async" className="max-h-[78px] max-w-[88%] object-contain transition-transform duration-700 group-hover/card:scale-105" />
        ) : (
          <span className="font-lp-serif text-4xl italic tracking-tight text-lp-ink">{p.title}</span>
        )}
      </span>
      <span className="flex items-end justify-between gap-4 px-2 pb-1 pt-4">
        <span className="min-w-0">
          <span className="block truncate text-lg font-bold tracking-tight">{p.title}</span>
          <span className="mt-1 block truncate text-xs text-lp-cream/50">{p.tags}</span>
        </span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-lp-cream/15 transition-all duration-500 group-hover/card:-rotate-45 group-hover/card:border-lp-lav group-hover/card:bg-lp-lav group-hover/card:text-lp-ink">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

export default function ServiceLanding({
  entry: original,
  related,
  projects,
}: {
  entry: LiveEntry;
  related?: RelatedLinks;
  /** Completed projects for this service; `matched: false` means every client (any matches first). */
  projects?: { matched: boolean; items: ServiceProject[] };
}) {
  const canvas = useCanvasContent();
  const entry = canvas.previewId && canvas.page ? { ...original, ...canvas.page } : original;
  const editing = Boolean(canvas.previewId);
  /** Click-to-edit path for a content block in Admin Studio's preview. */
  const ed = (b?: Block) => (editing && b ? { "data-cms-edit": `b:${b.i}` } : {});

  const layout = LAYOUT[entry.slug] ?? LAYOUT["digital-marketing"];
  const doc = useMemo(() => parse(entry.blocks, entry.summary, layout.untitled), [entry.blocks, entry.summary, layout.untitled]);
  const img = SERVICE_IMG[entry.slug];
  const index = SERVICES.findIndex((s) => s.id === entry.slug);
  const service = index < 0 ? undefined : SERVICES[index];
  const next = SERVICES[(index + 1) % SERVICES.length];
  const others = SERVICES.filter((s) => s.id !== entry.slug);

  const title = normalizeTitle(entry.title);
  const cut = title.lastIndexOf(" ");
  const summary = splitSummary(entry.summary);
  const posts = related?.posts ?? [];

  // The strip loops by sliding one copy of the row; short lists repeat so a copy outruns the screen.
  const strip: ServiceProject[] = [];
  while (projects?.items.length && strip.length < 8) strip.push(...projects.items);

  // Section numbers follow the sections this service actually has.
  const order = ["overview", doc.solutions && "solutions", doc.why && "why", doc.process && "process", doc.voices && "voices", posts.length > 0 && "related"].filter(Boolean);
  const no = (key: string) => String(order.indexOf(key) + 2).padStart(2, "0");

  const kicker = (
    <Eyebrow className="text-lp-lav">
      <Link href="/services" className="transition-colors hover:text-lp-cream">Services</Link>
      {service && <span className="text-lp-cream/45">/ {service.index}</span>}
    </Eyebrow>
  );
  const heading = (
    <h1 data-cms-entry="title" className="mt-6 text-[11.5vw] font-black leading-[0.9] tracking-[-0.05em] sm:text-7xl xl:text-[104px]">
      {cut > 0 ? <>{title.slice(0, cut)} <span className="text-lp-lav">{title.slice(cut + 1)}</span></> : title}
    </h1>
  );
  const deck = (className: string) => (
    <p data-cms-entry="summary" className={className}>{summary.lead}</p>
  );

  // Overview copy in reading order: paragraphs, with runs of list items kept together.
  const overview: (Block | Block[])[] = [];
  for (const b of [...(doc.what?.body ?? []), ...doc.opening]) {
    const last = overview[overview.length - 1];
    if (b.type === "li") {
      if (Array.isArray(last)) last.push(b);
      else overview.push([b]);
    } else if (b.type === "p") overview.push(b);
  }

  return (
    <>
      <StageSetter page="services" />
      <div className="lp-root">
        {/* HERO */}
        {layout.hero === "cinema" && img ? (
          <section className="relative flex min-h-screen flex-col justify-end overflow-hidden bg-lp-ink">
            <img src={img.hero} alt={img.heroAlt} className="animate-lp-kenburns absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-lp-ink via-lp-ink/70 to-lp-ink/40" />
            <div className="absolute inset-0 bg-gradient-to-r from-lp-ink/85 via-lp-ink/30 to-transparent" />
            <div className="relative mx-auto w-full max-w-[1440px] px-6 pb-16 pt-40 md:px-10 md:pb-24">
              <div className="animate-lp-rise max-w-5xl">
                {kicker}
                {heading}
              </div>
              <div className="mt-10 flex flex-col gap-8 border-t border-lp-cream/15 pt-8 md:flex-row md:items-center md:justify-between">
                {deck("max-w-xl text-lg leading-relaxed text-lp-cream/80")}
                <Btn href="/contact" className="w-fit shrink-0">Let&apos;s talk about your project</Btn>
              </div>
            </div>
          </section>
        ) : (
          <section className="relative overflow-hidden bg-lp-ink">
            <div className="pointer-events-none absolute right-0 top-0 h-[700px] w-[700px] rounded-full bg-lp-lav/10 blur-[160px]" />
            <div className="relative mx-auto grid min-h-[85vh] max-w-[1440px] gap-12 px-6 pb-20 pt-28 md:px-10 md:pb-24 md:pt-32 lg:grid-cols-12 lg:items-center">
              <div className={`animate-lp-rise ${img ? "lg:col-span-7" : "lg:col-span-12"}`}>
                {kicker}
                {heading}
                <div className="mt-9 grid gap-7 sm:grid-cols-[1fr_auto] sm:items-center">
                  {deck("max-w-lg text-lg leading-relaxed text-lp-cream/65")}
                  <Btn href="/contact" className="w-fit">Let&apos;s talk about your project</Btn>
                </div>
              </div>
              {img && (
                <div className="relative lg:col-span-5">
                  <div className="relative overflow-hidden rounded-t-[200px] rounded-b-[32px]">
                    <img src={img.hero} alt={img.heroAlt} className="animate-lp-kenburns aspect-[4/5] w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-lp-ink/70 via-transparent to-transparent" />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* COMPLETED PROJECTS — scrolling client strip */}
        {strip.length > 0 && (
          <section aria-labelledby="service-projects" className="bg-lp-ink-2">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pb-12 pt-20 md:flex-row md:items-end md:justify-between md:px-10 md:pt-24">
              <Reveal>
                <Eyebrow className="text-lp-lav">{projects!.matched ? "Completed projects" : "Our clients"}</Eyebrow>
                <h2 id="service-projects" className="mt-5 max-w-3xl text-4xl font-black leading-[1] tracking-[-0.04em] md:text-6xl">
                  {projects!.matched ? (
                    <>Brands we&apos;ve delivered <span className="text-lp-lav">{service?.title ?? title}</span> for.</>
                  ) : (
                    <>Brands that trust <span className="text-lp-lav">Thinklab.</span></>
                  )}
                </h2>
              </Reveal>
              <Link href="/projects" className="inline-flex w-fit shrink-0 items-center gap-2 border-b border-lp-cream/30 pb-1 text-sm font-bold transition-colors hover:border-lp-lav hover:text-lp-lav">
                View all projects <Arrow />
              </Link>
            </div>
            <div className="pb-24 [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] md:pb-28 motion-reduce:overflow-x-auto">
              <div
                className="flex w-max animate-lp-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:animate-none"
                style={{ animationDuration: `${strip.length * 5}s` }}
              >
                {[0, 1].map((copy) => (
                  <div key={copy} className={`flex gap-4 pl-4 ${copy ? "motion-reduce:hidden" : ""}`} aria-hidden={copy ? true : undefined}>
                    {strip.map((p, k) => (
                      <ProjectCard key={`${p.slug}-${k}`} p={p} hidden={copy === 1 || k >= (projects?.items.length ?? 0)} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* OVERVIEW — what we do */}
        <section data-light-surface className="bg-lp-cream text-lp-ink">
          <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
            <div className="grid gap-12 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <Eyebrow className="text-lp-ink/50">{no("overview")} — Overview</Eyebrow>
                <h2 className="mt-6 text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-8xl xl:text-[112px]" {...ed(doc.what?.heading)}>
                  {doc.what?.heading?.text ?? "What We Do"}
                </h2>
              </Reveal>
              <Reveal className="lg:col-span-7 lg:pt-12" delay={120}>
                <div className="space-y-6">
                  {overview.map((node, k) =>
                    Array.isArray(node) ? (
                      <ul key={k} className="grid gap-3 sm:grid-cols-2">
                        {node.map((b) => (
                          <li key={b.i} className="flex items-center gap-4 font-medium">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lp-lav text-[10px]">✓</span>
                            <span className="first-letter:uppercase" {...ed(b)}>{b.text}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p key={k} className={k === 0 ? "text-xl leading-relaxed text-lp-ink/75 md:text-2xl md:leading-[1.45]" : "text-lg leading-relaxed text-lp-ink/60"} {...ed(node)}>
                        {node.text}
                      </p>
                    ),
                  )}
                  {summary.rest && <p className="text-lg leading-relaxed text-lp-ink/60">{summary.rest}</p>}
                  {doc.extra.map((g) => (
                    <div key={g.heading!.i} className="border-t border-lp-ink/15 pt-6">
                      <h3 className="text-2xl font-bold tracking-tight" {...ed(g.heading)}>{g.heading!.text}</h3>
                      {g.body.filter((b) => /^(p|li|h[3-6])$/.test(b.type)).map((b) => (
                        <p key={b.i} className="mt-3 text-lg leading-relaxed text-lp-ink/60" {...ed(b)}>{b.text}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            <div className="mt-20 grid gap-5 lg:grid-cols-12">
              {img && (
                <Reveal className={service ? "lg:col-span-8" : "lg:col-span-12"}>
                  <div className="group h-full overflow-hidden rounded-[32px]">
                    <img src={img.band} alt={img.bandAlt} className="lp-img-zoom aspect-[16/10] h-full w-full object-cover" loading="lazy" />
                  </div>
                </Reveal>
              )}
              {service && (
                <Reveal className={`flex ${img ? "lg:col-span-4" : "lg:col-span-12"}`} delay={120}>
                  <div className="flex w-full flex-col justify-between rounded-[32px] bg-lp-ink p-8 text-lp-cream md:p-10">
                    <div>
                      <Eyebrow className="text-lp-lav">Capabilities</Eyebrow>
                      <p className="mt-6 text-2xl font-bold leading-[1.2] tracking-tight md:text-[28px]">{service.summary}</p>
                    </div>
                    <ul className="mt-12">
                      {service.capabilities.map((c, k) => (
                        <li key={c} className="flex items-baseline gap-5 border-t border-lp-cream/15 py-5 last:pb-0">
                          <span className="text-sm font-bold text-lp-lav">{pad(k)}</span>
                          <span className="text-xl font-bold tracking-tight md:text-2xl">{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* SOLUTIONS */}
        {doc.solutions && (
          <section className="bg-lp-ink">
            <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
              <Reveal className="grid gap-8 md:grid-cols-2 md:items-end">
                <div>
                  <Eyebrow className="text-lp-lav">{no("solutions")} — Solutions</Eyebrow>
                  <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-7xl" {...ed(doc.solutions.heading)}>
                    {doc.solutions.heading.text}
                  </h2>
                </div>
                <div className="max-w-md space-y-5 text-lp-cream/60 md:justify-self-end">
                  {doc.solutions.intro.map((b) => {
                    const { lead, bullets, tail } = splitBullets(b.text);
                    return (
                      <div key={b.i} className="space-y-5" {...ed(b)}>
                        <p className="leading-relaxed">{lead}</p>
                        {bullets.length > 0 && (
                          <ul className="flex flex-wrap gap-2">
                            {bullets.map((x) => (
                              <li key={x} className="rounded-full border border-lp-cream/20 px-4 py-2 text-xs font-bold text-lp-cream/80 first-letter:uppercase">{x}</li>
                            ))}
                          </ul>
                        )}
                        {tail && <p className="leading-relaxed">{tail}</p>}
                      </div>
                    );
                  })}
                </div>
              </Reveal>
              <div className={`mt-16 grid gap-4 sm:grid-cols-2 ${doc.solutions.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
                {doc.solutions.items.map((it, k) => (
                  <Reveal key={k} delay={(k % 4) * 90} className="flex">
                    <article className="group relative flex min-h-[280px] w-full sm:min-h-[380px] flex-col justify-between overflow-hidden rounded-[28px] border border-lp-cream/10 bg-lp-ink-2 p-8 transition-colors duration-500 hover:border-lp-lav/50">
                      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-lp-lav/0 blur-[70px] transition-colors duration-700 group-hover:bg-lp-lav/25" />
                      <div className="relative flex items-center justify-between">
                        <span className="text-5xl font-black tracking-tighter text-lp-lav">{pad(k)}</span>
                        <span className="h-2 w-2 rounded-full bg-lp-lav/40 transition-all duration-500 group-hover:scale-150 group-hover:bg-lp-lav" />
                      </div>
                      <div className="relative mt-14">
                        <h3 className="text-2xl font-bold leading-[1.1] tracking-tight md:text-[28px]" {...ed(it.title)}>{it.title?.text ?? it.fallbackTitle}</h3>
                        {it.body.map((b) => (
                          <p key={b.i} className="mt-4 text-sm leading-relaxed text-lp-cream/60 transition-colors group-hover:text-lp-cream/85" {...ed(b)}>{b.text}</p>
                        ))}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* WHY */}
        {doc.why && (
          <section data-light-surface className="bg-lp-cream text-lp-ink">
            <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
              <div className="grid gap-16 lg:grid-cols-12">
                <Reveal className="lg:col-span-4">
                  <div className="lg:sticky lg:top-32">
                    <Eyebrow className="text-lp-ink/50">{no("why")} — Why Thinklab</Eyebrow>
                    <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-6xl" {...ed(doc.why.heading)}>
                      {doc.why.heading.text}
                    </h2>
                    {doc.why.intro.map((b) => (
                      <p key={b.i} className="mt-8 text-lg leading-relaxed text-lp-ink/60" {...ed(b)}>{b.text}</p>
                    ))}
                  </div>
                </Reveal>
                <div className="grid gap-x-12 sm:grid-cols-2 lg:col-span-8">
                  {doc.why.items.map((it, k) => (
                    <Reveal key={k} delay={(k % 2) * 120}>
                      <article className="group border-t border-lp-ink/15 py-10">
                        <div className="flex items-baseline justify-between">
                          <span className="font-lp-serif text-2xl italic text-lp-ink/35">No. {pad(k)}</span>
                          <span className="h-2 w-2 rounded-full bg-lp-ink/15 transition-all duration-300 group-hover:scale-150 group-hover:bg-[#7a5bc7]" />
                        </div>
                        <h3 className="mt-8 text-3xl font-bold tracking-tight transition-colors group-hover:text-[#7a5bc7]" {...ed(it.title)}>{it.title?.text ?? it.fallbackTitle}</h3>
                        {it.body.map((b) => (
                          <p key={b.i} className="mt-4 max-w-sm leading-relaxed text-lp-ink/60" {...ed(b)}>{b.text}</p>
                        ))}
                      </article>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PROCESS — vertical timeline */}
        {doc.process && (
          <section className="bg-lp-ink-2">
            <div className="mx-auto grid max-w-[1440px] gap-16 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <div className="lg:sticky lg:top-32">
                  <Eyebrow className="text-lp-lav">{no("process")} — How We Work</Eyebrow>
                  <h2 className="mt-6 text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl" {...ed(doc.process.heading)}>
                    {doc.process.heading.text}
                  </h2>
                  {doc.process.intro.map((b) => (
                    <p key={b.i} className="mt-8 max-w-md text-lp-cream/60" {...ed(b)}>{b.text}</p>
                  ))}
                </div>
              </Reveal>
              <div className="relative lg:col-span-6 lg:col-start-7">
                <div className="absolute bottom-6 left-[27px] top-6 w-px bg-gradient-to-b from-lp-lav via-lp-cream/20 to-transparent" />
                {doc.process.items.map((it, k) => (
                  <Reveal key={k} delay={(k % 4) * 100} className="relative pb-16 pl-24 last:pb-0">
                    <span className="absolute left-0 top-0 grid h-14 w-14 place-items-center rounded-full border border-lp-lav/40 bg-lp-ink text-sm font-bold text-lp-lav">{pad(k)}</span>
                    <p className="pt-1 text-[11px] font-bold uppercase tracking-[0.25em] text-lp-cream/40">Stage {pad(k)}</p>
                    <h3 className="mt-3 text-3xl font-black tracking-tight md:text-5xl" {...ed(it.title)}>{it.title?.text ?? it.fallbackTitle}</h3>
                    {it.body.map((b) => (
                      <p key={b.i} className="mt-4 max-w-md text-lg leading-relaxed text-lp-cream/60" {...ed(b)}>{b.text}</p>
                    ))}
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CLIENT VOICES */}
        {doc.voices && (
          <section data-light-surface className="bg-lp-cream text-lp-ink">
            <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
              <Reveal className="max-w-4xl">
                <Eyebrow className="text-lp-ink/50">{no("voices")} — Client Voices</Eyebrow>
                <h2 className="mt-6 text-4xl font-black tracking-[-0.04em] md:text-6xl" {...ed(doc.voices.heading)}>{doc.voices.heading.text}</h2>
              </Reveal>
              <div className="mt-16 grid gap-5 lg:grid-cols-2">
                {doc.voices.items.map((v, k) => (
                  <Reveal key={v.quote.i} delay={k * 120} className="flex">
                    <figure className={`relative flex w-full flex-col justify-between overflow-hidden rounded-[32px] p-8 md:p-12 ${k % 2 ? "bg-lp-ink text-lp-cream" : "bg-lp-lilac text-lp-ink"}`}>
                      <span aria-hidden className={`pointer-events-none absolute right-6 -top-4 text-[200px] font-black leading-none ${k % 2 ? "text-lp-lav/25" : "text-lp-lav/60"}`}>”</span>
                      <blockquote className="relative text-2xl font-medium leading-[1.35] tracking-tight md:text-3xl" {...ed(v.quote)}>“{v.quote.text}”</blockquote>
                      <figcaption className="relative mt-12 flex items-center gap-4">
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lp-lav font-bold text-lp-ink">{initialsOf(v.name)}</span>
                        <span>
                          <span className="block font-bold">{v.name}</span>
                          <span className="block text-sm opacity-60">{v.role}</span>
                        </span>
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* RELATED READING */}
        {posts.length > 0 && (
          <section data-light-surface className="bg-[#f2efe7] text-lp-ink">
            <nav aria-label="Related pages" className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-12">
              <Reveal className="lg:col-span-4">
                <Eyebrow className="text-lp-ink/50">{no("related")} — Insights</Eyebrow>
                <h2 className="mt-6 text-5xl font-black tracking-[-0.04em] md:text-7xl">Related reading.</h2>
                <Link href="/blog" className="mt-8 inline-flex items-center gap-2 border-b border-lp-ink/30 pb-1 text-sm font-bold transition-colors hover:border-[#7a5bc7] hover:text-[#7a5bc7]">
                  All insights <Arrow />
                </Link>
              </Reveal>
              <Reveal className="border-t border-lp-ink/15 lg:col-span-8" delay={100}>
                {posts.map((p) => (
                  <Link key={p.href} href={p.href} className="group flex items-center gap-6 border-b border-lp-ink/15 py-7 md:py-8">
                    <span className="flex-1">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-lp-ink/45">{p.category}</span>
                      <span className="mt-2 block text-xl font-bold tracking-tight transition-colors group-hover:text-[#7a5bc7] md:text-2xl">{p.title}</span>
                    </span>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-lp-ink/15 transition-all group-hover:bg-lp-ink group-hover:text-lp-cream">
                      <Arrow />
                    </span>
                  </Link>
                ))}
              </Reveal>
            </nav>
          </section>
        )}

        {/* CTA — lavender + geometric */}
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
              <Eyebrow className="text-lp-ink/60" dot={false}>{CONTACT_META.title}</Eyebrow>
              <h2 className="mt-8 max-w-5xl text-6xl font-black leading-[0.9] tracking-[-0.05em] md:text-[120px]">{CONTACT_META.finalHeadline}</h2>
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-lp-ink/70">{CONTACT_META.body}</p>
              <div className="mt-12 flex flex-wrap items-center gap-8">
                <Btn href="/contact" variant="dark">Let&apos;s talk about your project</Btn>
                <div className="flex flex-wrap gap-2">
                  {others.map((s) => (
                    <Link key={s.id} href={`/services/${s.id}`} className="rounded-full border border-lp-ink/20 px-4 py-2 text-xs font-bold transition-colors hover:bg-lp-ink hover:text-lp-cream">
                      {s.title}
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* NEXT SERVICE */}
        <Link href={`/services/${next.id}`} className="lp-next-service group block border-t border-lp-cream/10 bg-lp-ink">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between md:px-10 md:py-20">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-lp-cream/40">Next service — {next.index}</p>
              <p className="mt-4 text-5xl font-black tracking-[-0.04em] text-lp-cream transition-colors duration-500 group-hover:text-lp-lav md:text-7xl">{next.title}</p>
            </div>
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-lp-cream/20 text-lp-cream transition-all duration-500 group-hover:-rotate-45 group-hover:border-lp-lav group-hover:bg-lp-lav group-hover:text-lp-ink">
              <Arrow className="h-6 w-6" />
            </span>
          </div>
        </Link>
      </div>
    </>
  );
}

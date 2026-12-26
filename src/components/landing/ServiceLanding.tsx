'use client';

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { useCanvasContent } from "@/components/cms/Canvas";
import StageSetter from "@/components/experience/StageSetter";
import { CONTACT_META, LOCAL_SERVICES, SERVICES } from "@/lib/content";
import { SERVICE_WORK_ALT, type ServiceProject } from "@/lib/landing-pages";
import type { ContentBlock, LiveEntry } from "@/lib/live";
import type { RelatedLinks } from "@/lib/related";
import { normalizeTitle } from "@/lib/seo";
import ClientOrbit from "@/components/ui/ClientOrbit";
import GrowCtaCard from "@/components/ui/GrowCtaCard";
import { SecondaryButton } from "@/components/ui/SiteButton";
import WallHero from "./WallHero";
import type { WallKey } from "./walls";
import SystemsPanoramicHero from "./SystemsPanoramicHero";
import CinemaTowerHero, { type CinemaTile } from "./CinemaTowerHero";
import ProcessStairs from "./ProcessStairs";
import { Arrow, Btn, Eyebrow, Reveal } from "./ui";

/** How the process section is drawn: the staircase of stages, or the earlier vertical timeline. */
const PROCESS_DESIGN = "stairs" as "stairs" | "timeline";

/**
 * A /services/[slug] page in the landing-page design. One template for every service:
 * the entry's own copy (live-content.json) is read into sections by its headings, so the
 * wording on the page is always the service's own.
 */

type Untitled = { why?: string[]; process?: string[] };

/**
 * Per-service extras. `untitled` names the few steps the source copy has a
 * paragraph for but no heading, in the order they appear.
 */
const WALL_HERO_SLUGS = new Set<WallKey>([
  "digital-marketing",
  "seo-company-vijayawada",
  "google-ads-agency-vijayawada",
  "social-media-marketing-agency-vijayawada",
  "real-estate-digital-marketing-vijayawada",
  "web-development-company-vijayawada",
]);

function isWallHeroSlug(slug: string): slug is WallKey {
  return WALL_HERO_SLUGS.has(slug as WallKey);
}

const SYSTEMS_HERO_SLUGS = new Set([
  "website-development",
  "workflow-automation",
  "crm-services",
  "strategic-planning",
]);

const PANORAMIC_HERO_MEDIA: Record<string, { src: string; alt: string }> = {
  "website-development": {
    src: "/images/services/website-development-panoramic.webp",
    alt: "Web developer and designer collaborating at a studio walnut desk with a live e-commerce storefront and code editor beside a laptop and wireframe notebook",
  },
  "workflow-automation": {
    src: "/images/services/workflow-automation-panoramic.webp",
    alt: "Systems engineer working at a brick-and-glass studio desk with automated workflow pipelines and code displayed across dual screens",
  },
  "crm-services": {
    src: "/images/services/crm-services-panoramic.webp",
    alt: "Account director and sales lead reviewing a live customer pipeline on a laptop and tablet across an oak table in a glass-partitioned office",
  },
  "strategic-planning": {
    src: "/images/services/strategic-planning-panoramic.webp",
    alt: "Two strategists planning Q1 to Q4 milestones on a timber studio wall board beside a conference table with a laptop and notebooks at dusk",
  },
};

const BRAND_TOWERS: Record<string, { left: CinemaTile[]; right: CinemaTile[] }> = {
  "brand-strategy": {
    left: [
      {
        kind: "photo",
        src: "/images/services/brand-strategy-hero.webp",
        alt: "Creative director arranging brand color swatches in ink, cream, lavender and violet beside embossed stationery, packaging and layout grids",
        label: "Brand Identity",
        aspect: "tall",
      },
      {
        kind: "poster",
        text: "Identity\npeople\nremember.",
        tone: "violet",
        tag: "Brand Strategy",
      },
      {
        kind: "photo",
        src: "/images/services/brand-strategy.webp",
        alt: "Brand identity board with a logo in Telugu and English, type samples and a colour palette",
        label: "Colour & Type",
        aspect: "square",
      },
    ],
    right: [
      {
        kind: "poster",
        text: "Clear voice.\nConsistent\nlook.",
        tone: "cream",
        tag: "Messaging",
      },
      {
        kind: "photo",
        src: "/images/services/brand-strategy-work.webp",
        alt: "Brand system with logo, typography, colour palette, business card and tone of voice",
        label: "Brand System",
        aspect: "wide",
      },
      {
        kind: "photo",
        src: "/images/landing/wall/magazine.webp",
        alt: "Editorial magazine spreads laid out for visual direction",
        label: "Editorial",
        aspect: "tall",
      },
      {
        kind: "photo",
        src: "/images/landing/wall/fashion.webp",
        alt: "Art direction portrait shoot reflecting cohesive brand styling",
        label: "Art Direction",
        aspect: "tall",
      },
    ],
  },
  "pr-events": {
    left: [
      {
        kind: "photo",
        src: "/images/services/pr-events-hero.webp",
        alt: "Corporate brand launch evening under warm spotlights and lavender uplighting inside an arched venue with an applauding audience",
        label: "Brand Launch",
        aspect: "tall",
      },
      {
        kind: "poster",
        text: "Events\nthat fill\nthe room.",
        tone: "violet",
        tag: "PR & Events",
      },
      {
        kind: "photo",
        src: "/images/services/pr-events.webp",
        alt: "Ugadi launch event invitation with a marigold toran and a diya",
        label: "Invitations",
        aspect: "square",
      },
    ],
    right: [
      {
        kind: "poster",
        text: "Invite.\nPromote.\nDeliver.",
        tone: "cream",
        tag: "Live Experience",
      },
      {
        kind: "photo",
        src: "/images/services/pr-events-work.webp",
        alt: "Event seating plan, invitation with check-in code and promotion channels",
        label: "Event Flow",
        aspect: "wide",
      },
      {
        kind: "photo",
        src: "/images/landing/wall/shoot.webp",
        alt: "On-site event photographer preparing camera gear under studio lights",
        label: "Coverage",
        aspect: "tall",
      },
      {
        kind: "photo",
        src: "/images/landing/wall/studio.webp",
        alt: "Team planning an event campaign layout inside the studio",
        label: "PR Planning",
        aspect: "tall",
      },
    ],
  },
};

const ARCH_HERO_MEDIA: Record<string, { src: string; alt: string }> = {
  "website-development": {
    src: "/images/services/website-development-hero.webp",
    alt: "Web developer reviewing a responsive business website and e-commerce storefront on a studio monitor and laptop",
  },
  "workflow-automation": {
    src: "/images/services/workflow-automation-hero.webp",
    alt: "Operations strategist designing a connected workflow automation diagram and AI assistant interface on a dark studio workstation",
  },
  "crm-services": {
    src: "/images/services/crm-services-hero.webp",
    alt: "Account manager reviewing customer leads on a laptop and a sales pipeline board on a tablet at an evening office desk",
  },
  "strategic-planning": {
    src: "/images/services/strategic-planning-hero.webp",
    alt: "Two business strategists reviewing a growth roadmap timeline and channel performance chart at a modern conference table",
  },
  "pr-events": {
    src: "/images/services/pr-events-hero.webp",
    alt: "Corporate brand launch evening under warm spotlights and lavender uplighting inside an arched venue with an applauding audience",
  },
  "brand-strategy": {
    src: "/images/services/brand-strategy-hero.webp",
    alt: "Creative director arranging brand color swatches in ink, cream, lavender and violet beside embossed stationery, packaging and layout grids",
  },
};

const LAYOUT: Record<string, { untitled?: Untitled }> = {
  "brand-strategy": { untitled: { process: ["Brand Positioning"] } },
  "workflow-automation": { untitled: { process: ["Workflow Design", "Monitoring & Optimisation"] } },
  "pr-events": { untitled: { why: ["Audience Engagement"] } },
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

/** An extra section's parts: intro, then items (h3 + paragraphs, or "Title: description" list items), then any closing note. */
function toList(body: Block[]) {
  const intro: Block[] = [];
  const outro: Block[] = [];
  const items: (Item & { li?: Block })[] = [];
  for (const b of body) {
    if (b.type === "h3") items.push({ title: b, body: [] });
    else if (b.type === "li") {
      const last = items[items.length - 1];
      if (last?.title) last.body.push(b);
      else items.push({ li: b, body: [] });
    } else if (!items.length) intro.push(b);
    else if (items[items.length - 1].li) outro.push(b);
    else items[items.length - 1].body.push(b);
  }
  return { intro, items, outro };
}

/** "Real Estate: Project pages…" -> ["Real Estate", "Project pages…"]. */
const splitLi = (text: string) => {
  const k = text.indexOf(": ");
  return k > 0 && k < 48 ? [text.slice(0, k), text.slice(k + 2)] : ["", text];
};

const LINK = {
  light: "font-bold text-[#5a3fd8] underline decoration-[#5a3fd8]/40 underline-offset-4 hover:decoration-[#5a3fd8]",
  dark: "font-bold text-lp-lav underline decoration-lp-lav/40 underline-offset-4 hover:decoration-lp-lav",
  ink: "font-bold text-lp-ink underline decoration-lp-ink/40 underline-offset-4 hover:decoration-lp-ink",
};

/** Copy may carry links as [label](/path); this turns them into real links in the section's colours. */
function rich(text: string, tone: keyof typeof LINK = "light"): ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
  if (parts.length === 1) return text;
  return parts.map((part, k) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    return m ? <Link key={k} href={m[2]} className={LINK[tone]}>{m[1]}</Link> : part;
  });
}

/** A run of paragraphs and bullet lists, as the copy has them. */
function Body({ blocks, tone, ed, size = "text-lg", className = "" }: { blocks: Block[]; tone: "light" | "dark"; ed: (b?: Block) => object; size?: string; className?: string }) {
  const out: ReactNode[] = [];
  for (let k = 0; k < blocks.length; k++) {
    const b = blocks[k];
    if (b.type !== "li") {
      out.push(<p key={b.i} {...ed(b)}>{rich(b.text, tone)}</p>);
      continue;
    }
    const run: Block[] = [];
    while (k < blocks.length && blocks[k].type === "li") run.push(blocks[k++]);
    k--;
    out.push(
      <ul key={run[0].i} className={`grid gap-x-6 gap-y-3 rounded-[22px] border p-5 sm:grid-cols-2 md:p-6 ${tone === "dark" ? "border-lp-cream/10 bg-lp-ink-2 text-lp-cream/85" : "border-lp-ink/10 bg-white/60 text-lp-ink/80"}`}>
        {run.map((li) => (
          <li key={li.i} className="flex items-baseline gap-3 text-base leading-snug" {...ed(li)}>
            <span aria-hidden className={`h-1.5 w-1.5 shrink-0 translate-y-[-2px] rounded-full ${tone === "dark" ? "bg-lp-lav" : "bg-[#7a5bc7]"}`} />
            <span>{rich(li.text, tone)}</span>
          </li>
        ))}
      </ul>,
    );
  }
  return <div className={`space-y-5 leading-relaxed ${size} ${tone === "dark" ? "text-lp-cream/65" : "text-lp-ink/65"} ${className}`}>{out}</div>;
}

/**
 * `overviewFirst`: the first section is the overview (the footer-only Vijayawada pages); a
 * closing "Ready to…" / "Let's…" section then feeds the contact band at the end.
 */
function parse(blocks: { type: string; text: string }[], summary: string, untitled: Untitled = {}, overviewFirst = false) {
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
  const what = overviewFirst ? rest.shift() : take(/what we do/i);
  // A services overview that lists its services under h3s: the intro stays, the services become rows.
  let detail: ReturnType<typeof toList> | undefined;
  const firstH3 = what ? what.body.findIndex((b) => b.type === "h3") : -1;
  if (overviewFirst && what && firstH3 >= 0) {
    detail = toList(what.body.slice(firstH3));
    what.body = what.body.slice(0, firstH3);
  }
  const lastGroup = rest[rest.length - 1];
  const afterFaq = /frequently asked/i.test(rest[rest.length - 2]?.heading?.text ?? "");
  const closing = overviewFirst && lastGroup && (afterFaq || /^(ready|let['’]s)\b/i.test(lastGroup.heading?.text ?? "")) ? rest.pop() : undefined;
  const why = take(/^why\b/i);
  const voicesGroup = take(/brands that|testimonial|clients? say/i);
  const process = take(/process|how we work|approach/i);
  const solutions = detail ? undefined : rest.shift();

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
    detail,
    solutions: solutions && { heading: solutions.heading!, ...toItems(solutions.body) },
    why: why && { heading: why.heading!, ...toItems(why.body, untitled.why) },
    process: process && { heading: process.heading!, ...toItems(process.body, untitled.process) },
    voices: voicesGroup && voices.length ? { heading: voicesGroup.heading!, items: voices } : undefined,
    // Sections added later under a heading this template doesn't know still get shown.
    extra: rest.map((g) => ({ heading: g.heading!, ...toList(g.body) })),
    closing,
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

  const layout = LAYOUT[entry.slug] ?? {};
  const local = LOCAL_SERVICES.find((s) => s.id === entry.slug);
  const doc = useMemo(
    () => parse(entry.blocks, entry.summary, layout.untitled, Boolean(local)),
    [entry.blocks, entry.summary, layout.untitled, local],
  );
  const index = SERVICES.findIndex((s) => s.id === entry.slug);
  const service = local ?? (index < 0 ? undefined : SERVICES[index]);
  const heroMedia = ARCH_HERO_MEDIA[entry.slug];
  const img = useMemo(
    () =>
      service && {
        hero: heroMedia?.src ?? service.image,
        heroAlt: heroMedia?.alt ?? service.imageAlt,
        band: `/images/services/${service.id}-work.webp`,
        bandAlt: SERVICE_WORK_ALT[service.id] ?? "",
      },
    [service, heroMedia],
  );
  const next = SERVICES[(index + 1) % SERVICES.length];
  const others = SERVICES.filter((s) => s.id !== entry.slug);

  const title = normalizeTitle(entry.title);
  const cut = title.lastIndexOf(" ");
  const summary = splitSummary(entry.summary);
  const posts = related?.posts ?? [];

  // The strip loops by sliding one copy of the row; short lists repeat so a copy outruns the screen.
  const strip: ServiceProject[] = [];
  while (projects?.items.length && strip.length < 8) strip.push(...projects.items);

  const heading = (
    <h1
      data-cms-entry="title"
      className={`font-black leading-[0.9] tracking-[-0.05em] ${title.length > 28 ? "text-[10vw] sm:text-6xl xl:text-[84px]" : "text-[11.5vw] sm:text-7xl xl:text-[104px]"}`}
    >
      {cut > 0 ? <>{title.slice(0, cut)} <span className="text-lp-lav">{title.slice(cut + 1)}</span></> : title}
    </h1>
  );
  const deck = (className: string) => (
    <p data-cms-entry="summary" className={className}>{summary.lead}</p>
  );

  /** What the wall hero shows; every other service keeps the arch below. */
  const hero = {
    cms: true,
    title: cut > 0 ? title.slice(0, cut) : title,
    accent: cut > 0 ? title.slice(cut + 1) : undefined,
    lead: summary.lead,
    cta: "Let's talk about your project",
    ctaHref: "/contact",
  };

  // Primary overview paragraph (strip any trailing colon intro to a list since only 3 lines are shown).
  const overviewBlock = [...(doc.what?.body ?? []), ...doc.opening].find((b) => b.type === "p");
  const overviewText = overviewBlock
    ? overviewBlock.text.replace(/\s+[^.!?]+:\s*$/, "").trim() || overviewBlock.text
    : "";

  const panoramic = PANORAMIC_HERO_MEDIA[entry.slug];
  const brandTower = BRAND_TOWERS[entry.slug];

  return (
    <>
      <StageSetter page="services" />
      <div className="lp-root">
        {/* HERO */}
        {isWallHeroSlug(entry.slug) ? (
          <WallHero key={entry.slug} wall={entry.slug} {...hero} cta={local?.cta ?? hero.cta} />
        ) : SYSTEMS_HERO_SLUGS.has(entry.slug) && service && img ? (
          <SystemsPanoramicHero
            key={entry.slug}
            title={hero.title}
            accent={hero.accent}
            lead={hero.lead}
            cta={local?.cta ?? hero.cta}
            ctaHref={hero.ctaHref}
            capabilities={service.capabilities}
            image={panoramic?.src ?? img.hero}
            imageAlt={panoramic?.alt ?? img.heroAlt}
            cms={hero.cms}
          />
        ) : brandTower ? (
          <CinemaTowerHero
            key={entry.slug}
            title={hero.title}
            accent={hero.accent}
            lead={hero.lead}
            cta={local?.cta ?? hero.cta}
            ctaHref={hero.ctaHref}
            leftColumn={brandTower.left}
            rightColumn={brandTower.right}
            cms={hero.cms}
          />
        ) : (
          <section className="relative overflow-hidden bg-lp-ink">
            <div className="pointer-events-none absolute right-0 top-0 h-[700px] w-[700px] rounded-full bg-lp-lav/10 blur-[160px]" />
            <div className="relative mx-auto grid min-h-[calc(100svh+28px)] max-w-[1440px] gap-12 px-6 pb-[calc(5rem+20px)] pt-28 max-[700px]:min-h-[calc(100svh+20px)] md:px-10 md:pb-[calc(6rem+28px)] md:pt-32 lg:grid-cols-12 lg:items-center">
              <div className={`animate-lp-rise ${img ? "lg:col-span-7" : "lg:col-span-12"}`}>
                {local && <Eyebrow className="mb-7 text-lp-lav">{local.eyebrow}</Eyebrow>}
                {heading}
                <div className="mt-9 flex flex-col items-start gap-7">
                  {deck("max-w-lg text-lg leading-relaxed text-lp-cream/65")}
                  <Btn href="/contact" className="w-fit">{local?.cta ?? "Let's talk about your project"}</Btn>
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
                    <>Brands that trust <span className="text-lp-lav">Thinklab Digital Solutions.</span></>
                  )}
                </h2>
              </Reveal>
              <SecondaryButton href="/projects" className="w-fit shrink-0">View all projects</SecondaryButton>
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
        <section id="service-overview" data-light-surface className="bg-lp-cream text-lp-ink scroll-mt-24">
          <div className="mx-auto max-w-[1440px] px-6 pb-20 pt-14 md:px-10 md:pb-28 md:pt-20">
            {local && doc.opening.length > 0 && (
              <Reveal className="mb-20 grid gap-8 border-b border-lp-ink/15 pb-20 md:mb-28 md:pb-28 lg:grid-cols-12 lg:gap-12">
                <p className="text-3xl font-black leading-[1.05] tracking-[-0.035em] md:text-5xl lg:col-span-5" {...ed(doc.opening[doc.opening.length - 1])}>
                  {doc.opening[doc.opening.length - 1].text}
                </p>
                <div className="space-y-5 text-lg leading-relaxed text-lp-ink/70 lg:col-span-6 lg:col-start-7">
                  {doc.opening.slice(0, -1).map((b, k) => (
                    <p key={b.i} className={k === 0 && b.text.length < 80 ? "text-2xl font-bold tracking-tight text-[#7a5bc7]" : ""} {...ed(b)}>{rich(b.text)}</p>
                  ))}
                </div>
              </Reveal>
            )}
            <Reveal className="max-w-5xl">
              <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-7xl xl:text-8xl" {...ed(doc.what?.heading)}>
                {doc.what?.heading?.text ?? "What We Do"}
              </h2>
              {local ? (
                <div className="mt-8 grid gap-5 text-lg leading-relaxed text-lp-ink/70 lg:grid-cols-3 lg:gap-8">
                  {doc.what?.body.map((b) => <p key={b.i} {...ed(b)}>{rich(b.text)}</p>)}
                </div>
              ) : overviewText && (
                <p className="mt-5 line-clamp-3 text-lg leading-relaxed text-lp-ink/70" {...ed(overviewBlock)}>
                  {overviewText}
                </p>
              )}
            </Reveal>

            <div className="mx-auto mt-12 grid w-[85%] gap-8 lg:grid-cols-12 lg:gap-10">
              {img && (
                <Reveal className={service ? "lg:col-span-8" : "lg:col-span-12"}>
                  <div className="group h-full overflow-hidden rounded-[28px]">
                    <img src={img.band} alt={img.bandAlt} className="lp-img-zoom aspect-[16/10] h-full w-full object-cover" loading="lazy" />
                  </div>
                </Reveal>
              )}
              {service && (
                <Reveal className={`flex ${img ? "lg:col-span-4" : "lg:col-span-12"}`} delay={120}>
                  <div className="flex w-full flex-col justify-between rounded-[28px] bg-lp-ink p-6 text-lp-cream md:p-8">
                    <div>
                      <Eyebrow className="text-lp-lav">Capabilities</Eyebrow>
                      <p className="mt-5 text-xl font-bold leading-[1.2] tracking-tight md:text-[24px]">{service.summary}</p>
                    </div>
                    <ul className="mt-8">
                      {service.capabilities.map((c, k) => (
                        <li key={c} className="flex items-baseline gap-4 border-t border-lp-cream/15 py-4 last:pb-0">
                          <span className="text-sm font-bold text-lp-lav">{pad(k)}</span>
                          <span className="text-lg font-bold tracking-tight md:text-xl">{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* SERVICES IN DETAIL — each service with its own copy and bullet lists */}
        {doc.detail && (
          <section className="bg-lp-ink">
            <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10 md:py-32">
              {doc.detail.items.map((it, k) => (
                <Reveal key={k}>
                  <article className={`grid gap-8 border-lp-cream/15 py-12 md:py-16 lg:grid-cols-12 lg:gap-12 ${k ? "border-t" : "pt-0"}`}>
                    <div className="lg:col-span-5">
                      <span className="text-5xl font-black tracking-tighter text-lp-lav">{pad(k)}</span>
                      <h3 className="mt-6 text-3xl font-bold leading-[1.05] tracking-tight md:text-5xl" {...ed(it.title)}>{it.title?.text}</h3>
                    </div>
                    <div className="lg:col-span-6 lg:col-start-7">
                      <Body blocks={it.body} tone="dark" ed={ed} />
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* SOLUTIONS */}
        {doc.solutions && (
          <section className="bg-lp-ink">
            <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
              <Reveal className="grid gap-8 md:grid-cols-2 md:items-end">
                <div>
                  <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-7xl" {...ed(doc.solutions.heading)}>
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
                          <p key={b.i} className="mt-4 text-sm leading-relaxed text-lp-cream/60 transition-colors group-hover:text-lp-cream/85" {...ed(b)}>{rich(b.text, "dark")}</p>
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
              <div className="grid gap-16 lg:grid-cols-12 lg:gap-x-12">
                <Reveal className="lg:col-span-4">
                  <div className="lg:sticky lg:top-28">
                    <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-6xl" {...ed(doc.why.heading)}>
                      {doc.why.heading.text}
                    </h2>
                    {doc.why.intro.map((b) => (
                      <p key={b.i} className="mt-8 text-lg leading-relaxed text-lp-ink/60" {...ed(b)}>{rich(b.text)}</p>
                    ))}
                    <GrowCtaCard lazy className="mt-10 max-w-[480px]" />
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
                          <p key={b.i} className="mt-4 max-w-sm leading-relaxed text-lp-ink/60" {...ed(b)}>{rich(b.text)}</p>
                        ))}
                      </article>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PROCESS — staircase of stages */}
        {PROCESS_DESIGN === "stairs" && doc.process && (
          <section className="bg-lp-ink-2">
            <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40 lg:pb-14 lg:pt-28">
              <ProcessStairs
                head={
                  <Reveal className="ps-headrow">
                    <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl" {...ed(doc.process.heading)}>
                      {doc.process.heading.text}
                    </h2>
                    <div className="ps-intro">
                      {doc.process.intro.map((b) => (
                        <p key={b.i} className="text-lp-cream/60" {...ed(b)}>{rich(b.text, "dark")}</p>
                      ))}
                      <Btn href="/contact" className="w-fit">Start your project</Btn>
                    </div>
                  </Reveal>
                }
                stages={doc.process.items.map((it) => ({
                  label: it.title?.text ?? it.fallbackTitle ?? "",
                  content: (
                    <>
                      <h3 className="text-2xl font-black leading-[1.05] tracking-tight md:text-[32px]" {...ed(it.title)}>{it.title?.text ?? it.fallbackTitle}</h3>
                      {it.body.map((b) => (
                        <p key={b.i} className="mt-4 text-[15px] leading-relaxed text-lp-cream/65" {...ed(b)}>{rich(b.text, "dark")}</p>
                      ))}
                    </>
                  ),
                }))}
              />
            </div>
          </section>
        )}

        {/* PROCESS — vertical timeline */}
        {PROCESS_DESIGN === "timeline" && doc.process && (
          <section className="bg-lp-ink-2">
            <div className="mx-auto grid max-w-[1440px] gap-16 px-6 py-28 md:px-10 md:py-40 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <div className="lg:sticky lg:top-32">
                  <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.04em] md:text-7xl" {...ed(doc.process.heading)}>
                    {doc.process.heading.text}
                  </h2>
                  {doc.process.intro.map((b) => (
                    <p key={b.i} className="mt-8 max-w-md text-lp-cream/60" {...ed(b)}>{rich(b.text, "dark")}</p>
                  ))}
                  <Btn href="/contact" className="mt-10 w-fit">Start your project</Btn>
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
                      <p key={b.i} className="mt-4 max-w-md text-lg leading-relaxed text-lp-cream/60" {...ed(b)}>{rich(b.text, "dark")}</p>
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
                <h2 className="text-4xl font-black tracking-[-0.04em] md:text-6xl" {...ed(doc.voices.heading)}>{doc.voices.heading.text}</h2>
              </Reveal>
              <div className="mt-16 grid gap-8 lg:grid-cols-2 lg:gap-10">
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

        {/* EXTRA SECTIONS — industries, platforms, FAQs and other headings the template doesn't name */}
        {doc.extra.map((g, k) => {
          const faq = /frequently asked/i.test(g.heading.text);
          const light = faq || k % 2 === 0;
          const muted = light ? "text-lp-ink/65" : "text-lp-cream/60";
          return (
            <section key={g.heading.i} {...(light ? { "data-light-surface": true } : {})} className={light ? "bg-lp-cream text-lp-ink" : "bg-lp-ink"}>
              <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-36">
                <div className={`grid gap-12 ${faq || !g.items.length ? "lg:grid-cols-12" : ""}`}>
                  <Reveal className={faq || !g.items.length ? "lg:col-span-5" : "grid gap-8 md:grid-cols-2 md:items-end"}>
                    <div className={faq ? "lg:sticky lg:top-28" : ""}>
                      <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.045em] md:text-6xl" {...ed(g.heading)}>{g.heading.text}</h2>
                      {faq && <SecondaryButton href="/contact" className="mt-10">Ask us anything</SecondaryButton>}
                    </div>
                    {!faq && g.items.length > 0 && g.intro.length > 0 && (
                      <div className={`max-w-md space-y-4 leading-relaxed md:justify-self-end ${muted}`}>
                        {g.intro.map((b) => <p key={b.i} {...ed(b)}>{rich(b.text, light ? "light" : "dark")}</p>)}
                      </div>
                    )}
                  </Reveal>

                  {/* Prose only: the paragraphs sit beside the heading. */}
                  {!g.items.length && (
                    <Reveal className={`space-y-6 text-lg leading-relaxed lg:col-span-6 lg:col-start-7 ${muted}`} delay={100}>
                      {g.intro.map((b, j) => (
                        <p key={b.i} className={j === 0 ? `text-2xl font-bold leading-snug tracking-tight ${light ? "text-lp-ink" : "text-lp-cream"}` : ""} {...ed(b)}>
                          {rich(b.text, light ? "light" : "dark")}
                        </p>
                      ))}
                    </Reveal>
                  )}

                  {/* FAQs: questions open in place. */}
                  {faq && (
                    <Reveal className="border-t border-lp-ink/15 lg:col-span-7" delay={100}>
                      {g.items.map((it) => (
                        <details key={it.title!.i} className="group border-b border-lp-ink/15">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 [&::-webkit-details-marker]:hidden">
                            <span className="text-xl font-bold tracking-tight md:text-2xl" {...ed(it.title)}>{it.title!.text}</span>
                            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-lp-ink/15 text-xl transition-transform duration-300 group-open:rotate-45 group-open:bg-lp-ink group-open:text-lp-cream">+</span>
                          </summary>
                          {it.body.map((b) => (
                            <p key={b.i} className="-mt-1 max-w-2xl pb-7 leading-relaxed text-lp-ink/65" {...ed(b)}>{rich(b.text)}</p>
                          ))}
                        </details>
                      ))}
                    </Reveal>
                  )}
                </div>

                {/* Cards: industries, platforms and the like. */}
                {!faq && g.items.length > 0 && (
                  <>
                    <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {g.items.map((it, j) => {
                        const [label, rest] = it.li ? splitLi(it.li.text) : [it.title?.text ?? "", ""];
                        const name = label || rest;
                        const text = label ? rest : "";
                        return (
                          <Reveal key={j} delay={(j % 3) * 90} className="flex">
                            <article
                              className={`group flex w-full flex-col justify-between gap-12 rounded-[28px] border p-8 transition-colors duration-500 ${light ? "border-lp-ink/10 bg-white/60 hover:border-[#7a5bc7]/50" : "border-lp-cream/10 bg-lp-ink-2 hover:border-lp-lav/50"}`}
                              {...ed(it.li ?? it.title)}
                            >
                              <span className={`text-sm font-bold ${light ? "text-[#7a5bc7]" : "text-lp-lav"}`}>{pad(j)}</span>
                              <div>
                                <h3 className="text-2xl font-bold leading-[1.1] tracking-tight md:text-[28px]">{name}</h3>
                                {text && <p className={`mt-3 leading-relaxed ${muted}`}>{text}</p>}
                                {it.body.length > 0 && <Body blocks={it.body} tone={light ? "light" : "dark"} ed={ed} size="text-base" className="mt-4" />}
                              </div>
                            </article>
                          </Reveal>
                        );
                      })}
                    </div>
                    {g.outro.map((b) => (
                      <Reveal key={b.i}>
                        <p className={`mt-10 max-w-2xl text-lg leading-relaxed ${muted}`} {...ed(b)}>{rich(b.text, light ? "light" : "dark")}</p>
                      </Reveal>
                    ))}
                  </>
                )}
              </div>
            </section>
          );
        })}

        {/* RELATED READING */}
        {posts.length > 0 && (
          <section data-light-surface className="bg-[#f2efe7] text-lp-ink">
            <nav aria-label="Related pages" className="mx-auto grid max-w-[1440px] gap-12 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-12">
              <Reveal className="lg:col-span-4">
                <h2 className="text-5xl font-black tracking-[-0.04em] md:text-7xl">Related reading.</h2>
                <SecondaryButton href="/blog" className="mt-8">All insights</SecondaryButton>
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

        {/* CTA — lavender, with client logos in orbit */}
        <section data-light-surface id="contact" className="relative overflow-hidden bg-lp-lav text-lp-ink">
          <div className="relative mx-auto grid max-w-[1440px] gap-10 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:items-center">
            <Reveal>
              <Eyebrow className="text-lp-ink/60" dot={false}>{CONTACT_META.title}</Eyebrow>
              {doc.closing ? (
                <>
                  <h2 className="mt-5 text-4xl font-black leading-[0.95] tracking-[-0.045em] md:text-5xl xl:text-[64px]" {...ed(doc.closing.heading)}>{doc.closing.heading!.text}</h2>
                  <div className="mt-5 max-w-lg space-y-3 text-base leading-relaxed text-lp-ink/70 md:text-[17px]">
                    {doc.closing.body.map((b, k, all) => (
                      <p key={b.i} className={all.length > 1 && k === all.length - 1 ? "font-bold text-lp-ink" : ""} {...ed(b)}>{rich(b.text, "ink")}</p>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h2 className="mt-5 text-4xl font-black leading-[0.95] tracking-[-0.045em] md:text-5xl xl:text-[64px]">{CONTACT_META.finalHeadline}</h2>
                  <p className="mt-5 max-w-lg text-base leading-relaxed text-lp-ink/70 md:text-[17px]">{CONTACT_META.body}</p>
                </>
              )}
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Btn href="/contact" variant="dark">{local?.closingCta ?? "Let's talk about your project"}</Btn>
                <div className="flex flex-wrap gap-2">
                  {others.slice(0, 6).map((s) => (
                    <Link key={s.id} href={`/services/${s.id}`} className="rounded-full border border-lp-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:bg-lp-ink hover:text-lp-cream">
                      {s.title}
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
            {projects && <ClientOrbit tone="light" className="mx-auto w-[72%] max-w-[360px]" logos={projects.items} />}
          </div>
        </section>

        {/* NEXT SERVICE */}
        <Link href={`/services/${next.id}`} className="lp-next-service group block border-t border-lp-cream/10 bg-lp-ink">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between md:px-10 md:py-20">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-lp-cream/40">Next service · {next.index}</p>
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

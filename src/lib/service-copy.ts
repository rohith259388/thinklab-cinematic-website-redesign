import type { ContentBlock } from './live';

/**
 * Reads a service's copy (live-content.json) into the sections of its page by its headings,
 * so the wording on the page is always the service's own.
 */

type Untitled = { why?: string[]; process?: string[] };

/**
 * Per-service extras. `untitled` names the few steps the source copy has a
 * paragraph for but no heading, in the order they appear.
 */
export const COPY_NOTES: Record<string, { untitled?: Untitled }> = {
  "brand-strategy": { untitled: { process: ["Brand Positioning"] } },
  "workflow-automation": { untitled: { process: ["Workflow Design", "Monitoring & Optimisation"] } },
  "pr-events": { untitled: { why: ["Audience Engagement"] } },
};

export type Block = ContentBlock & { i: number };
type Group = { heading?: Block; body: Block[] };
export type Item = { title?: Block; fallbackTitle?: string; body: Block[] };
type Voice = { quote: Block; name: string; role: string };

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
export function splitBullets(text: string) {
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
export function splitSummary(summary: string) {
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
export const splitLi = (text: string) => {
  const k = text.indexOf(": ");
  return k > 0 && k < 48 ? [text.slice(0, k), text.slice(k + 2)] : ["", text];
};

/**
 * `overviewFirst`: the first section is the overview (the footer-only Vijayawada pages); a
 * closing "Ready to…" / "Let's…" section then feeds the contact band at the end.
 */
export function readServiceCopy(blocks: { type: string; text: string }[], summary: string, untitled: Untitled = {}, overviewFirst = false) {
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

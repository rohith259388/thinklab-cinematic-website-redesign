/**
 * Reads a project's copy (rich-editor HTML or older blocks) and sorts it into the parts of the
 * case-study page. Nothing is written here: every word shown is the editor's own, and copy that
 * fits no part is kept in `more`.
 */
import type { LiveEntry } from '@/lib/live';
import { plain } from '@/lib/cms/structure';

export type Item = { title: string; body?: string };
export type Bit =
  | { kind: 'p'; text: string; html?: string }
  | { kind: 'list'; intro?: string; items: Item[] }
  | { kind: 'flow'; intro?: string; steps: string[] }
  | { kind: 'raw'; html: string };
export type Part = { title: string; bits: Bit[] };
export type Case = {
  metrics: { value: string; label: string }[];
  /** One line for the opening, and the paragraph that carries on from it. */
  opening: string;
  statement?: string;
  about?: Part;
  challenge?: Part;
  approach?: Part;
  /** The pieces of work, one at a time in "What we did". */
  work: Part[];
  outcome?: Part;
  delivered: { title: string; items: string[] }[];
  more: Part[];
  site?: string;
  /** "Industry: …" lines the copy opens with. When it gives its own facts, only those are shown. */
  facts: { label: string; value: string }[];
};

type Node = { tag: 'p' | 'li' | 'h' | 'raw'; text: string; html?: string };

const tidy = (s: string) => s.replace(/[\u2060\u200b]/g, '').replace(/\s+/g, ' ').replace(/ ([,.])(?= |$)/g, '$1').trim();
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const BULLET = /^\s*[•●·▪◦]\s*/;

/** A paragraph or list item, one node per line where its lines are bullets. */
function split(tag: 'p' | 'li', raw: string, html?: string): Node[] {
  const lines = raw.replace(/\s+[•●]/g, '\n•').split('\n').filter((l) => tidy(l.replace(BULLET, '')));
  if (tag === 'li' || lines.some((l) => BULLET.test(l)))
    return lines.map((l) => ({ tag: tag === 'li' || BULLET.test(l) ? 'li' : 'p', text: tidy(l.replace(BULLET, '')) }));
  return raw.split(/\n\s*\n/).map(tidy).filter(Boolean).map((text) => ({ tag, text, html }));
}

function read(entry: LiveEntry & { html?: string }): Node[] {
  if (!entry.html?.trim())
    return entry.blocks.flatMap((b): Node[] =>
      b.type === 'p' ? split('p', b.text)
      : b.type === 'li' || b.type === 'ol' ? split('li', b.text)
      : /^h\d$/.test(b.type) ? (tidy(b.text) ? [{ tag: 'h', text: tidy(b.text) }] : [])
      : []);
  const nodes: Node[] = [];
  const block = /<(h[1-6]|p|li)\b[^>]*>([\s\S]*?)<\/\1>|<(figure|table|blockquote|pre|iframe|video)\b[\s\S]*?<\/\3>|<img\b[^>]*>/gi;
  for (const [all, tag, inner] of entry.html.matchAll(block)) {
    if (!tag || (/<(img|iframe|video)\b/i.test(inner) && !plain(inner))) { nodes.push({ tag: 'raw', text: '', html: tag ? inner : all }); continue; }
    if (/^h/i.test(tag)) { if (plain(inner)) nodes.push({ tag: 'h', text: plain(inner) }); continue; }
    const text = inner.split(/\n|<br\s*\/?>/i).map(plain).join('\n');
    nodes.push(...split(/^li$/i.test(tag) ? 'li' : 'p', text, /<(a|strong|b|em)\b/i.test(inner) ? inner : undefined));
  }
  return nodes;
}

const item = (text: string): Item => {
  const m = text.match(/^([^:.]{2,60}):\s+(\S.*)$/);
  return m ? { title: capital(m[1]), body: m[2] } : { title: capital(text) };
};

/** Paragraphs, lists and "A → B → C" lines; a line ending in ":" introduces what follows it. */
function bits(nodes: Node[]): Bit[] {
  const out: Bit[] = [];
  const intro = () => {
    const last = out[out.length - 1];
    if (last?.kind !== 'p' || !/:$/.test(last.text)) return undefined;
    out.pop();
    return last.text;
  };
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.tag === 'raw') { out.push({ kind: 'raw', html: n.html! }); continue; }
    if (n.tag === 'li') {
      const run = [n];
      while (nodes[i + 1]?.tag === 'li') run.push(nodes[++i]);
      out.push({ kind: 'list', intro: intro(), items: run.map((r) => item(r.text)) });
      continue;
    }
    const steps = n.text.split(/\s*→\s*/).filter(Boolean);
    if (steps.length > 2) { out.push({ kind: 'flow', intro: intro(), steps }); continue; }
    // "The strategy was built around:" and then three or more short lines is a list, too.
    if (/:$/.test(nodes[i - 1]?.text ?? '')) {
      const run: Node[] = [];
      for (let j = i; nodes[j]?.tag === 'p' && nodes[j].text.length <= 72 && !/:$|→/.test(nodes[j].text); j++) run.push(nodes[j]);
      if (run.length > 2) {
        out.push({ kind: 'list', intro: intro(), items: run.map((r) => ({ title: r.text })) });
        i += run.length - 1;
        continue;
      }
    }
    // "…without technical complexity. Key Features" before a list: the last words introduce it.
    const tail = nodes[i + 1]?.tag === 'li' ? n.text.match(/^(.+[.!])\s+((?:[A-Z][\w-]+\s?){1,4})$/) : null;
    if (tail) out.push({ kind: 'p', text: tail[1] }, { kind: 'p', text: `${tail[2]}:` });
    else out.push({ kind: 'p', text: n.text, html: n.html });
  }
  return out;
}

/** "Website Strategy UI/UX Design Website Redesign…": services pasted as one line, one per piece again. */
const unglue = (s: string) =>
  s.length > 80 && !/[,.;]/.test(s) ? s.split(/(?<=\b(?:Strategy|Design|Redesign|Development|Structure|Optimi[sz]ation|(?:On-Page|Technical) SEO))\s+/) : [s];

const VALUE = /^[₹$€£]?\d[\d.,]*\s*(%|x|k|m)?\+?$/i;
const NUMBERED = /^\d{1,2}\s*(?:[—–-]|\.)\s+(\S.*)$/;
const firstSentence = (s: string) => (s.length <= 190 ? s : (s.match(/^.{40,}?[.!?](?=\s)/)?.[0] ?? s));

export function readCase(entry: LiveEntry & { html?: string }): Case {
  const nodes = read(entry);

  const metrics: Case['metrics'] = [];
  while (nodes.length > 1 && VALUE.test(nodes[0].text) && nodes[1].tag === 'p') {
    const [value, label] = nodes.splice(0, 2);
    metrics.push({ value: value.text, label: label.text });
  }

  const facts: Case['facts'] = [];
  for (let m; (m = nodes[0]?.text.match(/^(industry|business model|services):\s*(\S.*)$/i)); nodes.shift())
    facts.push({ label: m[1], value: m[2].replace(/\.$/, '') });

  let site: string | undefined;
  type Group = { title: string; numbered?: boolean; nodes: Node[] };
  const groups: Group[] = [{ title: '', nodes: [] }];
  for (const n of nodes) {
    const link = n.text.match(/^website link:?\s*(https?:\/\/\S+)$/i);
    if (link) { site = link[1]; continue; }
    const number = n.tag === 'h' ? n.text.match(NUMBERED) : null;
    // "1. Content Strategy We positioned…": the title and its text share one paragraph.
    const joined = n.tag === 'p' ? n.text.match(/^\d{1,2}\.\s+(.{3,60}?)\s+(We\s.+)$/) : null;
    if (joined) groups.push({ title: joined[1], numbered: true, nodes: [{ tag: 'p', text: joined[2] }] });
    else if (number) groups.push({ title: number[1], numbered: true, nodes: [] });
    else if (n.tag === 'h' && /:$/.test(n.text) && !/delivered:$/i.test(n.text)) groups[groups.length - 1].nodes.push({ tag: 'p', text: n.text });
    else if (n.tag === 'h') groups.push({ title: n.text.replace(/:$/, ''), nodes: [] });
    else groups[groups.length - 1].nodes.push(n);
  }

  const c: Case = { metrics, opening: firstSentence(tidy(entry.summary)), work: [], delivered: [], more: [], site, facts };
  for (const g of groups) {
    if (!g.nodes.length) continue; // a title over other titles
    const part: Part = { title: g.title, bits: bits(g.nodes) };
    const lists = part.bits.flatMap((b) => (b.kind === 'list' ? b.items.map((i) => i.title) : b.kind === 'p' ? [b.text] : []));
    if (g.numbered) c.work.push(part);
    else if (/deliver|technolog/i.test(g.title)) c.delivered.push({ title: g.title.replace(/^think\s?lab digital solutions /i, 'We '), items: lists.flatMap(unglue) });
    else if (/challenge|objective|problem|brief|goal/i.test(g.title) && !/outcome/i.test(g.title) && !c.challenge) c.challenge = part;
    else if (/approach|solution/i.test(g.title) && !c.approach) c.approach = part;
    else if (/outcome|result|impact/i.test(g.title) && !c.outcome) c.outcome = part;
    else if (!c.about && !c.challenge && !c.approach && !c.work.length) c.about = part;
    else if (c.about && !c.challenge && !c.approach && !c.work.length) c.about = { title: g.title, bits: [...c.about.bits, ...part.bits] };
    else c.more.push(part);
  }

  // No numbered pieces of work: a list of named ones, else the services, else the features.
  if (!c.work.length) {
    const take = (part: Part | undefined, ok: (l: Extract<Bit, { kind: 'list' }>) => boolean) => {
      const at = part?.bits.findIndex((b) => b.kind === 'list' && ok(b)) ?? -1;
      if (at < 0) return;
      const [list] = part!.bits.splice(at, 1) as Extract<Bit, { kind: 'list' }>[];
      c.work = list.items.map((i) => ({ title: i.title, bits: i.body ? [{ kind: 'p', text: i.body }] : [] }));
    };
    for (const part of [c.approach, c.outcome, c.about]) if (!c.work.length) take(part, (l) => l.items.length > 2 && l.items.every((i) => i.body));
    const services = c.delivered.findIndex((d) => /services/i.test(d.title));
    if (!c.work.length && services >= 0) c.work = c.delivered.splice(services, 1)[0].items.map((title) => ({ title, bits: [] }));
    if (!c.work.length) take(c.about, (l) => l.items.length > 3);
  }

  // The statement carries on from the opening line, without saying it twice.
  const same = (a: string, b: string) => a.slice(0, 40).toLowerCase() === b.slice(0, 40).toLowerCase();
  const rest = tidy(entry.summary).slice(c.opening.length).trim();
  const lead = c.about?.bits[0]?.kind === 'p' ? (c.about.bits.shift() as { text: string }).text : undefined;
  if (!lead) c.statement = rest || undefined;
  else if (!same(lead, c.opening)) c.statement = lead;
  else {
    const next = lead.slice(firstSentence(lead).length).trim();
    c.statement = next || (c.about!.bits[0]?.kind === 'p' ? (c.about!.bits.shift() as { text: string }).text : undefined);
  }
  // A long first paragraph: its first sentence is the statement, and the rest is read below it.
  if (c.about && c.statement && c.statement.length > 400) {
    const first = firstSentence(c.statement);
    const after = c.statement.slice(first.length).trim();
    if (after) { c.about.bits.unshift({ kind: 'p', text: after }); c.statement = first; }
  }
  for (const key of ['about', 'challenge', 'approach', 'outcome'] as const) if (!c[key]?.bits.length) delete c[key];
  return c;
}

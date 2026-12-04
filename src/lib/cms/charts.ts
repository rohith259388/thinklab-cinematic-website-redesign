import type { Section, StructuredDoc } from './structure';

export type ChartKind = 'services' | 'blog' | 'careers';

export interface ChartSlice {
  label: string;
  value: number;
  percentage: number;
  color: string;
  detail: string;
}

export interface ChartBar {
  label: string;
  value: number;
  percentage: number;
  color: string;
  metricLabel: string;
}

export interface PageChartData {
  pieTitle: string;
  pieSubtitle: string;
  pieCenterValue: string;
  pieCenterLabel: string;
  barTitle: string;
  barSubtitle: string;
  slices: ChartSlice[];
  bars: ChartBar[];
  summaryStats: { label: string; value: string }[];
}

export const CHART_PALETTE = [
  '#c5b0ff',
  '#7e6ff0',
  '#e4c390',
  '#7dd3fc',
  '#86efac',
  '#f7ad85',
] as const;

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

function sectionPlainText<B>(s: Section<B>): string {
  switch (s.kind) {
    case 'p':
      return s.c.text;
    case 'note':
      return s.c.text;
    case 'h':
      return s.c.text;
    case 'checklist':
      return s.items.map((it) => it.text).join(' ');
    case 'cards':
    case 'steps':
      return s.items.map((it) => `${it.title.text} ${it.body?.text ?? ''}`).join(' ');
    case 'stats':
      return s.items.map((it) => `${it.value} ${it.label.text} ${it.body?.text ?? ''}`).join(' ');
    case 'facts':
      return s.rows.map((r) => `${r.key} ${r.value.text}`).join(' ');
    case 'quotes':
      return s.items.map((q) => `${q.quote.text} ${q.name} ${q.role ?? ''}`).join(' ');
    case 'callout':
      return `${s.title.text} ${s.body?.text ?? ''}`;
    case 'raw':
      return s.html.replace(/<[^>]+>/g, ' ');
    case 'block': {
      const b = s.block as { text?: string; extra?: string; items?: { title?: string; body?: string }[] };
      const itemText = Array.isArray(b.items)
        ? b.items.map((it) => `${it.title ?? ''} ${it.body ?? ''}`).join(' ')
        : '';
      return `${b.text ?? ''} ${b.extra ?? ''} ${itemText}`;
    }
  }
}

function sectionItemCount<B>(s: Section<B>): number {
  switch (s.kind) {
    case 'checklist':
    case 'cards':
    case 'steps':
    case 'stats':
    case 'quotes':
      return s.items.length;
    case 'facts':
      return s.rows.length;
    case 'p':
    case 'note':
    case 'callout':
      return 1;
    default:
      return 0;
  }
}

/** Largest-remainder apportionment so integer slice percentages always sum to 100. */
function toPercentages(weights: number[]): number[] {
  const safe = weights.map((w) => Math.max(1, w));
  const total = safe.reduce((acc, w) => acc + w, 0);
  if (total <= 0) return safe.map(() => Math.round(100 / Math.max(1, safe.length)));

  const raw = safe.map((w) => (w / total) * 100);
  const floors = raw.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);

  const order = raw
    .map((v, i) => ({ frac: v - floors[i], i }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; k < order.length && remainder > 0; k++) {
    floors[order[k].i] += 1;
    remainder -= 1;
  }
  return floors;
}

function shortenLabel(raw: string, maxLen = 28): string {
  const cleaned = raw
    .replace(/^\d+[.)]\s*/, '')
    .replace(/^(more solutions for your business|.*solutions that .*)$/i, 'Core Solutions')
    .replace(/^brands that took.*$/i, 'Client Proof')
    .replace(/^why (choose|we are).*$/i, 'Why Choose Us')
    .replace(/^our \d+\s*stage process$/i, '4-Stage Process')
    .replace(/^responsibilities and requirements$/i, 'Responsibilities')
    .replace(/^key (creative marketing )?services.*$/i, 'Key Services')
    .replace(/\s+in\s+(vijayawada|hyderabad|mumbai|delhi|bengaluru|chennai|pune|kolkata|ahmedabad)\b.*$/i, '')
    .replace(/[?:]+$/g, '')
    .trim();

  if (cleaned.length <= maxLen) return cleaned;
  const words = cleaned.split(/\s+/);
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > maxLen) break;
    out = next;
  }
  return out || cleaned.slice(0, maxLen).trim();
}

type HeadingGroup<B> = {
  heading: string;
  level: 2 | 3;
  sections: Section<B>[];
  words: number;
  items: number;
};

function groupByHeadings<B>(sections: Section<B>[], targetLevel: 2 | 3 | 'any' = 'any'): HeadingGroup<B>[] {
  const groups: HeadingGroup<B>[] = [];
  let current: HeadingGroup<B> | null = null;

  for (const s of sections) {
    if (s.kind === 'h' && (targetLevel === 'any' || s.level === targetLevel)) {
      current = { heading: s.c.text, level: s.level, sections: [], words: 0, items: 0 };
      groups.push(current);
      continue;
    }
    if (!current) {
      current = { heading: 'Overview', level: 2, sections: [], words: 0, items: 0 };
      groups.push(current);
    }
    current.sections.push(s);
    current.words += wordCount(sectionPlainText(s));
    current.items += sectionItemCount(s);
  }
  return groups.filter((g) => g.words > 0 || g.items > 0);
}

const CAREER_BUCKETS: { label: string; pattern: RegExp }[] = [
  {
    label: 'Social & Channels',
    pattern: /\b(social|instagram|linkedin|facebook|youtube|twitter|channel|platform|post|reel|stor(?:y|ies)|schedule|publish|trend|seo|ads|campaign|hashtag|follower)\b/gi,
  },
  {
    label: 'Content & Creative',
    pattern: /\b(content|creative|video|edit|design|graphic|visual|copy|script|storytell|brand|photo|motion|colour|color|shoot|thumbnail|caption|layout|typography|b-roll|audio)\b/gi,
  },
  {
    label: 'Outreach & Clients',
    pattern: /\b(outreach|client|business|lead|prospect|communicat|stakeholder|relationship|follow[\s-]*up|consult|pitch|partner|sales|enquir|account|interpersonal)\b/gi,
  },
  {
    label: 'Strategy & Analytics',
    pattern: /\b(strateg|plan|analytic|report|research|track|metric|performance|audit|insight|optimi[sz]|roi|data|brief|objective|budget|kpi)\b/gi,
  },
  {
    label: 'Tech & Execution',
    pattern: /\b(coordinat|team|collaborat|organis|organiz|manage|deadline|task|workflow|web|code|react|next|html|css|javascript|develop|test|tool|cms|wordpress|shopify|responsive)\b/gi,
  },
];

const BLOG_THEMES: { label: string; pattern: RegExp }[] = [
  {
    label: 'Strategy & Positioning',
    pattern: /\b(strateg|position|brand|market|competit|goal|roadmap|vision|audience|insight|plan|decision)\b/gi,
  },
  {
    label: 'Growth & Lead Gen',
    pattern: /\b(growth|lead|conver|roi|revenue|sales|acqui|pipeline|customer|funnel|scale|enquir|result)\b/gi,
  },
  {
    label: 'Content & Creative',
    pattern: /\b(content|creative|story|video|reel|visual|design|copy|blog|messag|engagement|influenc)\b/gi,
  },
  {
    label: 'SEO & Paid Channels',
    pattern: /\b(seo|search|rank|keyword|traffic|paid|ad|ads|social|instagram|google|channel|campaign|digital)\b/gi,
  },
  {
    label: 'Automation & Systems',
    pattern: /\b(automat|workflow|crm|integrat|ai|system|efficiency|process|tracking|analytics|optimis|optimi[sz])\b/gi,
  },
];

function scoreKeywords(text: string, label: string): number {
  const tokens = label
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !['and', 'the', 'for', 'with', 'services', 'service', 'marketing'].includes(t));
  if (!tokens.length) return 1;
  let hits = 0;
  const lower = text.toLowerCase();
  for (const tok of tokens) {
    const re = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    hits += (lower.match(re) ?? []).length;
  }
  return hits;
}

function buildCareerCharts<B>(doc: StructuredDoc<B>, title: string): PageChartData {
  const bullets = doc.sections.flatMap((s) => (s.kind === 'checklist' ? s.items.map((it) => it.text) : []));
  const fullText = doc.sections.map(sectionPlainText).join(' ');
  const totalWords = Math.max(1, wordCount(fullText));
  const readMins = Math.max(1, Math.ceil(totalWords / 200));

  const bucketCounts = CAREER_BUCKETS.map((b) => ({ label: b.label, count: 0 }));

  for (const item of bullets) {
    let bestIdx = 4; // default Tech & Execution
    let bestScore = 0;
    CAREER_BUCKETS.forEach((b, idx) => {
      const matches = item.match(b.pattern)?.length ?? 0;
      if (matches > bestScore) {
        bestScore = matches;
        bestIdx = idx;
      }
    });
    bucketCounts[bestIdx].count += 1;
  }

  const activeBuckets = bucketCounts.filter((b) => b.count > 0);
  const itemsForChart =
    activeBuckets.length >= 3
      ? activeBuckets
      : groupByHeadings(doc.sections, 'any')
          .slice(0, 5)
          .map((g) => ({ label: shortenLabel(g.heading), count: Math.max(1, g.items || Math.ceil(g.words / 25)) }));

  const pcts = toPercentages(itemsForChart.map((b) => b.count));
  const slices: ChartSlice[] = itemsForChart.map((b, i) => ({
    label: b.label,
    value: b.count,
    percentage: pcts[i],
    color: CHART_PALETTE[i % CHART_PALETTE.length],
    detail: `${b.count} requirement${b.count === 1 ? '' : 's'}`,
  }));

  const sortedBars = [...slices].sort((a, b) => b.percentage - a.percentage);

  return {
    pieTitle: 'Role Focus Breakdown',
    pieSubtitle: `Distribution across ${bullets.length || itemsForChart.length} role criteria for ${shortenLabel(title, 32)}`,
    pieCenterValue: `${bullets.length || itemsForChart.reduce((s, b) => s + b.count, 0)}`,
    pieCenterLabel: 'Role Criteria',
    barTitle: 'Competency Weightage',
    barSubtitle: 'Key skill & responsibility areas ranked by focus share',
    slices,
    bars: sortedBars.map((s) => ({
      label: s.label,
      value: s.value,
      percentage: s.percentage,
      color: s.color,
      metricLabel: `${s.detail} · ${s.percentage}%`,
    })),
    summaryStats: [
      { label: 'Core Criteria', value: `${bullets.length || itemsForChart.reduce((s, b) => s + b.count, 0)}` },
      { label: 'Focus Pillars', value: `${slices.length}` },
      { label: 'Read Time', value: `${readMins} min` },
    ],
  };
}

function buildServiceCharts<B>(doc: StructuredDoc<B>, title: string): PageChartData {
  const h2Groups = groupByHeadings(doc.sections, 2);
  const namedH2 = h2Groups.filter((g) => g.heading !== 'Overview');
  const fullText = doc.sections.map(sectionPlainText).join(' ');
  const totalWords = Math.max(1, wordCount(fullText));
  const readMins = Math.max(1, Math.ceil(totalWords / 200));

  // Pie: H2 sections (up to 5) weighted by concrete deliverables + depth
  const sliceGroups = (namedH2.length >= 3 ? namedH2 : h2Groups.length >= 3 ? h2Groups : groupByHeadings(doc.sections, 'any')).slice(0, 5);
  const rawSliceWeights = sliceGroups.map((g) => Math.max(20, g.items * 24 + g.words));
  const slicePcts = toPercentages(rawSliceWeights);

  const slices: ChartSlice[] = sliceGroups.map((g, i) => ({
    label: shortenLabel(g.heading, 30),
    value: g.items || Math.max(1, Math.round(g.words / 30)),
    percentage: slicePcts[i],
    color: CHART_PALETTE[i % CHART_PALETTE.length],
    detail: g.items > 0 ? `${g.items} key item${g.items === 1 ? '' : 's'}` : `${g.words} words`,
  }));

  // Bars: Concrete capability cards / steps from the service page
  const cardItems = doc.sections
    .filter((s): s is Extract<Section<B>, { kind: 'cards' | 'steps' }> => s.kind === 'cards' || s.kind === 'steps')
    .flatMap((s) => s.items);

  const uniqueCards = cardItems.filter(
    (it, idx, arr) => arr.findIndex((o) => o.title.text.toLowerCase() === it.title.text.toLowerCase()) === idx,
  );

  const barSource = uniqueCards.slice(0, 6);
  const barRaw =
    barSource.length >= 2
      ? barSource.map((it) => {
          const hits = scoreKeywords(fullText, it.title.text);
          const descWords = wordCount(it.body?.text ?? '');
          return {
            label: shortenLabel(it.title.text, 30),
            score: Math.max(12, descWords + hits * 8),
          };
        })
      : slices.map((s) => ({ label: s.label, score: s.percentage }));

  const barPcts = toPercentages(barRaw.map((b) => b.score));
  const bars: ChartBar[] = barRaw
    .map((b, i) => ({
      label: b.label,
      value: b.score,
      percentage: barPcts[i],
      color: CHART_PALETTE[i % CHART_PALETTE.length],
      metricLabel: `${barPcts[i]}% focus`,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  const deliverableCount = uniqueCards.length || slices.length;

  return {
    pieTitle: 'Service Scope Distribution',
    pieSubtitle: `Section composition across ${shortenLabel(title, 34)}`,
    pieCenterValue: `${deliverableCount}`,
    pieCenterLabel: 'Pillars & Steps',
    barTitle: 'Capability & Pillar Focus',
    barSubtitle: 'Relative emphasis across core deliverables on this service',
    slices,
    bars,
    summaryStats: [
      { label: 'Service Pillars', value: `${deliverableCount}` },
      { label: 'Core Sections', value: `${h2Groups.length || slices.length}` },
      { label: 'Read Time', value: `${readMins} min` },
    ],
  };
}

function buildBlogCharts<B>(doc: StructuredDoc<B>, category: string): PageChartData {
  const h2Groups = groupByHeadings(doc.sections, 2);
  const allGroups = groupByHeadings(doc.sections, 'any');
  const fullText = doc.sections.map(sectionPlainText).join(' ');
  const totalWords = Math.max(1, wordCount(fullText));
  const readMins = Math.max(1, Math.ceil(totalWords / 200));

  const cardItems = doc.sections
    .filter((s): s is Extract<Section<B>, { kind: 'cards' | 'steps' }> => s.kind === 'cards' || s.kind === 'steps')
    .flatMap((s) => s.items);

  // Pick the richest grouping for the Pie chart:
  // 1) If the article has >= 3 distinct sub-sections (excluding generic "Overview"), use heading coverage.
  // 2) Else if it has >= 3 cards (e.g., 4 solution pillars on city guides), weight each pillar by article keyword prevalence.
  // 3) Else fall back to thematic keyword buckets in the article copy.
  const namedGroups = allGroups.filter((g) => g.heading !== 'Overview' && !/^more solutions/i.test(g.heading) && !/^what we do$/i.test(g.heading));

  let sliceSource: { label: string; score: number; detail: string }[] = [];

  if (namedGroups.length >= 3) {
    sliceSource = namedGroups.slice(0, 5).map((g) => ({
      label: shortenLabel(g.heading, 26),
      score: Math.max(15, g.words + g.items * 15),
      detail: g.items > 0 ? `${g.items} points` : `${g.words} words`,
    }));
  } else if (cardItems.length >= 3) {
    sliceSource = cardItems.slice(0, 5).map((it) => {
      const hits = scoreKeywords(fullText, it.title.text);
      const bodyWords = wordCount(it.body?.text ?? '');
      const score = Math.max(15, bodyWords + hits * 10);
      return {
        label: shortenLabel(it.title.text, 26),
        score,
        detail: `${hits} ref${hits === 1 ? '' : 's'} · ${bodyWords}w`,
      };
    });
  } else if (h2Groups.length >= 2) {
    sliceSource = h2Groups.slice(0, 5).map((g) => ({
      label: shortenLabel(g.heading, 26),
      score: Math.max(15, g.words + g.items * 15),
      detail: `${g.words} words`,
    }));
  } else {
    sliceSource = BLOG_THEMES.map((t) => ({
      label: t.label,
      score: Math.max(4, (fullText.match(t.pattern)?.length ?? 0) * 6),
      detail: 'Topic coverage',
    })).slice(0, 5);
  }

  const slicePcts = toPercentages(sliceSource.map((s) => s.score));
  const slices: ChartSlice[] = sliceSource.map((s, i) => ({
    label: s.label,
    value: s.score,
    percentage: slicePcts[i],
    color: CHART_PALETTE[i % CHART_PALETTE.length],
    detail: s.detail,
  }));

  // Bars: Strategic theme emphasis extracted from the full article text
  const themeScores = BLOG_THEMES.map((t, i) => {
    const matches = fullText.match(t.pattern)?.length ?? 0;
    return {
      label: t.label,
      matches: Math.max(1, matches),
      color: CHART_PALETTE[i % CHART_PALETTE.length],
    };
  });

  const barPcts = toPercentages(themeScores.map((t) => t.matches));
  const bars: ChartBar[] = themeScores
    .map((t, i) => ({
      label: t.label,
      value: t.matches,
      percentage: barPcts[i],
      color: t.color,
      metricLabel: `${t.matches} mention${t.matches === 1 ? '' : 's'} · ${barPcts[i]}%`,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  const keyInsights = cardItems.length || namedGroups.length || h2Groups.length;

  return {
    pieTitle: 'Topic & Solution Mix',
    pieSubtitle: `Coverage breakdown for this ${category || 'Insights'} guide`,
    pieCenterValue: `${slices.length}`,
    pieCenterLabel: 'Core Topics',
    barTitle: 'Strategic Focus Areas',
    barSubtitle: 'Frequency of strategic themes across the article copy',
    slices,
    bars,
    summaryStats: [
      { label: 'Key Pillars', value: `${keyInsights}` },
      { label: 'Word Count', value: `${totalWords}` },
      { label: 'Read Time', value: `${readMins} min` },
    ],
  };
}

export function buildPageChartData<B>({
  doc,
  kind,
  title,
  category,
}: {
  doc: StructuredDoc<B>;
  kind: ChartKind;
  title: string;
  category: string;
}): PageChartData {
  if (kind === 'careers') return buildCareerCharts(doc, title);
  if (kind === 'services') return buildServiceCharts(doc, title);
  return buildBlogCharts(doc, category);
}

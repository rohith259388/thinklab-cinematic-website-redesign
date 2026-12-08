'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SERVICES } from '@/lib/content';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';

const byId = Object.fromEntries(SERVICES.map((s) => [s.id, s]));

/** Common starting points, each mapped to the services that solve it. */
const GOALS: { goal: string; note: string; picks: { id: string; why: string }[] }[] = [
  {
    goal: 'I need more leads',
    note: 'Bring in the right people, give them a reason to enquire, and never lose track of them.',
    picks: [
      { id: 'digital-marketing', why: 'SEO, ads and social that put you in front of buyers.' },
      { id: 'website-development', why: 'Landing pages built to turn visits into enquiries.' },
      { id: 'crm-services', why: 'Every lead captured, followed up and tracked.' },
    ],
  },
  {
    goal: 'My website isn’t converting',
    note: 'Traffic without enquiries usually means a speed, clarity or trust problem. We fix all three.',
    picks: [
      { id: 'website-development', why: 'Faster pages and conversion-focused structure.' },
      { id: 'brand-strategy', why: 'Messaging that makes the offer instantly clear.' },
      { id: 'digital-marketing', why: 'Better-matched traffic that is ready to act.' },
    ],
  },
  {
    goal: 'My brand feels inconsistent',
    note: 'One clear position, one look and one voice, carried into every channel.',
    picks: [
      { id: 'brand-strategy', why: 'Positioning, identity and messaging that hold together.' },
      { id: 'strategic-planning', why: 'A roadmap so every channel tells the same story.' },
      { id: 'pr-events', why: 'Moments that put the new brand in front of people.' },
    ],
  },
  {
    goal: 'We’re buried in manual work',
    note: 'Connect your tools and let the repetitive work run itself.',
    picks: [
      { id: 'workflow-automation', why: 'Automations and AI assistants for repeat tasks.' },
      { id: 'crm-services', why: 'One system for customers, pipelines and follow-ups.' },
    ],
  },
  {
    goal: 'I don’t know where to start',
    note: 'Start with a plan. We map where growth is leaking and what to fix first.',
    picks: [
      { id: 'strategic-planning', why: 'Market analysis, channels, budgets and milestones.' },
      { id: 'digital-marketing', why: 'Usually the fastest first win once the plan is set.' },
    ],
  },
];

/**
 * "Where are you stuck?": pick a goal and the matching services slide in,
 * each with the reason it is in the mix.
 */
export default function ServiceMatcher() {
  const [active, setActive] = useState(0);
  const g = GOALS[active];

  return (
    <section className="srv-matcher section-pad" aria-label="Find the right services">
      <div className="section-heading">
        <h2>
          <CmsText field="services.matcher.title" split><SplitWords text="Where are" /></CmsText>
          <br />
          <span className="muted">
            <CmsText field="services.matcher.accent" split><SplitWords text="you stuck?" /></CmsText>
          </span>
        </h2>
        <p>
          <CmsText field="services.matcher.body">Pick the closest one. We’ll show you where we’d start.</CmsText>
        </p>
      </div>

      <div className="srv-matcher-grid">
        <div className="srv-goals" role="tablist" aria-label="Your goal">
          {GOALS.map((item, i) => (
            <button
              key={item.goal}
              type="button"
              role="tab"
              id={`goal-${i}`}
              aria-selected={active === i}
              aria-controls="goal-panel"
              className="srv-goal"
              onClick={() => setActive(i)}
            >
              <span>{item.goal}</span>
              <ArrowUpRight size={20} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div id="goal-panel" role="tabpanel" aria-labelledby={`goal-${active}`} className="srv-answer" key={active}>
          <span className="micro-label">Where we’d start</span>
          <p className="srv-answer-note">{g.note}</p>
          <ol className="srv-answer-list">
            {g.picks.map((pick, i) => {
              const s = byId[pick.id];
              if (!s) return null;
              return (
                <li key={pick.id} style={{ animationDelay: `${0.08 + i * 0.08}s` }}>
                  <Link href={`/services/${s.id}`}>
                    <span className="srv-answer-step">{String(i + 1).padStart(2, '0')}</span>
                    <span className="srv-answer-text">
                      <strong>{s.title.replace('Workflow/AI', 'Workflow / AI')}</strong>
                      <span>{pick.why}</span>
                    </span>
                    <span className="round-arrow" aria-hidden="true">
                      <ArrowUpRight size={18} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

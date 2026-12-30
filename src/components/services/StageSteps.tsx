'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Plus } from 'lucide-react';
import { watchInView } from '@/lib/inview';
import './stage-steps.css';

/**
 * Each page's stages in brief, in page order: `line` sums up the stage's own copy and `get` is
 * what the client has at the end of it. Change these when that copy changes.
 */
const BRIEFS = {
  'digital-marketing': [
    { line: 'Keyword research, market analysis and clear growth goals.', get: 'Your strategy' },
    { line: 'Your plan, tracking tools, content and campaign assets.', get: 'Ready to launch' },
    { line: 'SEO, paid ads, content and social media, always improving.', get: 'Traffic and leads' },
    { line: 'Rankings, traffic and conversions, tracked and refined.', get: 'Regular reports' },
  ],
  'website-development': [
    { line: 'Your goals, your audience and what the site has to do.', get: 'A clear plan' },
    { line: 'Modern, responsive layouts in your brand’s own style.', get: 'Your design' },
    { line: 'A secure, SEO friendly build, tested for speed.', get: 'A tested website' },
    { line: 'We put it live, then watch, support and update it.', get: 'A live website' },
  ],
  'brand-strategy': [
    { line: 'Your industry, your competitors and the people you want to reach.', get: 'Market insight' },
    { line: 'What your brand stands for and what sets it apart.', get: 'A clear position' },
    { line: 'How your brand sounds and looks, everywhere it appears.', get: 'Your voice and look' },
    { line: 'Clear steps for your marketing, website and customers.', get: 'Brand guidelines' },
  ],
  'workflow-automation': [
    { line: 'How your work runs today, and which parts can run themselves.', get: 'A clear picture' },
    { line: 'An efficient structure, made for the way your business works.', get: 'Your workflow plan' },
    { line: 'Automation tools, joined to the platforms you already use.', get: 'Working automation' },
    { line: 'We keep improving each workflow so it performs at its best.', get: 'Ongoing improvement' },
  ],
  'crm-services': [
    { line: 'How you sell today, the tools you use and the CRM you need.', get: 'The right CRM plan' },
    { line: 'Pipelines, user roles, fields and dashboards that match your business.', get: 'Your own CRM' },
    { line: 'Website forms and marketing tools joined up, with follow ups automated.', get: 'Everything connected' },
    { line: 'We guide your team, watch how the CRM performs and keep improving it.', get: 'A confident team' },
  ],
  'strategic-planning': [
    { line: 'Where your business stands today and what holds it back.', get: 'Clear priorities' },
    { line: 'Your industry, your customers and what competitors are doing.', get: 'A stronger position' },
    { line: 'One roadmap with goals, KPIs and the actions that come first.', get: 'Your growth roadmap' },
    { line: 'Hands-on guidance, and a plan that improves with every review.', get: 'Measurable results' },
  ],
  'pr-events': [
    { line: 'Your brand, the people you want there and what the event is for.', get: 'A clear event plan' },
    { line: 'Digital campaigns that put your event in front of the right people.', get: 'The right audience' },
    { line: 'Organised registrations, coordinated guests and plenty to take part in.', get: 'An event that engages' },
    { line: 'Closer ties with your audience and community, and a brand more people see.', get: 'More visibility' },
  ],
};

/** How firmly a reel is drawn to its place: higher is quicker. */
const PULL = 6.5;
/** A reel holds two digits, 0 and the stage's own: 0 shows the first, 1 the second (1em apart, as in stage-steps.css). */
const turn = (at: number) => `translateY(${(-at).toFixed(4)}em)`;

/**
 * The process as the Services page shows its results: big silk figures on a staircase and a few
 * words each. The figures roll from 00 to their own number with the scroll, and pointing at a stage (a tap on
 * touch screens, Enter on a keyboard) brings in its full copy.
 */
export default function StageSteps({ steps, page }: { steps: { title: string; text: string }[]; page: keyof typeof BRIEFS }) {
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const pointer = useRef('');

  // The figures follow the scroll: each reel glides once, straight from 0 to its own number, as the
  // stage comes up the screen, and back again below it.
  useEffect(() => {
    const el = list.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const reels = [...el.querySelectorAll<HTMLElement>('.st-figure')].map((box) => ({ box, strip: box.querySelector<HTMLElement>('.st-reel > span')!, at: 0, speed: 0 }));
    const show = (r: (typeof reels)[number]) => { r.strip.style.transform = turn(r.at); };
    let raf = 0;
    let before = 0;
    const roll = (now: number) => {
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60;
      const ease = Math.exp(-PULL * dt);
      const h = window.innerHeight;
      let moving = false;
      const goals = reels.map((r) => (r.box.getBoundingClientRect().top < h * 0.72 ? 1 : 0));
      reels.forEach((r, i) => {
        const off = r.at - goals[i];
        if (!off && !r.speed) return;
        // A spring with no bounce, the same at any frame rate
        const push = (r.speed + PULL * off) * dt;
        r.at = goals[i] + (off + push) * ease;
        r.speed = (r.speed - PULL * push) * ease;
        if (Math.abs(r.at - goals[i]) < 0.001 && Math.abs(r.speed) < 0.01) {
          r.at = goals[i];
          r.speed = 0;
        } else moving = true;
        show(r);
      });
      before = moving ? now : 0;
      raf = moving ? requestAnimationFrame(roll) : 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(roll); };
    reels.forEach(show);
    const io = new IntersectionObserver(([e]) => {
      window.removeEventListener('scroll', wake);
      if (e.isIntersecting) window.addEventListener('scroll', wake, { passive: true });
      wake();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', wake);
      cancelAnimationFrame(raf);
      reels.forEach((r) => { r.at = 1; show(r); });
    };
  }, []);

  // Room for the lowest stage to unfold, so nothing below the section moves when one does.
  useEffect(() => {
    const el = list.current!;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      let closed = 0;
      let opened = 0;
      for (const li of el.children) {
        const box = li.getBoundingClientRect();
        const folds = [...li.querySelectorAll('.st-fold')];
        const [line = 0, full = 0] = folds.map((f) => f.firstElementChild!.scrollHeight);
        const rest = box.top - top + box.height - folds.reduce((sum, f) => sum + f.getBoundingClientRect().height, 0);
        closed = Math.max(closed, rest + line);
        opened = Math.max(opened, rest + full);
      }
      el.style.setProperty('--tall', `${Math.ceil(opened)}px`);
      el.style.setProperty('--room', `${Math.max(0, Math.ceil(opened - closed))}px`);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  const mouse = (e: PointerEvent, to: number | null) => { if (e.pointerType === 'mouse') setOpen(to); };

  // The line under each stage runs out to its button as the stage arrives.
  useEffect(() => {
    const el = list.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stops = [...el.children].map((li) => {
      li.setAttribute('data-wait', '');
      const stop = watchInView(li, 14, () => {
        li.removeAttribute('data-wait');
        stop();
      });
      return stop;
    });
    return () => {
      stops.forEach((stop) => stop());
      [...el.children].forEach((li) => li.removeAttribute('data-wait'));
    };
  }, []);

  return (
    <ol ref={list} className="hx-steps st">
      {steps.map((s, i) => {
        const isOpen = i === open;
        const brief = BRIEFS[page][i];
        return (
          <li key={s.title} className="hx-step" data-open={isOpen || undefined} style={{ '--i': i } as CSSProperties} onPointerEnter={(e) => mouse(e, i)} onPointerLeave={(e) => mouse(e, null)} onPointerDown={(e) => { pointer.current = e.pointerType; }}>
            <span className="st-figure" aria-hidden="true">
              <span className="hx-step-num">0</span>
              <span className="st-reel">
                <span style={{ transform: turn(1) }}>
                  <span className="hx-step-num">0</span>
                  <span className="hx-step-num">{i + 1}</span>
                </span>
              </span>
            </span>
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={`${id}-${i}`} onClick={(e) => { if (e.detail === 0 || pointer.current !== 'mouse') setOpen(isOpen ? null : i); }}>{s.title}</button>
            </h3>
            {brief && <div className="st-fold st-line"><p>{brief.line}</p></div>}
            <div id={`${id}-${i}`} className="st-fold st-full"><p>{s.text}</p></div>
            <div className="st-foot">
              {brief && <p><span>You get</span>{brief.get}</p>}
              <i aria-hidden="true"><Plus size={22} /></i>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

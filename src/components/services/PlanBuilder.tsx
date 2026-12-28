'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Phone } from 'lucide-react';
import { BRAND, SERVICES } from '@/lib/content';
import { SplitWords } from '@/components/ui/Reveal';
import { SECONDARY_BUTTON_CLASS } from '@/components/ui/SiteButton';

/** What visitors tell us, and the services that answer it, most important first. */
const GOALS: { label: string; picks: string[] }[] = [
  { label: 'I need more leads', picks: ['digital-marketing', 'website-development', 'crm-services'] },
  { label: 'My website isn’t converting', picks: ['website-development', 'brand-strategy'] },
  { label: 'Nobody knows my brand', picks: ['brand-strategy', 'digital-marketing', 'pr-events'] },
  { label: 'I’m buried in manual work', picks: ['workflow-automation', 'crm-services'] },
  { label: 'I’m launching something new', picks: ['strategic-planning', 'brand-strategy', 'pr-events'] },
  { label: 'I don’t know where to start', picks: ['strategic-planning'] },
];

const WHEN = ['As soon as possible', 'In the next month or two', 'Just exploring'];

const WHY: Record<string, string> = {
  'digital-marketing': 'to put you in front of people already looking',
  'website-development': 'to turn their visits into enquiries',
  'brand-strategy': 'to give them a reason to pick you',
  'workflow-automation': 'to take the repeat work off your team',
  'crm-services': 'to follow up every single lead',
  'strategic-planning': 'to decide what to fix first',
  'pr-events': 'to get people talking',
};

/** Services for the chosen goals: the ones most goals call for come first. At most four. */
function planFor(goals: string[]) {
  const score = new Map<string, number>();
  for (const g of GOALS.filter((x) => goals.includes(x.label))) {
    g.picks.forEach((id, i) => score.set(id, (score.get(id) ?? 0) + 3 - i));
  }
  return [...score]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id]) => SERVICES.find((s) => s.id === id)!);
}

const nice = (t: string) => t.replace('Workflow/AI', 'Workflow & AI');

/** Three quick steps: the plan writes itself beside them, then arrives as a normal enquiry. */
export default function PlanBuilder() {
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState<string[]>([]);
  const [when, setWhen] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const plan = planFor(goals);

  const go = (to: number) => {
    setError('');
    setStep(to);
    // Move screen readers and keyboards to the new question, without scrolling the page.
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };

  const toggle = (g: string) => setGoals((all) => (all.includes(g) ? all.filter((x) => x !== g) : [...all, g]));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? '').trim();
    if (get('phone').replace(/\D/g, '').length < 7) {
      setError('Please enter a phone number with at least 7 digits.');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: get('name'),
          email: get('email'),
          phone: get('phone'),
          company: get('company'),
          service: plan[0]?.title ?? '',
          message: [
            'Growth plan request from the Services page.',
            `Needs: ${goals.join('; ')}`,
            `Suggested services: ${plan.map((s) => s.title).join(', ')}`,
            `Start: ${when}`,
          ].join('\n'),
          source: 'services-plan',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      setName(get('name').split(/\s+/)[0]);
      setStatus('done');
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    } catch (err) {
      // A failed fetch throws TypeError; anything else carries the server's own message.
      const message = err instanceof Error && !(err instanceof TypeError) && !(err instanceof SyntaxError) ? err.message : '';
      setError(message || 'We couldn’t send that. Please check your connection and try again.');
      setStatus('idle');
    }
  };

  return (
    <section id="plan" className="sx-plan" aria-label="Build your growth plan">
      <header>
        <h2>
          <SplitWords text="Get your growth plan." />
        </h2>
        <p>Three quick questions. It takes shape as you answer.</p>
      </header>

      <div className="sx-plan-grid">
        <div className="sx-ask">
          {status === 'done' ? (
            <div className="sx-step" key="done" role="status">
              <h3 ref={heading} tabIndex={-1}>Thanks, {name}. We’ve got your plan.</h3>
              <p>
                Someone from our team will reply within one business day. If you’d rather talk now, call us.
              </p>
              <div className="sx-call">
                {BRAND.phones.map((p) => (
                  <a key={p.href} href={p.href}><Phone size={17} aria-hidden="true" /> {p.region}: {p.label}</a>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="sx-progress" role="progressbar" aria-label="Plan progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1}>
                <i style={{ transform: `scaleX(${(step + 1) / 3})` }} />
              </div>

              {step === 0 && (
                <div className="sx-step" key="0">
                  <h3 ref={heading} tabIndex={-1}>What’s going on?</h3>
                  <p>Pick everything that sounds like you.</p>
                  <div className="sx-options">
                    {GOALS.map((g) => (
                      <button key={g.label} type="button" aria-pressed={goals.includes(g.label)} onClick={() => toggle(g.label)}>
                        {g.label}
                        <Check size={18} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div className="sx-nav">
                    <button type="button" className={`sx-next ${SECONDARY_BUTTON_CLASS}`} disabled={!goals.length} onClick={() => go(1)}>
                      Next <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="sx-step" key="1">
                  <h3 ref={heading} tabIndex={-1}>When would you like to start?</h3>
                  <p>No wrong answer. It helps us know how quickly to move.</p>
                  <div className="sx-options">
                    {WHEN.map((w) => (
                      <button key={w} type="button" aria-pressed={when === w} onClick={() => { setWhen(w); go(2); }}>
                        {w}
                        <ArrowRight size={18} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div className="sx-nav">
                    <button type="button" className="sx-back" onClick={() => go(0)}><ArrowLeft size={18} aria-hidden="true" /> Back</button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <form className="sx-step" key="2" onSubmit={submit} aria-label="Growth plan request">
                  <h3 ref={heading} tabIndex={-1}>Who should we send it to?</h3>
                  <p>A real person will read this and reply within one business day.</p>
                  <div className="sx-fields">
                    <label>Your name<input name="name" required minLength={2} maxLength={160} autoComplete="name" /></label>
                    <label>Phone<input name="phone" type="tel" required maxLength={25} autoComplete="tel" placeholder="With country code" /></label>
                    <label>Email<input name="email" type="email" required maxLength={220} autoComplete="email" /></label>
                    <label>Business name (optional)<input name="company" maxLength={220} autoComplete="organization" /></label>
                  </div>
                  {error && <p role="alert" className="sx-error">{error}</p>}
                  <div className="sx-nav">
                    <button type="button" className="sx-back" onClick={() => go(1)}><ArrowLeft size={18} aria-hidden="true" /> Back</button>
                    <button type="submit" className={`sx-next ${SECONDARY_BUTTON_CLASS}`} disabled={status === 'sending'}>
                      {status === 'sending' ? 'Sending' : 'Send me my plan'}
                      {status === 'sending'
                        ? <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                        : <ArrowRight size={18} aria-hidden="true" />}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        <aside className="sx-paper" aria-live="polite">
          <h3>Your plan</h3>
          {plan.length === 0 ? (
            <p className="sx-paper-empty">Pick what sounds like you and it’ll start filling in here.</p>
          ) : (
            <ol>
              {plan.map((s, i) => (
                <li key={s.id}>
                  <strong>{nice(s.title)}</strong>
                  <span>{i === 0 ? 'First, ' : i === plan.length - 1 ? 'Finally, ' : 'Then '}{WHY[s.id]}</span>
                </li>
              ))}
            </ol>
          )}
          {when && <p className="sx-paper-when">Start: {when.toLowerCase()}</p>}
        </aside>
      </div>
    </section>
  );
}

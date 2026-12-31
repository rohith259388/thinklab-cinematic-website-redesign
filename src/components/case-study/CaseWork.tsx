'use client';

import { useId, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { Part } from './case';
import CaseCopy from './CaseCopy';
import CaseScene, { scenesFor } from './scenes';

/** How much copy there is: a line or two is set large, and a lot of it gets more of the stage. */
const amount = (w: Part) => {
  const n = w.bits.reduce((sum, b) => sum + (b.kind === 'p' ? b.text.length : b.kind === 'list' ? b.items.reduce((m, t) => m + Math.max(40, t.title.length + (t.body?.length ?? 0)), 0) : 60), 0);
  return !n ? 'none' : n < 240 ? 'little' : n > 900 ? 'most' : n > 560 ? 'much' : undefined;
};

const PHONE = '(max-width: 900px)';

/**
 * "What we did": the pieces of work as a list, with one open at a time on the stage beside it.
 * On phones the list folds open in place. All of the copy is on the page from the start.
 */
export default function CaseWork({ work, client }: { work: Part[]; client: { name: string; image: string } }) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(0);
  const scenes = scenesFor(work.map((w) => w.title));

  const choose = (i: number) => {
    const phone = window.matchMedia(PHONE).matches;
    setOpen(phone && i === open ? -1 : i);
    if (!phone) return;
    // The one folding away above can carry this one off the top of the screen.
    window.setTimeout(() => {
      const row = list.current?.children[i];
      if (row && row.getBoundingClientRect().top < 80) row.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 520);
  };

  // The button just pressed goes with its panel, so the keyboard moves on to the one that replaces it.
  const goOn = (i: number) => {
    choose(i);
    window.setTimeout(() => list.current?.children[i]?.querySelector<HTMLElement>('.cs-act-next')?.focus({ preventScroll: true }), 60);
  };

  return (
    <ul ref={list} className="cs-work" data-many={work.length > 6 || undefined} style={{ '--n': work.length } as CSSProperties}>
      {work.map((w, i) => {
        const next = (i + 1) % work.length;
        return (
          <li key={w.title} data-open={i === open || undefined}>
            <h3>
              <button type="button" aria-expanded={i === open} aria-controls={`${id}-${i}`} onClick={() => choose(i)}>
                {w.title}<Plus aria-hidden="true" />
              </button>
            </h3>
            <div id={`${id}-${i}`} className="cs-act">
              <div>
                <div className="cs-act-in" data-copy={amount(w)}>
                  <div className="cs-act-copy">
                    <strong aria-hidden="true">{w.title}</strong>
                    {w.bits.length > 0 && <CaseCopy bits={w.bits} />}
                    {work.length > 1 && (
                      <button type="button" className="cs-act-next" onClick={() => goOn(next)}>
                        <span className="sr-only">Next: </span>{work[next].title}<ArrowRight size={20} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <CaseScene scene={scenes[i]} client={client} />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

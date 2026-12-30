'use client';

import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import ReasonRibbons from './ReasonRibbons';
import type { ReasonSet } from './reason-shapes';
import './why-reasons.css';

/**
 * The reasons to choose us as a list of large names, one open at a time: pointing at a name
 * (a tap on touch screens, Enter on a keyboard) drops its words down and fills its ribbon.
 */
export default function WhyReasons({ items, set }: { items: { title: string; text: string }[]; set: ReasonSet }) {
  const id = useId();
  const [open, setOpen] = useState(0);

  return (
    <div className="wy-body">
      <ReasonRibbons active={open} set={set} />
      <ul className="wy-list" data-long={items.some((it) => it.text.length > 200) || undefined}>
        {items.map((it, i) => (
          <li key={it.title} data-open={i === open || undefined} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(i); }}>
            <h3>
              <button type="button" aria-expanded={i === open} aria-controls={`${id}-${i}`} onClick={() => setOpen(i)}>
                {it.title}
                <Plus size={26} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </h3>
            <div id={`${id}-${i}`} className="wy-more"><p>{it.text}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

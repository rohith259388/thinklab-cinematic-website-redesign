import { Fragment } from 'react';
import type { Bit } from './case';

/** The editor's copy: paragraphs, lists and "A → B → C" journeys. */
export default function CaseCopy({ bits }: { bits: Bit[] }) {
  return (
    <div className="cs-copy">
      {bits.map((b, i) =>
        b.kind === 'p' ? (b.html ? <p key={i} dangerouslySetInnerHTML={{ __html: b.html }} /> : <p key={i}>{b.text}</p>)
        : b.kind === 'raw' ? <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />
        : (
          <Fragment key={i}>
            {b.intro && <p className="cs-intro">{b.intro}</p>}
            {b.kind === 'flow' ? (
              <ol className="cs-flow">{b.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            ) : (
              <ul data-wide={b.items.some((it) => it.body || it.title.length > 34) || undefined}>
                {b.items.map((it) => <li key={it.title}>{it.body ? <><strong>{it.title}</strong>: {it.body}</> : it.title}</li>)}
              </ul>
            )}
          </Fragment>
        ),
      )}
    </div>
  );
}

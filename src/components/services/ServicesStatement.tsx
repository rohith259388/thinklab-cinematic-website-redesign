'use client';

import { useEffect, useRef } from 'react';
import { ensureGsap } from '@/lib/gsap';

const STATEMENT =
  'We don’t sell services in isolation. Marketing brings attention, your website turns it into enquiries, your brand makes you memorable and automation lets it all scale, so every effort compounds.';

/** One large sentence whose words turn from grey to ink as it scrolls through the screen. */
export default function ServicesStatement() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLElement>('[data-w]'));
    const { ScrollTrigger } = ensureGsap();
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      end: 'bottom 45%',
      scrub: 0.4,
      onUpdate: (self) => {
        const lit = self.progress * words.length;
        words.forEach((w, i) => w.toggleAttribute('data-lit', i < lit));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <section className="srv-statement section-pad" aria-label="How our services connect">
      <span className="micro-label">One connected system</span>
      <p ref={ref} aria-label={STATEMENT}>
        {STATEMENT.split(' ').map((w, i) => (
          <span key={i} data-w aria-hidden="true">
            {w}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}

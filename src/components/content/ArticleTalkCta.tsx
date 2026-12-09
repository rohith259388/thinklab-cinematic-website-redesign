import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/**
 * Centered contact CTA button placed in the middle of an Insights article body.
 */
export default function ArticleTalkCta() {
  return (
    <div className="art-talk" role="region" aria-label="Talk to an expert">
      <Link href="/contact" className="art-talk-btn art-talk-btn--primary">
        <span>Talk to an expert</span>
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

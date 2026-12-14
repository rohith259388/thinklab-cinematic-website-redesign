import { PrimaryButton } from '@/components/ui/SiteButton';

/**
 * Centered contact CTA button placed in the middle of an Insights article body.
 */
export default function ArticleTalkCta() {
  return (
    <div className="art-talk" role="region" aria-label="Talk to an expert">
      <PrimaryButton href="/contact">Talk to an expert</PrimaryButton>
    </div>
  );
}

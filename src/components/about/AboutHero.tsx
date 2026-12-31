import { CmsText } from '@/components/cms/Canvas';
import HeroScene from '@/components/hero3d/HeroScene';
import { PrimaryButton } from '@/components/ui/SiteButton';
import './about-hero.css';

/** About hero: a glass sculpture between the two halves of the headline (glassRing.ts). */
export default function AboutHero({ title, accent, body, button }: { title: string; accent: string; body: string; button: string }) {
  return (
    <header className="abh" data-occlude data-light-surface>
      <h1>
        <span><CmsText field="hero.title">{title}</CmsText></span>{' '}
        <span className="abh-accent"><CmsText field="hero.accent">{accent}</CmsText></span>
      </h1>
      <div className="abh-foot">
        <p><CmsText field="hero.body">{body}</CmsText></p>
        <PrimaryButton href="/contact">{button}</PrimaryButton>
      </div>
      <HeroScene scene="glass" />
    </header>
  );
}

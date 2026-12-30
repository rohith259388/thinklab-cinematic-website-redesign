import { PrimaryButton } from '@/components/ui/SiteButton';
import { isDarkLogoCard, isProjectCover } from '@/components/transition/cardShader';
import { logoMark } from '@/lib/logo-marks';
import type { Case } from './case';
import ClientLogo from './ClientLogo';

/**
 * The opening: the client's logo on its own colour, with the story in one line and its results on a
 * panel below. The logo says who it is, so the name is only there for screen readers and search. A project card opens into exactly this frame (see
 * ProjectTransition's heroInset, which mirrors `.cs-hero-logo`).
 */
export default function CaseHero({ slug, name, descriptor, image, alt, study }: { slug: string; name: string; descriptor?: string; image: string; alt: string; study: Case }) {
  const cover = isProjectCover(image, slug), dark = cover || isDarkLogoCard(slug);
  return (
    <section
      className="cs-hero"
      data-project-hero={slug}
      data-project-cover={cover ? '1' : undefined}
      data-project-dark={dark && !cover ? '1' : undefined}
      data-light-surface={dark ? undefined : ''}
      data-dark={dark || undefined}
      style={dark ? { background: logoMark(image)?.bg } : undefined}
    >
      {image && <div className="cs-hero-logo" data-picture={cover || undefined}><ClientLogo src={image} alt={alt} eager /></div>}

      <h1 className="sr-only">{name}{descriptor && ` — ${descriptor}`}</h1>

      <div className="cs-hero-foot" data-pt-copy="">
        <div className="cs-panel" data-light-surface={dark ? '' : undefined}>
          <div className="cs-panel-say">
            <p>{study.opening}</p>
            <PrimaryButton href="/contact">Start a similar project</PrimaryButton>
          </div>
          {study.metrics.length > 0 && (
            <dl>
              {study.metrics.slice(0, 2).map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

import CmsPage from '@/components/cms/Page';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { serviceDetails, toProjectCard } from '@/lib/live';
import { entries, resolveRedirect } from '@/lib/cms/public';
import { PROJECT_LOGO, SERVICE_PROJECTS, type ServiceProject } from '@/lib/landing-pages';
import { relatedLinks } from '@/lib/related';
import ServiceLanding from '@/components/landing/ServiceLanding';
import { BRAND } from '@/lib/content';
import { normalizeTitle } from '@/lib/seo';

// Explicit, keyword-bearing titles where the normalized title doesn't work on its own (the
// two services an SEO review called out by name, and "CRM Services", too short at 23
// characters with the brand suffix); every other service uses its normalized title.
const SEO_TITLE_OVERRIDES: Record<string, string> = {
  'digital-marketing': 'Digital Marketing Services in Vijayawada',
  'website-development': 'Website Development in Vijayawada',
  'crm-services': 'CRM Setup & Sales Pipeline Services',
};

type Props = { params: Promise<{ slug: string }> };

/** Completed projects for the service's logo strip; `matched` is false when it falls back to every client. */
async function serviceProjects(slug: string): Promise<{ matched: boolean; items: ServiceProject[] }> {
  const cards = (await entries('projects')).filter((p) => !p.archive).map(toProjectCard);
  const wanted = SERVICE_PROJECTS[slug];
  const picked = wanted ? wanted.map((s) => cards.find((c) => c.slug === s)).filter((c) => c !== undefined) : [];
  // Fewer than three matches don't make a strip: those lead, followed by the other clients.
  const matched = picked.length >= 3;
  const list = matched ? picked : [...picked, ...cards.filter((c) => !picked.includes(c))];
  return {
    matched,
    items: list.map((c) => {
      const known = PROJECT_LOGO[c.slug];
      // CMS-only projects carry the generic tag line; their category ("Legal Services | Australia") says more.
      const generic = c.tags === 'Design · Development · Strategy' && c.category && c.category !== 'Selected work';
      const card: ServiceProject = { slug: c.slug, title: c.title, href: c.href, tags: generic ? c.category : c.tags };
      if (known?.cover) return { ...card, logo: c.image, cover: true };
      if (known) return { ...card, logo: c.image.startsWith('http') ? c.image : (known.logo ?? `/images/live/${c.slug}_logo.webp`), dark: known.dark };
      // A project added later in the CMS: its image is shown if it looks like a logo.
      if (known === undefined && /(_transparent\.(png|webp)|\.(png|svg))$/i.test(c.image)) return { ...card, logo: c.image };
      return card;
    }),
  };
}
export function generateStaticParams() { return serviceDetails.filter(e => !e.archive).map(e => ({ slug: e.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = serviceDetails.find(e => e.slug === slug);
  if (!entry) return { title: 'Page not found' };
  const title = SEO_TITLE_OVERRIDES[slug] || normalizeTitle(entry.title);
  const description = entry.summary.slice(0, 160);
  const path = `/services/${slug}`;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, images: ['/opengraph-image'] } };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const redir = await resolveRedirect(`/services/${slug}`);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }
  const entry = serviceDetails.find(e => e.slug === slug);
  if (!entry) notFound();
  if (entry.archive) redirect(entry.source);
  return (
    <CmsPage path={`/services/${slug}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'Service',
              name: entry.title,
              description: entry.summary,
              provider: { '@type': 'Organization', name: BRAND.name },
              areaServed: BRAND.locations,
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Services', item: 'https://www.thinklabdigitalsolutions.com/services' },
                { '@type': 'ListItem', position: 2, name: entry.title, item: `https://www.thinklabdigitalsolutions.com/services/${slug}` },
              ],
            },
          ]),
        }}
      />
      <ServiceLanding entry={entry} related={await relatedLinks('services', entry)} projects={await serviceProjects(slug)} />
    </CmsPage>
  );
}

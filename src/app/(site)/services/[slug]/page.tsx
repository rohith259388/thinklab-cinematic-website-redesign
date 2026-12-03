import CmsPage from '@/components/cms/Page';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { serviceDetails } from '@/lib/live';
import { resolveRedirect } from '@/lib/cms/public';
import { relatedLinks } from '@/lib/related';
import DetailPage from '@/components/content/DetailPage';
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
      <DetailPage entry={entry} page="services" back="/services" label="Services" related={await relatedLinks('services', entry)} />
    </CmsPage>
  );
}

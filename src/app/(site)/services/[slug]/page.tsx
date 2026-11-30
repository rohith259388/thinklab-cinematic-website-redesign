import CmsPage from '@/components/cms/Page';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { serviceDetails } from '@/lib/live';
import DetailPage from '@/components/content/DetailPage';
import { BRAND } from '@/lib/content';
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return serviceDetails.filter(e => !e.archive).map(e => ({ slug: e.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = serviceDetails.find(e => e.slug === slug);
  if (!entry) return { title: 'Page not found' };
  const description = entry.summary.slice(0, 160);
  const path = `/services/${slug}`;
  return { title: entry.title, description, alternates: { canonical: path }, openGraph: { title: entry.title, description, url: path } };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const entry = serviceDetails.find(e => e.slug === slug);
  if (!entry) notFound();
  if (entry.archive) redirect(entry.source);
  return (
    <CmsPage>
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
      <DetailPage entry={entry} page="services" back="/services" label="Services" />
    </CmsPage>
  );
}

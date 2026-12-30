import CmsPage from '@/components/cms/Page';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { serviceDetails, toProjectCard } from '@/lib/live';
import { entries, resolveRedirect } from '@/lib/cms/public';
import { clientLogo, SERVICE_PROJECTS, type ServiceProject } from '@/lib/landing-pages';
import { relatedLinks } from '@/lib/related';
import ServicePage from '@/components/services/ServicePage';
import StrategicPlanningCards from '@/components/landing/StrategicPlanningCards';
import { BRAND } from '@/lib/content';
import { normalizeTitle } from '@/lib/seo';

// Explicit, keyword-bearing titles where the normalized title doesn't work on its own (the
// two services an SEO review called out by name, and "CRM Services", too short at 23
// characters with the brand suffix); every other service uses its normalized title.
const SEO_TITLE_OVERRIDES: Record<string, string> = {
  'digital-marketing': 'Digital Marketing Services in Vijayawada',
  'website-development': 'Website Development in Vijayawada',
  'crm-services': 'CRM Setup & Sales Pipeline Services',
  'seo-company-vijayawada': 'SEO Company in Vijayawada',
  'google-ads-agency-vijayawada': 'Google Ads Agency in Vijayawada',
  'social-media-marketing-agency-vijayawada': 'Social Media Marketing Agency in Vijayawada',
  'real-estate-digital-marketing-vijayawada': 'Real Estate Digital Marketing in Vijayawada',
  'web-development-company-vijayawada': 'Web Development Company in Vijayawada',
};

// The summary is shared with other pages (the same sentence opens the city guides), so the
// main service page gets its own description.
const DESCRIPTION_OVERRIDES: Record<string, string> = {
  'digital-marketing': 'Digital marketing services in Vijayawada and Sydney: SEO, Google Ads, social media and content that bring in qualified leads. See our work and talk to us.',
};

type Props = { params: Promise<{ slug: string }> };

/** Question/answer pairs under a "Frequently Asked Questions" heading, for FAQPage schema. */
function faqOf(blocks: { type: string; text: string }[]) {
  const start = blocks.findIndex((b) => b.type === 'h2' && /frequently asked/i.test(b.text));
  if (start < 0) return [];
  const faq: { q: string; a: string }[] = [];
  for (const b of blocks.slice(start + 1)) {
    if (b.type === 'h2') break;
    if (b.type === 'h3') faq.push({ q: b.text, a: '' });
    else if (b.type === 'p' && faq.length) faq[faq.length - 1].a = `${faq[faq.length - 1].a} ${b.text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')}`.trim();
  }
  return faq;
}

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
      // CMS-only projects carry the generic tag line; their category ("Legal Services | Australia") says more.
      const generic = c.tags === 'Design · Development · Strategy' && c.category && c.category !== 'Selected work';
      return { slug: c.slug, title: c.title, href: c.href, tags: generic ? c.category : c.tags, summary: c.summary, ...clientLogo(c.slug, c.image) };
    }),
  };
}
/** The service's related articles with their covers. */
async function insightsFor(entry: Parameters<typeof relatedLinks>[1]) {
  const [{ posts }, all] = await Promise.all([relatedLinks('services', entry), entries('blog')]);
  return posts.map(({ href, title }) => {
    const post = all.find((a) => href === `/blog/${a.slug}`);
    return { href, title, image: post?.image || undefined, date: post?.date || undefined };
  });
}
export function generateStaticParams() { return serviceDetails.filter(e => !e.archive).map(e => ({ slug: e.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = serviceDetails.find(e => e.slug === slug);
  if (!entry) return { title: 'Page not found' };
  const title = SEO_TITLE_OVERRIDES[slug] || normalizeTitle(entry.title);
  const description = DESCRIPTION_OVERRIDES[slug] || entry.summary.slice(0, 160);
  const path = `/services/${slug}`;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, images: ['/images/og-default.png'] } };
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
  const faq = faqOf(entry.blocks);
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
            ...(faq.length
              ? [{
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
                }]
              : []),
          ]),
        }}
      />
      {slug === 'strategic-planning' ? (
        <StrategicPlanningCards entry={entry} projects={await serviceProjects(slug)} insights={await insightsFor(entry)} />
      ) : (
        <ServicePage entry={entry} related={await relatedLinks('services', entry)} projects={await serviceProjects(slug)} />
      )}
    </CmsPage>
  );
}

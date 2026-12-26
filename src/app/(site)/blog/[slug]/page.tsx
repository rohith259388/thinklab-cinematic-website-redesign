import CmsPage from '@/components/cms/Page';
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { entries, previewDocument, databaseDown, resolveRedirect } from "@/lib/cms/public";
import { withSafeHtml } from '@/lib/cms/safe-html';
import { relatedLinks } from '@/lib/related';
import ArticleTemplate from "@/components/content/ArticleTemplate";
import { BRAND } from "@/lib/content";
import { isoDate, absoluteUrl, stripBrandSuffix, shortTitle, breadcrumbSchema, pickTitle, DESCRIPTION_OVERRIDES } from "@/lib/seo";
type Props = { params: Promise<{ slug: string }> };
// Prebuild every published, non-archived entry (archived ones only redirect away).
// Entries published later are rendered on their first visit and cached from then on.
export async function generateStaticParams() {
  return (await entries("blog", { preview: false })).filter((e) => !e.archive).map((e) => ({ slug: e.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await entries("blog")).find((e) => e.slug === slug);
  if (!entry) return { title: "Page not found" };
  const title = pickTitle(`/blog/${slug}`, shortTitle(stripBrandSuffix(("seoTitle" in entry && entry.seoTitle) || entry.title)));
  const description =
    DESCRIPTION_OVERRIDES[`/blog/${slug}`] || ("seoDescription" in entry && entry.seoDescription) || entry.summary.slice(0, 160);
  const path = entry.canonical || `/blog/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "article", images: [entry.image || '/images/og-default.png'] },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const redir = await resolveRedirect(`/blog/${slug}`);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }
  const entry = (await entries("blog")).find((e) => e.slug === slug);
  if (!entry) {
    if (await databaseDown()) throw new Error('Content temporarily unavailable');
    notFound();
  }
  if (entry.archive && !(await previewDocument())) redirect(entry.source);
  return (
    <CmsPage path={`/blog/${slug}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: entry.title,
              description: entry.summary,
              image: absoluteUrl(entry.image),
              datePublished: isoDate(entry.date),
              dateModified: isoDate(entry.date),
              author: { "@type": "Organization", name: BRAND.name },
              publisher: { "@type": "Organization", name: BRAND.name },
              mainEntityOfPage: `https://www.thinklabdigitalsolutions.com/blog/${slug}`,
            },
            breadcrumbSchema([
              { name: "Insights", path: "/blog" },
              { name: entry.title, path: `/blog/${slug}` },
            ]),
          ]),
        }}
      />
      <ArticleTemplate entry={withSafeHtml(entry)} related={await relatedLinks('blog', entry)} />
    </CmsPage>
  );
}

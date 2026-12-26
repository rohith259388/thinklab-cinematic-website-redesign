import CmsPage from '@/components/cms/Page';
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { entries, previewDocument, databaseDown, resolveRedirect } from "@/lib/cms/public";
import { withSafeHtml } from '@/lib/cms/safe-html';
import { relatedLinks } from '@/lib/related';
import DetailPage from "@/components/content/DetailPage";
import { stripBrandSuffix, breadcrumbSchema, pickTitle, DESCRIPTION_OVERRIDES } from "@/lib/seo";
import { toProjectCard } from "@/lib/live";
import { toWorkItem } from "@/components/projects/data";
type Props = { params: Promise<{ slug: string }> };
// Prebuild every published, non-archived entry (archived ones only redirect away).
// Entries published later are rendered on their first visit and cached from then on.
export async function generateStaticParams() {
  return (await entries("projects", { preview: false })).filter((e) => !e.archive).map((e) => ({ slug: e.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await entries("projects")).find((e) => e.slug === slug);
  if (!entry) return { title: "Page not found" };
  // Several project titles are just the client's name ("Hreemkar Papers", "Bliss
  // Valley") with no indication it's a case study — titles that already have their
  // own descriptor (an em/en dash) are left alone.
  const hasDescriptor = /[–—]/.test(entry.title);
  const withCaseStudy = hasDescriptor ? entry.title : `${entry.title} Case Study`;
  const fallbackTitle = withCaseStudy.length <= 40 ? withCaseStudy : entry.title;
  const title = pickTitle(`/projects/${slug}`, stripBrandSuffix(("seoTitle" in entry && entry.seoTitle) || fallbackTitle));
  const description =
    DESCRIPTION_OVERRIDES[`/projects/${slug}`] || ("seoDescription" in entry && entry.seoDescription) || entry.summary.slice(0, 160);
  const path = entry.canonical || `/projects/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: [entry.image || '/images/og-default.png'] },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const redir = await resolveRedirect(`/projects/${slug}`);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }
  const all = await entries("projects");
  const entry = all.find((e) => e.slug === slug);
  if (!entry) {
    if (await databaseDown()) throw new Error('Content temporarily unavailable');
    notFound();
  }
  if (entry.archive && !(await previewDocument())) redirect(entry.source);
  // The case study's facts, "Next project" and the closing logo orbit come from the project list.
  const items = all.filter((e) => !e.archive).map((e) => toWorkItem(toProjectCard(e), e.date));
  const index = items.findIndex((i) => i.slug === slug);
  const current = index >= 0 ? items[index] : toWorkItem(toProjectCard(entry), entry.date);
  const order = index >= 0 ? [...items.slice(index + 1), ...items.slice(0, index)] : items;
  const next = order.find((i) => i.slug !== slug && i.image);
  return (
    <CmsPage path={`/projects/${slug}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbSchema([
              { name: "Projects", path: "/projects" },
              { name: entry.title, path: `/projects/${slug}` },
            ]),
          ),
        }}
      />
      <DetailPage
        entry={withSafeHtml(entry)}
        related={await relatedLinks('projects', entry)}
        page="projects"
        back="/projects"
        label="Projects"
        project={{ current, next, items, index: Math.max(index, 0) }}
      />
    </CmsPage>
  );
}

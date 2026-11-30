import CmsPage from '@/components/cms/Page';
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { entries, previewDocument } from "@/lib/cms/public";
import DetailPage from "@/components/content/DetailPage";
import { BRAND } from "@/lib/content";
import { isoDate } from "@/lib/seo";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await entries("careers")).find((e) => e.slug === slug);
  if (!entry) return { title: "Page not found" };
  const title = ("seoTitle" in entry && entry.seoTitle) || entry.title;
  const description =
    ("seoDescription" in entry && entry.seoDescription) || entry.summary.slice(0, 160);
  const path = entry.canonical || `/careers/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: ['/opengraph-image'] },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const entry = (await entries("careers")).find((e) => e.slug === slug);
  if (!entry) notFound();
  if (entry.archive && !(await previewDocument())) redirect(entry.source);
  // "Location: Hyderabad, HITEC City Office" -> city "Hyderabad", the rest kept as region/office detail.
  const rawLocation = entry.blocks.find((b) => b.text.startsWith("Location:"))?.text.replace("Location: ", "");
  const [city, ...rest] = rawLocation ? rawLocation.split(",").map((s) => s.trim()) : [];
  return (
    <CmsPage>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "JobPosting",
            title: entry.title,
            description: entry.summary,
            datePosted: isoDate(entry.date),
            hiringOrganization: { "@type": "Organization", name: BRAND.name, sameAs: "https://www.thinklabdigitalsolutions.com/" },
            jobLocation: city
              ? {
                  "@type": "Place",
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: city,
                    addressRegion: rest.join(", ") || undefined,
                    addressCountry: "IN",
                  },
                }
              : undefined,
          }),
        }}
      />
      <DetailPage entry={entry} page="about" back="/careers" label="Careers" />
    </CmsPage>
  );
}

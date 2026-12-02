import CmsPage from '@/components/cms/Page';
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { entries, previewDocument, databaseDown, resolveRedirect } from "@/lib/cms/public";
import DetailPage from "@/components/content/DetailPage";
import { BRAND } from "@/lib/content";
import { isoDate, stripBrandSuffix, breadcrumbSchema } from "@/lib/seo";
type Props = { params: Promise<{ slug: string }> };
// Prebuild every published, non-archived entry (archived ones only redirect away).
// Entries published later are rendered on their first visit and cached from then on.
export async function generateStaticParams() {
  return (await entries("careers", { preview: false })).filter((e) => !e.archive).map((e) => ({ slug: e.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await entries("careers")).find((e) => e.slug === slug);
  if (!entry) return { title: "Page not found" };
  // When there's no custom seoTitle, build a more specific one from the job's own
  // title + city (from its "Location:" line) instead of just the bare job title.
  const city = entry.blocks.find((b) => b.text.startsWith("Location:"))?.text.replace("Location: ", "").split(",")[0]?.trim();
  const withCity = city ? `${entry.title} Job in ${city}` : entry.title;
  // Leave room for the " | Thinklab" suffix the root layout's title template adds.
  const fallbackTitle = withCity.length <= 50 ? withCity : entry.title;
  const title = stripBrandSuffix(("seoTitle" in entry && entry.seoTitle) || fallbackTitle);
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
  const redir = await resolveRedirect(`/careers/${slug}`);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }
  const entry = (await entries("careers")).find((e) => e.slug === slug);
  if (!entry) {
    if (await databaseDown()) throw new Error('Content temporarily unavailable');
    notFound();
  }
  if (entry.archive && !(await previewDocument())) redirect(entry.source);
  const jobType = entry.blocks.find((b) => b.text.startsWith("Type:"))?.text.replace("Type:", "").trim();
  // "Location: Hyderabad, HITEC City Office" -> city "Hyderabad", office detail "HITEC City Office".
  // The text after the comma is a sub-location/office, not a state, so look up the real
  // state by city instead of trusting it to be one.
  const CITY_REGION: Record<string, string> = { Vijayawada: 'Andhra Pradesh', Hyderabad: 'Telangana' };
  const rawLocation = entry.blocks.find((b) => b.text.startsWith("Location:"))?.text.replace("Location: ", "");
  const [city, ...rest] = rawLocation ? rawLocation.split(",").map((s) => s.trim()) : [];
  const trailing = rest.join(", ");
  // The comma-separated text is sometimes the real state (already correct) and sometimes an
  // office/sub-location (wrongly used as the state before) — only the latter is a street address.
  const officeDetail = trailing && trailing.toLowerCase() !== (city && CITY_REGION[city] || '').toLowerCase() ? trailing : undefined;
  return (
    <CmsPage path={`/careers/${slug}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "JobPosting",
              title: entry.title,
              description: entry.summary,
              datePosted: isoDate(entry.date),
              employmentType: jobType || undefined,
              hiringOrganization: { "@type": "Organization", name: BRAND.name, sameAs: "https://www.thinklabdigitalsolutions.com/" },
              jobLocation: city
                ? {
                    "@type": "Place",
                    address: {
                      "@type": "PostalAddress",
                      streetAddress: officeDetail,
                      addressLocality: city,
                      addressRegion: CITY_REGION[city],
                      addressCountry: "IN",
                    },
                  }
                : undefined,
            },
            breadcrumbSchema([
              { name: "Careers", path: "/careers" },
              { name: entry.title, path: `/careers/${slug}` },
            ]),
          ]),
        }}
      />
      <DetailPage entry={entry} page="about" back="/careers" label="Careers" />
    </CmsPage>
  );
}

import CmsPage from '@/components/cms/Page';
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { entries, previewDocument, databaseDown, resolveRedirect } from "@/lib/cms/public";
import { withSafeHtml } from '@/lib/cms/safe-html';
import JobTemplate from "@/components/content/JobTemplate";
import { BRAND, CAREERS_OPEN } from "@/lib/content";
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
  // The root layout's title template adds " | Thinklab Digital Solutions" (28 characters), so
  // this is kept short; the city stays in because it is what people search for.
  const fallbackTitle = withCity.length <= 40 ? withCity : entry.title;
  const title = stripBrandSuffix(("seoTitle" in entry && entry.seoTitle) || fallbackTitle);
  const description =
    ("seoDescription" in entry && entry.seoDescription) || entry.summary.slice(0, 160);
  const path = entry.canonical || `/careers/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: ['/images/og-default.png'] },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const redir = await resolveRedirect(`/careers/${slug}`);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }
  const all = await entries("careers");
  const entry = all.find((e) => e.slug === slug);
  if (!entry) {
    if (await databaseDown()) throw new Error('Content temporarily unavailable');
    notFound();
  }
  if (entry.archive && !(await previewDocument())) redirect(entry.source);
  // Job pages state their type as "Job Type: Full Time", "Type: FULL_TIME", "Full-Time" or a
  // bare "Full Time" line. Google only accepts its enum values, so normalise every spelling.
  const TYPE_WORDS: [RegExp, string][] = [
    [/full[\s_-]*time/i, "FULL_TIME"],
    [/part[\s_-]*time/i, "PART_TIME"],
    [/contract(or)?|freelance/i, "CONTRACTOR"],
    [/temporary/i, "TEMPORARY"],
    [/intern(ship)?/i, "INTERN"],
  ];
  const typeLine = entry.blocks
    .map((b) => b.text.trim())
    .find((t) => /^(job\s*)?type\s*:/i.test(t) || TYPE_WORDS.some(([re]) => new RegExp(`^${re.source}$`, "i").test(t)));
  const employmentTypes = new Set(
    TYPE_WORDS.filter(([re]) => typeLine && re.test(typeLine.replace(/^(job\s*)?type\s*:/i, ""))).map(([, v]) => v),
  );
  // The role's own title saying "Intern" is as explicit as a type line.
  if (/\bintern\b/i.test(entry.title)) employmentTypes.add("INTERN");
  const employmentType = employmentTypes.size > 1 ? [...employmentTypes] : [...employmentTypes][0];
  // Google expects the full job description (HTML allowed), not a one-line summary.
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const descriptionHtml = entry.blocks
    .map((b) => (["h2", "h3", "li"].includes(b.type) ? `<${b.type}>${esc(b.text)}</${b.type}>` : `<p>${esc(b.text)}</p>`))
    .join("")
    .replace(/(<li>.*?<\/li>)+/g, (m) => `<ul>${m}</ul>`);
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
  // Other live roles, with their location line as a hint.
  const others = all
    .filter((e) => !e.archive && e.slug !== slug)
    .slice(0, 6)
    .map((e) => ({
      title: e.title,
      href: `/careers/${e.slug}`,
      meta: e.blocks.find((b) => b.text.startsWith("Location:"))?.text.replace("Location: ", ""),
    }));
  return (
    <CmsPage path={`/careers/${slug}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            ...(CAREERS_OPEN
              ? [
                  {
                    "@context": "https://schema.org",
                    "@type": "JobPosting",
                    title: entry.title,
                    description: descriptionHtml || entry.summary,
                    datePosted: isoDate(entry.date),
                    employmentType,
                    hiringOrganization: {
                      "@type": "Organization",
                      name: BRAND.name,
                      sameAs: "https://www.thinklabdigitalsolutions.com/",
                      url: "https://www.thinklabdigitalsolutions.com/",
                      logo: "https://www.thinklabdigitalsolutions.com/images/thinklab-logo-black.png",
                    },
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
                ]
              : []),
            breadcrumbSchema([
              { name: "Careers", path: "/careers" },
              { name: entry.title, path: `/careers/${slug}` },
            ]),
            // The description holds HTML tags; escaping "<" keeps a stray "</script>" from ending the tag early.
          ]).replace(/</g, "\\u003c"),
        }}
      />
      <JobTemplate entry={withSafeHtml(entry)} others={others} />
    </CmsPage>
  );
}

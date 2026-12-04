import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import ContentMarketingLanding from "@/components/landing/ContentMarketingLanding";

export const metadata: Metadata = {
  title: "Content Marketing",
  description:
    "Don't just create content. Create a reason to remember. SEO blog writing, website content, brand storytelling and campaign copywriting.",
  alternates: { canonical: "/content-marketing" },
};

export default function ContentMarketingPage() {
  return (
    <>
      <StageSetter page="services" />
      <ContentMarketingLanding />
    </>
  );
}

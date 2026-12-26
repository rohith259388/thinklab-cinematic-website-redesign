import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import DigitalMarketingLanding from "@/components/landing/DigitalMarketingLanding";
import { entries } from "@/lib/cms/public";
import { clientLogo } from "@/lib/landing-pages";

export const metadata: Metadata = {
  title: "Digital Marketing Agency",
  description:
    "Turn your digital presence into your next advantage. Thinklab Digital Solutions connects strategy, content, social media and video into one clear direction.",
  alternates: { canonical: "/digital-marketing-agency" },
};

export default async function DigitalMarketingAgencyPage() {
  const logos = (await entries("projects")).filter((p) => !p.archive).map((p) => clientLogo(p.slug, p.image));
  return (
    <>
      <StageSetter page="services" />
      <DigitalMarketingLanding logos={logos} />
    </>
  );
}

import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import AgencyLanding from "@/components/landing/AgencyLanding";

export const metadata: Metadata = {
  title: "Social Media Agency",
  description:
    "Your social media growth partner — brand discovery, strategic direction, creative execution and continuous management under one roof.",
  alternates: { canonical: "/social-media-agency" },
};

export default function SocialMediaAgencyPage() {
  return (
    <>
      <StageSetter page="services" />
      <AgencyLanding />
    </>
  );
}

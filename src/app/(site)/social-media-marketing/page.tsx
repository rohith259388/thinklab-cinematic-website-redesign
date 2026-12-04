import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import SocialMediaLanding from "@/components/landing/SocialMediaLanding";

export const metadata: Metadata = {
  title: "Social Media Marketing",
  description:
    "Make your brand impossible to scroll past. Strategy-led social media marketing, creative post design, caption writing and community engagement.",
  alternates: { canonical: "/social-media-marketing" },
};

export default function SocialMediaMarketingPage() {
  return (
    <>
      <StageSetter page="services" />
      <SocialMediaLanding />
    </>
  );
}

import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import DigitalMarketingLanding from "@/components/landing/DigitalMarketingLanding";

export const metadata: Metadata = {
  title: "Digital Marketing Agency",
  description:
    "Turn your digital presence into your next advantage. ThinkLab connects strategy, content, social media and video into one clear direction.",
  alternates: { canonical: "/digital-marketing-agency" },
};

export default function DigitalMarketingAgencyPage() {
  return (
    <>
      <StageSetter page="services" />
      <DigitalMarketingLanding />
    </>
  );
}

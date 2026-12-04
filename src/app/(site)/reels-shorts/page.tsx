import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import ReelsLanding from "@/components/landing/ReelsLanding";

export const metadata: Metadata = {
  title: "Reels & Shorts Marketing",
  description:
    "Short videos, big possibilities. Short-form vertical video strategy, hooks, scripts, production and optimisation for Instagram Reels and YouTube Shorts.",
  alternates: { canonical: "/reels-shorts" },
};

export default function ReelsShortsPage() {
  return (
    <>
      <StageSetter page="services" />
      <ReelsLanding />
    </>
  );
}

import type { Metadata } from "next";
import StageSetter from "@/components/experience/StageSetter";
import VideoEditingLanding from "@/components/landing/VideoEditingLanding";

export const metadata: Metadata = {
  title: "Professional Video Editing",
  description:
    "Good footage deserves a great finish. Story-led editing, colour grading, sound design, motion graphics and platform formatting.",
  alternates: { canonical: "/video-editing" },
};

export default function VideoEditingPage() {
  return (
    <>
      <StageSetter page="services" />
      <VideoEditingLanding />
    </>
  );
}

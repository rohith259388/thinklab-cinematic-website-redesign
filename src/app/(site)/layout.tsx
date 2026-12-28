import ExperienceShell from "@/components/experience/ExperienceShell";
import Cursor from "@/components/ui/Cursor";
import IntroLoader from "@/components/ui/IntroLoader";
import Nav from "@/components/ui/Nav";
import Footer from "@/components/ui/Footer";
import SmoothScroll from "@/components/ui/SmoothScroll";
import ProjectTransitionProvider from "@/components/transition/ProjectTransition";

import { CanvasProvider, CmsSections } from "@/components/cms/Canvas";
import "@/components/cms/sections.css";
import { siteChrome } from "@/lib/cms/public";
// Public pages are prerendered and served from cache, and rebuilt from the database after this
// long. It was 60s, which made every page rewrite Workers KV each minute it was visited and
// used up the free plan's 1,000 KV writes a day (deploys then failed with code 10048).
export const revalidate = 21600; // 6 hours

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = await siteChrome();
  return (
    <CanvasProvider {...content}>
      <ProjectTransitionProvider>
      <SmoothScroll />
      <IntroLoader />

      <ExperienceShell />
      <Nav />
      <main id="main" className="relative z-10">
        {children}
      </main>
      <CmsSections global />
      <Footer />
      </ProjectTransitionProvider>
    </CanvasProvider>
  );
}

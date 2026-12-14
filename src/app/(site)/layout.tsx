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
// Public pages are prerendered and served from cache. CMS publishes refresh them at once
// (revalidatePath in api/cms + the KV tag cache, see open-next.config.ts), so this timed
// rebuild is only a safety net. It was 60s, which made every page rewrite Workers KV each
// minute it was visited and used up the free plan's 1,000 KV writes a day (deploys then
// failed with code 10048). Admin Studio preview is unaffected: it uses draft mode.
export const revalidate = 21600; // 6 hours

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = await siteChrome();
  return (
    <CanvasProvider {...content} registerCanvas={false}>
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

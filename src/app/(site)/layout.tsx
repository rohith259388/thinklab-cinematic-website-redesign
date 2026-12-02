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
// Public pages are prerendered and served from cache, then rebuilt in the background at
// most once a minute, so CMS edits appear within about a minute (Admin Studio preview is
// unaffected: it uses draft mode, which always renders fresh). See open-next.config.ts.
export const revalidate = 60;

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

import { CanvasProvider, CmsSections } from "./Canvas";
import { siteContent } from "@/lib/cms/public";

// The leaf page owns its content so client navigation never reuses another route's snapshot.
// `path` is the page's own URL path ('/about', `/blog/${slug}`): passed explicitly rather
// than read from the request, so the page can be prerendered and cached.
export default async function CmsPage({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const content = await siteContent(path);
  return (
    <CanvasProvider {...content}>
      {children}
      <CmsSections />
    </CanvasProvider>
  );
}

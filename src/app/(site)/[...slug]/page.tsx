import CmsPage from '@/components/cms/Page';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { resolveRedirect, siteContent } from '@/lib/cms/public';
import StageSetter from '@/components/experience/StageSetter';

type Props = { params: Promise<{ slug: string[] }> };

export default async function CustomOrUnknownPage({ params }: Props) {
  const { slug } = await params;
  const fullPath = '/' + slug.join('/');

  // Check admin-managed Redirection URLs first so renamed/moved URLs never 404.
  const redir = await resolveRedirect(fullPath);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }

  // Studio custom pages live at top-level `/${slug}`
  if (slug.length === 1) {
    const { page } = await siteContent(slug[0]);
    if (page) {
      return (
        <div className="cms-custom-page">
          <StageSetter page="about" />
          <CmsPage>{null}</CmsPage>
        </div>
      );
    }
  }

  notFound();
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (slug.length !== 1) return { title: '404 — Page Not Found' };
  const { page } = await siteContent(slug[0]);
  if (!page) return { title: '404 — Page Not Found' };
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.summary,
    alternates: { canonical: page.canonical || undefined },
  };
}

import CmsPage from '@/components/cms/Page';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { resolveRedirect, siteContent } from '@/lib/cms/public';
import StageSetter from '@/components/experience/StageSetter';

type Props = { params: Promise<{ slug: string[] }> };

// Custom pages from the database live at `/${slug}`. Multi-segment or unknown paths resolve redirects or render 404.
export default async function CustomOrUnknownPage({ params }: Props) {
  const { slug } = await params;
  const fullPath = '/' + slug.join('/');

  const redir = await resolveRedirect(fullPath);
  if (redir) {
    if (redir.code === 301) permanentRedirect(redir.to);
    redirect(redir.to);
  }

  if (slug.length === 1) {
    const { page } = await siteContent(slug[0]);
    if (page) {
      return (
        <div className="cms-custom-page">
          <StageSetter page="about" />
          <CmsPage path={fullPath}>{null}</CmsPage>
        </div>
      );
    }
  }

  notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (slug.length !== 1) {
    return {
      title: { absolute: 'Page not found | Thinklab Digital Solutions' },
      robots: { index: false, follow: false },
    };
  }
  const { page } = await siteContent(slug[0]);
  if (!page) {
    return {
      title: { absolute: 'Page not found | Thinklab Digital Solutions' },
      robots: { index: false, follow: false },
    };
  }
  const title = page.seoTitle || page.title;
  const description = page.seoDescription || page.summary;
  return {
    title,
    description,
    alternates: { canonical: page.canonical || undefined },
    openGraph: { title, description, url: page.canonical || undefined, images: ['/images/og-default.png'] },
  };
}

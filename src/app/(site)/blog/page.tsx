import dynamic from 'next/dynamic';
import { Loader } from '@/components/ui/Loader';
import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import StageSetter from '@/components/experience/StageSetter';
import PageHero from '@/components/ui/PageHero';
import GrowCtaCard from '@/components/ui/GrowCtaCard';
import { entries } from '@/lib/cms/public';
import { pageMetadata } from '@/lib/seo';

const ArticleLibrary = dynamic(() => import('@/components/content/ArticleLibrary'), {
  loading: () => <Loader minHeight={400} />,
});
const defaultMetadata: Metadata = pageMetadata({ title: 'Digital Marketing Insights & Guides', description: 'Practical guides on digital marketing, websites, brand strategy, CRM, automation and strategic planning, written by the Thinklab Digital Solutions team.', path: '/blog' });
export async function generateMetadata():Promise<Metadata>{const {page}=await siteContent("/blog");return {...defaultMetadata,...(page?.seoTitle?{title:page.seoTitle}:{}),...(page?.seoDescription?{description:page.seoDescription}:{}),...(page?.canonical?{alternates:{canonical:page.canonical}}:{})};}
export default async function BlogPage() {
  const articles = await entries('blog');
  return (
    <CmsPage path="/blog">
      <StageSetter page="blog" />
      <div className="ink-surface">
        <PageHero
          page="blog"
          kicker="The Thinklab Digital Solutions journal"
          title="A little insight."
          accent="A new perspective."
          body="50 ideas, guides and perspectives from the intersection of strategy, design and technology. Find the next move for your business."
          aside={<GrowCtaCard />}
        />
        <ArticleLibrary articles={articles.map(({ slug, title, summary, image, imageSize, alt, category, date }) => ({ slug, title, summary, image, imageSize, alt, category, date }))} />
      </div>
    </CmsPage>
  );
}

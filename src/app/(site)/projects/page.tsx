import dynamic from 'next/dynamic';
import { Loader } from '@/components/ui/Loader';
import CmsPage from '@/components/cms/Page';
import { toProjectCard } from '@/lib/live';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import StageSetter from '@/components/experience/StageSetter';
import PageHero, { HeroContact } from '@/components/ui/PageHero';
import { entries } from '@/lib/cms/public';
import { pageMetadata } from '@/lib/seo';

const ProjectBendGallery = dynamic(() => import('@/components/home/ProjectBendGallery'), {
  loading: () => <Loader minHeight={500} />,
});

const defaultMetadata: Metadata = pageMetadata({
  title: 'Marketing & Website Case Studies',
  description: 'Websites, Shopify stores, branding, social media and marketing work for clients in real estate, retail, education, fitness, food and technology.',
  path: '/projects',
});

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await siteContent("/projects");
  return {
    ...defaultMetadata,
    ...(page?.seoTitle ? { title: page.seoTitle } : {}),
    ...(page?.seoDescription ? { description: page.seoDescription } : {}),
    ...(page?.canonical ? { alternates: { canonical: page.canonical } } : {}),
  };
}

export default async function ProjectsPage() {
  const projectCards = (await entries('projects')).map(toProjectCard);
  return (
    <CmsPage path="/projects">
      <StageSetter page="projects" />
      <div className="studio-content project-index-surface">
        <PageHero
          page="projects"
          kicker="18 collaborations. Countless possibilities."
          title="Projects"
          accent="with purpose."
          body="A closer look at the brands, businesses and digital experiences we help move forward."
        >
          <HeroContact />
        </PageHero>
        <ProjectBendGallery projects={projectCards} pageBg="#f0f0e9" cardBg="#ffffff" aboveFold />
      </div>
    </CmsPage>
  );
}

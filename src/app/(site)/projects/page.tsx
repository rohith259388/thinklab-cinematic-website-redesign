import CmsPage from '@/components/cms/Page';
import { toProjectCard } from '@/lib/live';
import { siteContent, entries } from '@/lib/cms/public';
import type { Metadata } from 'next';
import StageSetter from '@/components/experience/StageSetter';
import ProjectsHero from '@/components/projects/ProjectsHero';
import ProjectsMarquee from '@/components/projects/ProjectsMarquee';
import ProjectsGallery from '@/components/projects/ProjectsGallery';
import ProjectsCta from '@/components/projects/ProjectsCta';
import { toWorkItem } from '@/components/projects/data';
import { pageMetadata } from '@/lib/seo';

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
  const items = (await entries('projects')).map((e) => toWorkItem(toProjectCard(e), e.date));
  return (
    <CmsPage path="/projects">
      <StageSetter page="projects" />

      {/* Hero: transparent over the site's living background, as on Services. */}
      <ProjectsHero items={items} />

      {/* Paper panel, in the homepage's studio theme. */}
      <div className="studio-content pj-page">
        <ProjectsMarquee />
        <ProjectsGallery items={items} />
        <ProjectsCta items={items} />
      </div>
    </CmsPage>
  );
}

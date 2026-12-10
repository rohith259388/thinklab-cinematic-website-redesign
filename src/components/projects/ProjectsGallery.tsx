'use client';

import dynamic from 'next/dynamic';
import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';
import { Loader } from '@/components/ui/Loader';
import type { WorkItem } from './data';
import './projects.css';

// The original project cards: a two-column grid whose cards bend in 3D (WebGL) as the page
// scrolls and open into the case study with the card → hero transition.
const ProjectBendGallery = dynamic(() => import('@/components/home/ProjectBendGallery'), {
  loading: () => <Loader minHeight={500} />,
});

export default function ProjectsGallery({ items }: { items: WorkItem[] }) {
  return (
    <section id="work" className="pj-work" aria-label="Our projects">
      <div className="pj-work-head pj-work-head--gallery">
        <h2>
          <CmsText field="projects.work.title" split>
            <SplitWords text="Selected work," />
          </CmsText>
          <br />
          <span className="muted">
            <CmsText field="projects.work.accent" split>
              <SplitWords text="built to perform." delay={0.1} />
            </CmsText>
          </span>
        </h2>
        <p className="pj-work-intro">
          <CmsText field="projects.work.body">
            Websites, online stores, brands and campaigns for businesses in real estate, retail, food, fitness,
            education and more.
          </CmsText>
        </p>
      </div>
      <ProjectBendGallery projects={items} pageBg="#f0f0e9" cardBg="#ffffff" />
    </section>
  );
}

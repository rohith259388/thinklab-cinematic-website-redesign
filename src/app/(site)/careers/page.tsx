import CmsPage from '@/components/cms/Page';
import { siteContent } from '@/lib/cms/public';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import PageHero from '@/components/ui/PageHero';
import { entries } from '@/lib/cms/public';
import { Reveal } from '@/components/ui/Reveal';
import { CAREERS_OPEN } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
const defaultMetadata: Metadata = pageMetadata({
  title: 'Digital Marketing Jobs in Vijayawada',
  description: CAREERS_OPEN
    ? 'Open roles at Thinklab Digital Solutions in Vijayawada and Hyderabad: video editing, content creation, social media, web development and project consulting.'
    : 'Roles at Thinklab Digital Solutions in Vijayawada and Hyderabad are currently inactive and not accepting applications.',
  path: '/careers',
});
export async function generateMetadata():Promise<Metadata>{const {page}=await siteContent("/careers");return {...defaultMetadata,...(page?.seoTitle?{title:page.seoTitle}:{}),...(page?.seoDescription?{description:page.seoDescription}:{}),...(page?.canonical?{alternates:{canonical:page.canonical}}:{})};}
export default async function CareersPage() {
  const careers = await entries('careers');
  return (
    <CmsPage path="/careers">
      <>
        <StageSetter page="about" />
        <div className="ink-surface">
          <PageHero
            page="about"
            kicker={CAREERS_OPEN ? 'Make your next move' : 'Applications closed'}
            title="Good minds."
            accent="Great together."
            body={
              CAREERS_OPEN
                ? 'Designers, builders, storytellers and problem solvers. Bring your curiosity to a team that turns ideas into work that matters.'
                : 'These roles are currently inactive. We are not accepting applications right now — please check back later.'
            }
          />
          <section className="editorial-wrap">
            <div className="job-list">
              {careers.map((job, i) => (
                <Reveal key={job.slug}>
                  {CAREERS_OPEN ? (
                    <Link className="job-row" href={`/careers/${job.slug}`}>
                      <span className="micro-label">0{i + 1}</span>
                      <div>
                        <h2>{job.title}</h2>
                        <p>{job.blocks.find((b) => b.text.startsWith('Location:'))?.text.replace('Location: ', '')} · {job.date}</p>
                      </div>
                      <ArrowUpRight />
                    </Link>
                  ) : (
                    <div className="job-row is-inactive" aria-disabled="true">
                      <span className="micro-label">0{i + 1}</span>
                      <div>
                        <h2>{job.title}</h2>
                        <p>{job.blocks.find((b) => b.text.startsWith('Location:'))?.text.replace('Location: ', '')} · {job.date}</p>
                      </div>
                      <span className="job-status-pill">Inactive</span>
                    </div>
                  )}
                </Reveal>
              ))}
            </div>
          </section>
        </div>
      </>
    </CmsPage>
  );
}

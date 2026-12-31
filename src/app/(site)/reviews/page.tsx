import type { Metadata } from 'next';
import CmsPage from '@/components/cms/Page';
import { CmsText } from '@/components/cms/Canvas';
import StageSetter from '@/components/experience/StageSetter';
import HomeContact from '@/components/home/HomeContact';
import ReviewsShow from '@/components/reviews/ReviewsShow';
import ReviewsSilk from '@/components/reviews/ReviewsSilk';
import ReviewsWords from '@/components/reviews/ReviewsWords';
import ServicesClients from '@/components/services/ServicesClients';
import ServicesResults from '@/components/services/ServicesResults';
import GrowBanner from '@/components/ui/GrowBanner';
import { Reveal, SplitWords } from '@/components/ui/Reveal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import { siteContent } from '@/lib/cms/public';
import { pageMetadata } from '@/lib/seo';
import '@/components/home/home-sections.css';
import '@/components/services/services.css';
import '@/components/reviews/reviews.css';

const defaultMetadata: Metadata = pageMetadata({
  title: 'Client Reviews of Our Marketing Agency',
  description: 'What clients and collaborators say about working with Thinklab Digital Solutions on websites, branding, social media and digital marketing.',
  path: '/reviews',
});

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await siteContent('/reviews');
  return {
    ...defaultMetadata,
    ...(page?.seoTitle ? { title: page.seoTitle } : {}),
    ...(page?.seoDescription ? { description: page.seoDescription } : {}),
    ...(page?.canonical ? { alternates: { canonical: page.canonical } } : {}),
  };
}

/** The Services and Projects pages' design (.hx .sv), with the clients doing the talking. */
export default function ReviewsPage() {
  return (
    <CmsPage path="/reviews">
      <StageSetter page="about" />

      <div className="studio-content home-ink hx sv">
        {/* 1. OPENING — the headline over two sheets of silk that cross beneath it */}
        <header className="rvw-top section-pad">
          <ReviewsSilk />
          <p className="rvw-top-label"><span><CmsText field="hero.label">Testimonials</CmsText></span></p>
          <h1>
            <span><CmsText field="hero.title" split><SplitWords text="What Our" /></CmsText></span>{' '}
            <span className="sv-accent"><CmsText field="hero.accent" split><SplitWords text="Clients Say" /></CmsText></span>
          </h1>
          <p className="rvw-top-lead"><CmsText field="hero.lead">Real stories from businesses that trust Thinklab to grow, innovate and succeed.</CmsText></p>
          <div className="rvw-top-cta">
            <PrimaryButton href="#testimonials"><CmsText field="hero.button">Explore Testimonials</CmsText></PrimaryButton>
          </div>
          <ServicesClients />
        </header>

        {/* 2. REVIEWS — one at a time; the heading's last word is what that client gained */}
        <ReviewsShow />

        {/* 3. IN THEIR OWN WORDS — the home page's turning ring, one card for every client */}
        <section id="testimonials" className="hx-reviews rvw-voiced section-pad">
          <header className="hx-reviews-head">
            <h2>
              <CmsText field="reviews.words.title" split><SplitWords text="In their" /></CmsText>{' '}
              <span className="muted"><CmsText field="reviews.words.accent" split><SplitWords text="own words." /></CmsText></span>
            </h2>
            <Reveal>
              <p><CmsText field="reviews.words.intro">Hear from the businesses we have worked with.</CmsText></p>
            </Reveal>
          </header>
          <ReviewsWords />
        </section>

        {/* 4. RESULTS — as on the Services and Projects pages */}
        <section className="sv-great section-pad">
          <header className="hx-process-intro">
            <h2>
              <CmsText field="reviews.results.title" split><SplitWords text="And the" /></CmsText>
              <br />
              <span className="muted"><CmsText field="reviews.results.accent" split><SplitWords text="numbers agree." /></CmsText></span>
            </h2>
            <div>
              <p><CmsText field="reviews.results.body">What changed for our clients after we worked together. Open any one for the full story.</CmsText></p>
              <div className="hx-ctas">
                <SecondaryButton href="/projects"><CmsText field="reviews.results.more">See Our Work</CmsText></SecondaryButton>
              </div>
            </div>
          </header>
          <ServicesResults />
        </section>

        <div className="sv-cta-wrap">
          <GrowBanner
            person="solo"
            className="sv-cta"
            title={<CmsText field="reviews.banner.title">Your story could be next.</CmsText>}
            text={<CmsText field="reviews.banner.body">Share your goals and we’ll map out a clear path to get there.</CmsText>}
            button={<CmsText field="reviews.cta">Let’s build something together</CmsText>}
          />
        </div>

        {/* 5. CONTACT — as on the home page */}
        <HomeContact page="reviews" />
      </div>
    </CmsPage>
  );
}

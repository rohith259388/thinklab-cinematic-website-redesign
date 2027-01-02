import { CmsText } from '@/components/cms/Canvas';
import { SplitWords } from '@/components/ui/Reveal';
import { BRAND } from '@/lib/content';
import ContactBook from './ContactBook';

/** The photo beside the form, by page: home, about, /services, /reviews, then each service. Files are in
    /images/services/studio; `at` keeps the subject in the frame. None repeats its page's "We do" photo. */
const PHOTOS: Record<string, { file: string; alt: string; at?: string }> = {
  home: { file: 'crm-services', alt: 'A woman smiling on a phone call while taking notes at her desk' },
  about: { file: 'crm-services', alt: 'A woman smiling on a phone call while taking notes at her desk' },
  services: { file: 'team-talk', alt: 'A team and their client laughing over coffee at a table in a bright office', at: '60% 40%' },
  reviews: { file: 'team-talk', alt: 'A team and their client laughing over coffee at a table in a bright office', at: '60% 40%' },
  'digital-marketing': { file: 'campaign-wall', alt: 'A marketing team going through campaign ideas on a large screen', at: '50% 40%' },
  'website-development': { file: 'website-development', alt: 'A designer sketching web page layouts on paper' },
  'brand-strategy': { file: 'brand-papers', alt: 'Hands comparing brand colours, papers and packaging on a dark table', at: '60% 60%' },
  'workflow-automation': { file: 'workflow-automation', alt: 'A shop owner smiling at a message on her phone' },
  'crm-services': { file: 'crm-services', alt: 'A woman smiling on a phone call with a customer while taking notes' },
  'strategic-planning': { file: 'strategic-planning', alt: 'A strategist pinning notes to a planning wall', at: '70% 30%' },
  'pr-events': { file: 'launch-stage', alt: 'Guests applauding the speakers at an evening launch event', at: '50% 80%' },
  'seo-company-vijayawada': { file: 'plan-review', alt: 'Two people going over a report and its charts at a table', at: '50% 70%' },
  'google-ads-agency-vijayawada': { file: 'workflow-automation', alt: 'A shop owner smiling at a new enquiry on her phone' },
  'social-media-marketing-agency-vijayawada': { file: 'creator-phone', alt: 'A content creator filming with a phone in a studio', at: '45% 40%' },
  'real-estate-digital-marketing-vijayawada': { file: 'crm-services', alt: 'An agent on the phone with a buyer, taking notes' },
  'web-development-company-vijayawada': { file: 'website-development', alt: 'A designer sketching web page layouts on paper' },
};

/** "It starts with a conversation.": the same contact section on the home, Reviews and every service page. */
export default function HomeContact({ page = 'home', service }: {
  /** 'home', 'services', 'reviews' or a service's slug: picks the photo and tells the team where the enquiry came from. */
  page?: string;
  /** The service already chosen in the form. */
  service?: string;
}) {
  const photo = PHOTOS[page] ?? PHOTOS.services;
  const file = `/images/services/studio/${photo.file}`;
  return (
    <section id="contact" className="hx-contact" aria-label="Contact Thinklab Digital Solutions">
      <div className="hx-contact-main">
        <header>
          <h2>
            <CmsText field="home.contact.title" split><SplitWords text="It starts with" /></CmsText>
            <br />
            <span className="muted">
              <CmsText field="home.contact.accent" split><SplitWords text="a conversation." /></CmsText>
            </span>
          </h2>
          <p>
            <CmsText field="home.contact.body">
              Share a few details about your project and we’ll take it from there.
            </CmsText>
          </p>
        </header>
        <ul className="hx-contact-lines">
          <li>
            <span>Email</span>
            <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
          </li>
          {BRAND.phones.map((p) => (
            <li key={p.href}>
              <span>{p.region}</span>
              <a href={p.href}>{p.label}</a>
            </li>
          ))}
        </ul>
        <ContactBook source={['home', 'services', 'reviews', 'about'].includes(page) ? page : `services/${page}`} service={service} />
      </div>
      <div className="hx-contact-photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img
          src={`${file}-full.webp`}
          srcSet={`${file}-640.webp 640w, ${file}-full.webp 896w`}
          sizes="(max-width: 1000px) 90vw, 40vw"
          width={896}
          height={1152}
          alt={photo.alt}
          style={photo.at ? { objectPosition: photo.at } : undefined}
          loading="lazy"
          decoding="async"
        />
      </div>
    </section>
  );
}

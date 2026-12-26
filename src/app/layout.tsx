import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { BRAND } from '@/lib/content';
import ServiceWorker from '@/components/ui/ServiceWorker';

// League Spartan is the one typeface for the whole site: headings, body and the small
// uppercase labels (--font-grotesk and --font-plex point at it too, see globals.css).
// Self-hosted (variable font, weights 100–900, Latin subset, SIL Open Font License,
// from Google Fonts) so it never silently falls back to Arial when Google is unreachable.
const leagueSpartan = localFont({
  src: './fonts/LeagueSpartan-Variable.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-league-spartan',
  display: 'swap',
  fallback: ['Arial', 'sans-serif'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.thinklabdigitalsolutions.com'),
  title: {
    default: 'Thinklab Digital Solutions — The Right Partner For Digital Growth',
    // Full brand name on every page title. The suffix is 28 characters, so keep a page's own
    // title short (about 32) to stay near the ~60 characters search engines display.
    template: '%s | Thinklab Digital Solutions',
  },
  description: BRAND.descriptor,
  keywords: [
    'Thinklab Digital Solutions',
    'digital marketing agency',
    'SEO',
    'website development',
    'brand strategy',
    'CRM services',
    'AI workflow automation',
    'strategic planning',
    'Vijayawada',
    'Sydney',
  ],
  openGraph: {
    title: 'Thinklab Digital Solutions — The Right Partner For Digital Growth',
    description: BRAND.descriptor,
    url: 'https://www.thinklabdigitalsolutions.com',
    siteName: 'Thinklab Digital Solutions',
    type: 'website',
    // A plain file, not a generated opengraph-image.tsx: drawing it per request ran the
    // Cloudflare Worker out of CPU, so link previews often got an error instead.
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: 'Thinklab Digital Solutions' }],
  },
  twitter: {
    card: 'summary_large_image',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/images/tlds-favicon.png', sizes: '200x200', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/images/tlds-favicon.png', sizes: '200x200', type: 'image/png' },
    ],
  },
  robots: { index: true, follow: true },
};

// The hours shown on the contact page (Monday–Friday 9am–6pm, Saturday 9am–1pm, Sunday closed).
const OPENING_HOURS = [
  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
  { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '09:00', closes: '13:00' },
];

const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService',
      '@id': 'https://www.thinklabdigitalsolutions.com/#vijayawada',
      name: BRAND.name,
      url: 'https://www.thinklabdigitalsolutions.com/',
      image: 'https://www.thinklabdigitalsolutions.com/images/thinklab-logo-black.png',
      logo: 'https://www.thinklabdigitalsolutions.com/images/thinklab-logo-black.png',
      email: BRAND.email,
      telephone: '+919347580911',
      description: BRAND.descriptor,
      openingHoursSpecification: OPENING_HOURS,
      areaServed: ['Vijayawada', 'Andhra Pradesh', 'India'],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Vijayawada',
        addressRegion: 'Andhra Pradesh',
        addressCountry: 'IN',
      },
      sameAs: [
        'https://www.instagram.com/thinklab_digital_solutions',
        'https://au.linkedin.com/company/think-lab-digital-solutions',
        'https://www.facebook.com/share/1CL8BgY2jp/',
      ],
    },
    {
      '@type': 'ProfessionalService',
      '@id': 'https://www.thinklabdigitalsolutions.com/#sydney',
      name: BRAND.name,
      url: 'https://www.thinklabdigitalsolutions.com/',
      image: 'https://www.thinklabdigitalsolutions.com/images/thinklab-logo-black.png',
      logo: 'https://www.thinklabdigitalsolutions.com/images/thinklab-logo-black.png',
      email: BRAND.email,
      telephone: '+61493305496',
      description: BRAND.descriptor,
      openingHoursSpecification: OPENING_HOURS,
      areaServed: ['Sydney', 'New South Wales', 'Australia'],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Mascot',
        addressRegion: 'New South Wales',
        addressCountry: 'AU',
      },
      sameAs: [
        'https://www.instagram.com/thinklab_digital_solutions',
        'https://au.linkedin.com/company/think-lab-digital-solutions',
        'https://www.facebook.com/share/1CL8BgY2jp/',
      ],
    },
  ],
};

export const viewport: Viewport = {
  themeColor: '#050505',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the inline script below adds the `js` class to <html>
    // before hydration on purpose, so its className never matches the server HTML.
    // This only silences that one attribute check on <html>, not its children.
    <html lang="en" className={leagueSpartan.variable} suppressHydrationWarning>
      <body className="overflow-x-clip bg-[#050505] text-[#fcfcf7]">
        {/*
          Runs synchronously before paint. Without it the intro overlay stays
          display:none (see .intro-overlay in globals.css), so the real page is what
          shows when JavaScript never runs — e.g. a crawler or a user with JS disabled.
          With JS, and not already
          shown once this browser session, this flips it on before the first frame, so
          the animated intro plays. IntroLoader.tsx checks the same class and finishes
          immediately (no scroll lock, no wait) when it's absent.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
              // A reload must not restore a mid-page scroll before the scroll-driven scenes
              // exist: the hero's pieces would show half-placed until JS caught up. Start at the top.
              if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
              if (!location.hash) window.scrollTo(0, 0);
            } catch (e) {} try{
              if (location.pathname.indexOf('/admin') === 0 || location.search.indexOf('__cms_preview=') !== -1) return;
              if (sessionStorage.getItem('thinklab-intro-seen')) return;
              document.documentElement.classList.add('js');
              sessionStorage.setItem('thinklab-intro-seen', '1');
            } catch (e) {}})()`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA) }}
        />
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}

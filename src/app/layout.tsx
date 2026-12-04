import type { Metadata, Viewport } from 'next';
import { League_Spartan, Space_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { BRAND } from '@/lib/content';
import ServiceWorker from '@/components/ui/ServiceWorker';

// League Spartan is the body/display font (--font-display, --font-body) used for the
// hero heading — the only one worth preloading. Space Grotesk has exactly one
// narrow use (studio.css) and IBM Plex Mono, despite appearing in a couple of
// above-the-fold micro-labels, is small muted text that isn't the LCP element —
// neither is worth the extra <link rel="preload">.
const leagueSpartan = League_Spartan({
  subsets: ['latin'],
  variable: '--font-league-spartan',
  display: 'swap',
});

const grotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-grotesk',
  display: 'swap',
  preload: false,
});

const plex = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.thinklabdigitalsolutions.com'),
  title: {
    default: 'Thinklab Digital Solutions — The Right Partner For Digital Growth',
    // Short suffix: a per-page title + " | Thinklab" should stay well under the
    // ~60-character limit search engines display before truncating.
    template: '%s | Thinklab',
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
    <html lang="en" className={`${leagueSpartan.variable} ${grotesk.variable} ${plex.variable}`} suppressHydrationWarning>
      <body className="grain overflow-x-clip bg-[#050505] text-[#fcfcf7]">
        {/*
          Runs synchronously before paint. Without it the intro overlay stays
          display:none (see .intro-overlay in globals.css), so the real page is what
          shows when JavaScript never runs — e.g. a crawler or a user with JS disabled.
          With JS, screen width > 768px, no prefers-reduced-motion, and not already
          shown once this browser session, this flips it on before the first frame, so
          the animated intro plays. IntroLoader.tsx checks the same class and finishes
          immediately (no scroll lock, no wait) when it's absent.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
              if (location.pathname.indexOf('/admin') === 0 || location.search.indexOf('__cms_preview=') !== -1) return;
              if (sessionStorage.getItem('thinklab-intro-seen')) return;
              if (window.matchMedia('(max-width: 768px)').matches) return;
              if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

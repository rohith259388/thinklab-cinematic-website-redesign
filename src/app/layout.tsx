import type { Metadata, Viewport } from 'next';
import { League_Spartan, Space_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { BRAND } from '@/lib/content';
import ServiceWorker from '@/components/ui/ServiceWorker';

const leagueSpartan = League_Spartan({
  subsets: ['latin'],
  variable: '--font-league-spartan',
  display: 'swap',
});

const grotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-grotesk',
  display: 'swap',
});

const plex = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex',
  display: 'swap',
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
    <html lang="en" className={`${leagueSpartan.variable} ${grotesk.variable} ${plex.variable}`}>
      <body className="grain overflow-x-clip bg-[#050505] text-[#fcfcf7]">
        {/*
          Runs synchronously before paint. Without it the intro overlay stays
          display:none (see .intro-overlay in globals.css), so the real page is what
          shows when JavaScript never runs — e.g. a crawler or a user with JS disabled.
          With JS, this flips it on before the first frame, so the animated intro still
          plays exactly as before for everyone else.
        */}
        <script
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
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

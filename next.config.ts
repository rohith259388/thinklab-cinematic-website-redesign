import type { NextConfig } from "next";

import data from './src/lib/live-content.json';
import { SECURITY_HEADERS } from './src/lib/security-headers';
const nextConfig: NextConfig = {
  // Inlined for src/proxy.ts, so it doesn't have to load all of live-content.json.
  env: { SERVICE_SLUGS: data.services.map(s => s.slug).join(',') },
  experimental: {
    agentUpgrade: "security",
    // Keep visited/prefetched pages in the in-browser router cache, so going back
    // to a page in the same session is instant (seconds).
    staleTimes: { dynamic: 300, static: 1800 },
  },
  // No floating Next.js badge in development (compile and runtime errors still show).
  devIndicators: false,
  // Allow localtunnel and custom dev origins
  allowedDevOrigins: ['*.loca.lt', 'cold-ends-divide.loca.lt', '*.pinggy.link', '*.trycloudflare.com'],
  // pg loads pg-cloudflare's real socket only under the workerd export condition, which file tracing skips.
  outputFileTracingIncludes: { '/*': ['./node_modules/pg-cloudflare/**/*'] },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: SECURITY_HEADERS.map(([key, value]) => ({ key, value })),
      },
    ];
  },
  async redirects() {
    const fixed = [
      ['/about-us', '/about'],
      ['/contact-us', '/contact'],
      ['/case-studies', '/projects'],
      ['/blogs', '/blog'],
      ['/hammer-time', '/contact'],
      ['/case-studies/amigohelp-ai', '/projects/amigo-ai'],
      ['/blog/digital-marketing-agency-in-vijayawada', '/blog/best-digital-marketing-agency-in-vijayawada'],
      ['/careers/web-developer-intern', '/careers/web-developer-vijayawada'],
      // Old addresses Google still has, whose project now lives under a new slug.
      ['/case-studies/clarins', '/projects/clarins-australia-seo-ads'],
      ['/projects/clarins', '/projects/clarins-australia-seo-ads'],
      ['/case-studies/all-aces', '/projects/all-aces-australia'],
      ['/case-studies/sell-buy-legal', '/projects/s-b-legal-australia'],
      // The share image used to be generated at these addresses.
      ['/opengraph-image', '/images/og-default.png'],
      ['/twitter-image', '/images/og-default.png'],
    ];
    const entries = [
      ...data.projects.filter(p => !p.archive).map(p => [new URL(p.source).pathname, `/projects/${p.slug}`]),
      ...data.articles.map(p => [new URL(p.source).pathname, `/blog/${p.slug}`]),
      ...data.services.map(p => [new URL(p.source).pathname, `/services/${p.slug}`]),
    ];
    return [...fixed, ...entries].map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());

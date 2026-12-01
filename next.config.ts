import type { NextConfig } from "next";

import data from './src/lib/live-content.json';
const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
    // Keep visited/prefetched pages in the in-browser router cache, so going back
    // to a page in the same session is instant (seconds).
    staleTimes: { dynamic: 300, static: 1800 },
  },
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
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Short max-age to start: raise it once this has run in production a while.
          { key: 'Strict-Transport-Security', value: 'max-age=86400' },
          // Report-only: logs violations to the console without blocking anything, so it's
          // safe to ship before the real policy (covering Google Sign-In, inline JSON-LD/
          // bootstrap scripts, and CMS-hosted images from arbitrary origins) is verified.
          {
            key: 'Content-Security-Policy-Report-Only',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: http:",
              "font-src 'self' data:",
              "connect-src 'self' https:",
              "frame-src 'self' https://accounts.google.com",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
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

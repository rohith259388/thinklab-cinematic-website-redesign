/**
 * Shared between next.config.ts (applied by Next to normally-rendered pages) and
 * proxy.ts (applied manually to the static 404 response, which bypasses that
 * mechanism entirely since it's returned directly from the proxy, not rendered).
 */
export const SECURITY_HEADERS: [string, string][] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  // One year, www host only (no includeSubDomains: tasks-tracker. and events. are other apps).
  // The site has only ever answered on HTTPS and http:// is redirected, so this is safe.
  ['Strict-Transport-Security', 'max-age=31536000'],
  // Report-only: logs violations to the console without blocking anything, so it's
  // safe to ship before the real policy (covering Google Sign-In, inline JSON-LD/
  // bootstrap scripts, and CMS-hosted images from arbitrary origins) is verified.
  [
    'Content-Security-Policy-Report-Only',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline'",
      // blob: — GLTFLoader decodes embedded textures through blob URLs (services road).
      "img-src 'self' data: blob: https: http:",
      // DRACOLoader decodes the character mesh in a blob-URL worker.
      "worker-src 'self' blob:",
      "font-src 'self' data:",
      "connect-src 'self' https:",
      "frame-src 'self' https://accounts.google.com",
      "frame-ancestors 'self'",
    ].join('; '),
  ],
];

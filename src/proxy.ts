import { NextRequest, NextResponse } from 'next/server';
// Nothing imported here may pull in the MongoDB driver or the bundled content: this runs on
// every request, and they alone exceed the Workers CPU limit (error 1102). See routing.ts.
import { isKnownSlug, resolveRedirect } from './lib/cms/routing';
import { SECURITY_HEADERS } from './lib/security-headers';

// Set at build time from live-content.json (next.config.ts).
const SERVICE_SLUGS = new Set((process.env.SERVICE_SLUGS || '').split(','));

const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/register'];

// Crawler/file requests that must never fall through to the CMS catch-all page
// (src/app/(site)/[slug]/page.tsx): that route streams a loading fallback before
// its notFound() check resolves, so it answers these with 200 instead of 404.
const KNOWN_NON_ROUTES = new Set(['/sitemap_index.xml', '/llms.txt']);

// Single-segment paths that are real routes, not the CMS catch-all — every src/app/*
// root file convention (sitemap.ts)
// plus the real static page folders. Confirmed the hard way: without this, the new
// check below 404s sitemap.xml too. (robots.txt is a static file in public/.)
const STATIC_TOP_LEVEL_ROUTES = new Set([
  'about', 'admin', 'blog', 'careers', 'contact', 'hammer-time', 'projects', 'reviews', 'services',
  'digital-marketing-agency', 'social-media-marketing', 'content-marketing', 'social-media-agency', 'reels-shorts', 'video-editing',
  'robots.txt', 'sitemap.xml',
]);

const NOT_FOUND_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Page not found | Thinklab Digital Solutions</title><meta name="robots" content="noindex"/></head><body style="margin:0;display:flex;min-height:100vh;flex-direction:column;align-items:center;justify-content:center;gap:1rem;background:#050505;color:#fcfcf7;font-family:system-ui,sans-serif;text-align:center;padding:1.5rem"><p style="font-family:monospace;font-size:0.85rem;letter-spacing:0.2em;text-transform:uppercase;opacity:0.5">404</p><h1 style="font-size:1.5rem;font-weight:500;margin:0">Page not found</h1><p style="max-width:24rem;opacity:0.7;margin:0">The page you're looking for doesn't exist or may have moved.</p><a href="/" style="margin-top:0.5rem;text-decoration:underline;color:#fcfcf7">Back to home</a></body></html>`;

/**
 * notFound()/not-found.tsx in this Next.js version only deliver their content via the
 * client-side Flight payload, never as literal HTML — confirmed by testing Next's own
 * built-in default 404 UI with no custom not-found.tsx at all: same empty <body>. A
 * client that never runs JS (a crawler, JS disabled, a script failure) sees a blank
 * page with a 404 status instead of the "page not found" text. Covers the two route
 * shapes backed by CMS documents, where we can know independently of React whether the
 * slug is real: single-segment (the catch-all custom page, src/app/(site)/[slug]),
 * /projects|blog|careers/[slug] (checked against CMS documents), and /services/[slug]
 * (checked against the static service list, no DB needed). Other unmatched paths (e.g.
 * /foo/bar/baz) aren't covered by this, but do get the branded React 404 for real
 * browser navigations via the [...slug] catch-all route.
 */
const ENTRY_LISTING_KINDS = { projects: 'projects', blog: 'blog', careers: 'careers' } as const;

function notFoundResponse(): NextResponse {
  const res = new NextResponse(NOT_FOUND_HTML, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
  for (const [key, value] of SECURITY_HEADERS) res.headers.set(key, value);
  return res;
}

async function staticNotFound(req: NextRequest): Promise<NextResponse | null> {
  // Interactive browser navigations and Next.js RSC transitions should render our
  // branded React NotFoundView (not-found.tsx) instead of bare HTML — and, for a
  // custom page, correctly fall through to the preview-aware React path too.
  if (req.headers.get('sec-fetch-dest') === 'document' || req.headers.get('rsc') === '1') {
    return null;
  }
  // Admin Studio previews load inside an iframe (sec-fetch-dest: iframe), and a draft
  // that was never published isn't a "known" slug yet, so it would be hard-404'd here
  // before reaching the preview redirect. Previews always go down the React path.
  if (req.nextUrl.searchParams.has('__cms_preview')) return null;
  const segments = req.nextUrl.pathname.slice(1).split('/').filter(Boolean);

  if (segments.length === 2 && segments[0] === 'services') {
    // Statically known at build time — no DB round-trip needed. Archived services are
    // still a known slug (the page redirects them), so only a true miss 404s.
    const known = SERVICE_SLUGS.has(segments[1]);
    return known ? null : notFoundResponse();
  }

  let known: boolean | null;
  if (segments.length === 1) {
    const [slug] = segments;
    if (!slug || STATIC_TOP_LEVEL_ROUTES.has(slug)) return null;
    known = await isKnownSlug(req.nextUrl.origin, 'page', slug);
  } else if (segments.length === 2 && segments[0] in ENTRY_LISTING_KINDS) {
    const [listing, slug] = segments;
    known = await isKnownSlug(req.nextUrl.origin, ENTRY_LISTING_KINDS[listing as keyof typeof ENTRY_LISTING_KINDS], slug);
  } else {
    return null;
  }

  // null means "database down/unconfigured" — don't guess, let the normal (slower,
  // JS-dependent) path handle it rather than risk 404ing a real page.
  if (known !== false) return null;
  return notFoundResponse();
}

// Only the production apex/www hosts get canonicalized — everything else (localhost,
// Vercel/Cloudflare preview URLs, *.loca.lt tunnels) is left alone so dev/preview keep working.
const PROD_HOST = 'www.thinklabdigitalsolutions.com';
const APEX_HOST = 'thinklabdigitalsolutions.com';

/** Collapses http(s)://[www.]thinklabdigitalsolutions.com into one canonical https://www. host. */
function canonicalRedirect(req: NextRequest): NextResponse | null {
  const host = req.headers.get('host') || '';
  if (host !== APEX_HOST && host !== PROD_HOST) return null;
  const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '');
  if (host === PROD_HOST && proto === 'https') return null;
  const url = req.nextUrl.clone();
  url.protocol = 'https:';
  url.host = PROD_HOST;
  url.port = '';
  return NextResponse.redirect(url, 301);
}

// Hosts that are never the live production site, but must still work unindexed —
// localhost, the sandboxed dev tunnels in next.config.ts's allowedDevOrigins, and
// Cloudflare's local preview port.
const DEV_HOST_PATTERNS = [/^localhost(:\d+)?$/, /^127\.0\.0\.1(:\d+)?$/, /\.loca\.lt$/, /\.pinggy\.link$/, /\.trycloudflare\.com$/];

function isNonCanonicalPublicHost(req: NextRequest): boolean {
  const host = req.headers.get('host') || '';
  if (host === PROD_HOST || host === APEX_HOST) return false;
  return !DEV_HOST_PATTERNS.some((p) => p.test(host));
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const canonical = canonicalRedirect(req);
  if (canonical) return canonical;

  if (!pathname.startsWith('/admin') && pathname !== '/') {
    const rule = await resolveRedirect(req.nextUrl.origin, pathname);
    if (rule) {
      const target = /^https?:\/\//i.test(rule.to) ? rule.to : new URL(rule.to, req.nextUrl.origin);
      return NextResponse.redirect(target, rule.code);
    }
  }

  if (KNOWN_NON_ROUTES.has(pathname)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  // A draft being previewed (?__cms_preview=...) is skipped inside staticNotFound(), so
  // it goes down the real React/notFound()-aware path instead of being hard-404'd here.
  const notFound = await staticNotFound(req);
  if (notFound) return notFound;

  // Fast path: no session cookie at all means the workspace can't be opened, so
  // redirect before rendering anything. Expired/revoked sessions are caught by
  // the server-side check in src/app/admin/page.tsx.
  if (
    pathname.startsWith('/admin') &&
    !PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/')) &&
    !req.cookies.get('cms_session')?.value
  ) {
    const url = req.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = '';
    const res = NextResponse.redirect(url);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }

  const preview = req.nextUrl.searchParams.get('__cms_preview');
  // Preview links go through /api/cms-preview once per load: it checks the admin
  // session and turns on draft mode, without which the prerendered page would be
  // served. It sends the browser back with __cms_draft=1, which ends the loop. Going
  // through it every time (not just when the draft cookie is missing) also covers a
  // stale draft cookie left over from a previous deployment.
  if (preview && !req.nextUrl.searchParams.has('__cms_draft')) {
    const url = req.nextUrl.clone();
    url.pathname = '/api/cms-preview';
    url.search = '';
    url.searchParams.set('to', pathname + req.nextUrl.search);
    const res = NextResponse.redirect(url);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }

  const headers = new Headers(req.headers);
  headers.delete('x-cms-preview');
  headers.delete('x-cms-path');
  if (preview) headers.set('x-cms-preview', preview);
  const res = NextResponse.next({ request: { headers } });
  if (preview || pathname.startsWith('/admin')) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.set('Content-Security-Policy', "frame-ancestors 'self'");
  } else if (isNonCanonicalPublicHost(req)) {
    // A Vercel deployment alias or any other stray host serving this same codebase —
    // confirmed reachable and fully indexable in practice (same content, 200, no
    // deployment protection). Keeping it out of Google doesn't require taking it
    // down; a noindex header is enough, and it's what the canonical redirect above
    // already can't cover (redirects are only for the apex host, not an entirely
    // different domain).
    res.headers.set('X-Robots-Tag', 'noindex');
  }
  return res;
}
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|images|icon.svg|icon.png|favicon.ico|favicon.svg).*)'],
};

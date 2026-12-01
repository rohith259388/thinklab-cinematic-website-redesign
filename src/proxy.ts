import { NextRequest, NextResponse } from 'next/server';
import { isKnownPageSlug, resolveRedirect } from './lib/cms/public';

const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/register'];

// Crawler/file requests that must never fall through to the CMS catch-all page
// (src/app/(site)/[slug]/page.tsx): that route streams a loading fallback before
// its notFound() check resolves, so it answers these with 200 instead of 404.
const KNOWN_NON_ROUTES = new Set(['/sitemap_index.xml', '/llms.txt']);

// Single-segment paths that are real routes, not the CMS catch-all — every src/app/*
// root file convention (robots.ts, sitemap.ts, opengraph-image.tsx, twitter-image.tsx)
// plus the real static page folders. Confirmed the hard way: without this, the new
// check below 404s robots.txt, sitemap.xml, opengraph-image and twitter-image too.
const STATIC_TOP_LEVEL_ROUTES = new Set([
  'about', 'admin', 'blog', 'careers', 'contact', 'hammer-time', 'projects', 'reviews', 'services',
  'robots.txt', 'sitemap.xml', 'opengraph-image', 'twitter-image',
]);

const NOT_FOUND_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Page not found | Thinklab</title><meta name="robots" content="noindex"/></head><body style="margin:0;display:flex;min-height:100vh;flex-direction:column;align-items:center;justify-content:center;gap:1rem;background:#050505;color:#fcfcf7;font-family:system-ui,sans-serif;text-align:center;padding:1.5rem"><p style="font-family:monospace;font-size:0.85rem;letter-spacing:0.2em;text-transform:uppercase;opacity:0.5">404</p><h1 style="font-size:1.5rem;font-weight:500;margin:0">Page not found</h1><p style="max-width:24rem;opacity:0.7;margin:0">The page you're looking for doesn't exist or may have moved.</p><a href="/" style="margin-top:0.5rem;text-decoration:underline;color:#fcfcf7">Back to home</a></body></html>`;

/**
 * notFound()/not-found.tsx in this Next.js version only deliver their content via the
 * client-side Flight payload, never as literal HTML — confirmed by testing Next's own
 * built-in default 404 UI with no custom not-found.tsx at all: same empty <body>. A
 * client that never runs JS (a crawler, JS disabled, a script failure) sees a blank
 * page with a 404 status instead of the "page not found" text. For single-segment
 * paths — the only shape the CMS catch-all page (src/app/(site)/[slug]/page.tsx)
 * handles — we can know independently of React whether the slug is real, so answer
 * those directly with a plain, non-React 404 response.
 *
 * Multi-segment unknown paths (e.g. /foo/bar) don't match any route at all and are a
 * separate, lower-traffic case this doesn't cover.
 */
async function staticNotFound(req: NextRequest): Promise<NextResponse | null> {
  // Interactive browser navigations and Next.js RSC transitions should render
  // our branded React NotFoundView (not-found.tsx) instead of bare HTML.
  if (req.headers.get('sec-fetch-dest') === 'document' || req.headers.get('rsc') === '1') {
    return null;
  }
  const slug = req.nextUrl.pathname.slice(1);
  if (!slug || slug.includes('/') || STATIC_TOP_LEVEL_ROUTES.has(slug)) return null;
  // null means "database down/unconfigured" — don't guess, let the normal (slower,
  // JS-dependent) path handle it rather than risk 404ing a real page.
  const known = await isKnownPageSlug(slug);
  if (known !== false) return null;
  return new NextResponse(NOT_FOUND_HTML, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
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

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const canonical = canonicalRedirect(req);
  if (canonical) return canonical;

  if (!pathname.startsWith('/admin') && pathname !== '/') {
    const rule = await resolveRedirect(pathname);
    if (rule) {
      const target = /^https?:\/\//i.test(rule.to) ? rule.to : new URL(rule.to, req.nextUrl.origin);
      return NextResponse.redirect(target, rule.code);
    }
  }

  if (KNOWN_NON_ROUTES.has(pathname)) {
    return new NextResponse('Not Found', { status: 404 });
  }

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

  const headers = new Headers(req.headers);
  headers.delete('x-cms-preview');
  headers.delete('x-cms-path');
  headers.set('x-cms-path', pathname);
  const preview = req.nextUrl.searchParams.get('__cms_preview');
  if (preview) headers.set('x-cms-preview', preview);
  const res = NextResponse.next({ request: { headers } });
  if (preview || pathname.startsWith('/admin')) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.set('Content-Security-Policy', "frame-ancestors 'self'");
  }
  return res;
}
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|images|icon.svg|icon.png|favicon.ico|favicon.svg).*)'],
};

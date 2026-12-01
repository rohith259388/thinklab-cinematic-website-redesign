import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/register'];

// Crawler/file requests that must never fall through to the CMS catch-all page
// (src/app/(site)/[slug]/page.tsx): that route streams a loading fallback before
// its notFound() check resolves, so it answers these with 200 instead of 404.
const KNOWN_NON_ROUTES = new Set(['/sitemap_index.xml', '/llms.txt']);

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

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const canonical = canonicalRedirect(req);
  if (canonical) return canonical;

  if (KNOWN_NON_ROUTES.has(pathname)) {
    return new NextResponse('Not Found', { status: 404 });
  }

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

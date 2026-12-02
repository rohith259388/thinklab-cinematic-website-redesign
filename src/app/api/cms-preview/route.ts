import { draftMode } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { session } from '@/lib/cms/auth';

/**
 * Entry point for Admin Studio previews. proxy.ts sends any `?__cms_preview=<id>`
 * request here first; this checks the admin session, turns on Next.js draft mode
 * (a cookie that makes this browser bypass the page cache and render fresh), and
 * sends the browser back to the page with `__cms_draft=1` added so the proxy doesn't
 * loop. The page then reads the draft through previewDocument() in lib/cms/public.ts.
 *
 * Public visitors never hit this, so their pages stay prerendered and cached.
 */
export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get('to') || '/';
  // Same-origin paths only: no "//host" or absolute URLs (open-redirect guard).
  if (!to.startsWith('/') || to.startsWith('//') || to.startsWith('/\\')) {
    return new NextResponse('Invalid preview path', { status: 400 });
  }
  const target = new URL(to, req.nextUrl.origin);
  if (target.origin !== req.nextUrl.origin || !target.searchParams.get('__cms_preview')) {
    return new NextResponse('Invalid preview path', { status: 400 });
  }

  let user = null;
  try {
    user = await session();
  } catch {
    return new NextResponse('Preview unavailable: database not reachable', { status: 503 });
  }
  if (!user) {
    const login = new URL('/admin/login', req.nextUrl.origin);
    return NextResponse.redirect(login);
  }

  (await draftMode()).enable();
  target.searchParams.set('__cms_draft', '1');
  const res = NextResponse.redirect(target);
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

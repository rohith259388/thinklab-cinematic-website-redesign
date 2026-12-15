import { draftMode, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getDb, document, requestContext } from './store';
import { session } from './auth';
import { emptyContent, type Content, type Kind, type Document } from './schema';
import { type RedirectRule } from './redirects';
import { projects, articles, careers } from '../live';
import { preferWebp } from '../webp';
import { withImageSizes } from '../image-size';
import { blogCategory } from '../blog-categories';

/**
 * The draft being previewed in Admin Studio, or null.
 *
 * Draft mode is checked first, and request headers are only read inside it: reading
 * headers() unconditionally made every public page render per request, so nothing
 * could be prerendered or cached. Outside draft mode (every normal visitor, and the
 * build) this returns null without touching the request, so pages stay static.
 * Preview links (?__cms_preview=<id>) pass through /api/cms-preview, which checks the
 * admin session and turns draft mode on; see proxy.ts.
 */
export const previewDocument = cache(async () => {
  if (!(await draftMode()).isEnabled) return null;
  const id = (await headers()).get('x-cms-preview');
  if (!id) return null;
  try {
    if (!(await session())) notFound();
    const d = await document(id);
    if (!d || d.deleted) notFound();
    return d;
  } catch {
    return null;
  }
});

async function withQuickTimeout<T>(promise: Promise<T>, ms = 2000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('DB lookup timed out')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// Every published document, kept in memory for a short time. Pages read from this
// snapshot instead of querying MongoDB several times per request, so most page views
// never touch the database. It holds plain data only (no sockets), which is safe to
// share between requests on Cloudflare Workers. Publishing clears it in the isolate
// that handled the publish; other isolates pick the change up within PUBLISHED_TTL_MS.
const PUBLISHED_TTL_MS = 15_000;
// For rendering a page that will be cached for hours: a snapshot another isolate took just
// before a publish would otherwise be cached as if it were the new content.
const RENDER_TTL_MS = 2_000;
type Snapshot = { at: number; docs: Document[] };
type RedirectSnapshot = { at: number; rules: RedirectRule[] };
const snap = globalThis as typeof globalThis & {
  __cmsPublished?: Snapshot | null;
  __cmsRedirects?: RedirectSnapshot | null;
};

export function invalidatePublishedCache() {
  snap.__cmsPublished = null;
}

export function invalidateRedirectsCache() {
  snap.__cmsRedirects = null;
}

const toDocument = (d: Record<string, any>): Document =>
  ({
    id: d.id,
    kind: d.kind,
    slug: d.slug,
    draft: null,
    published: d.published,
    revision: d.revision ?? 1,
    deleted: false,
    updated: d.updated instanceof Date ? d.updated.toISOString() : String(d.updated || ''),
  }) as unknown as Document;

async function fetchPublishedDocuments(): Promise<Document[]> {
  const rows = await withQuickTimeout(
    getDb().then((db) =>
      db
        .collection('cms_documents')
        .find(
          { deleted: false, published: { $ne: null } },
          { projection: { _id: 0, id: 1, kind: 1, slug: 1, published: 1, revision: 1, updated: 1 } },
        )
        .sort({ updated: -1 })
        .toArray(),
    ),
    // `next build` prerenders ~100 pages in 15 parallel workers, each reading the whole
    // snapshot (~430 KB) at once; from a developer machine that can take longer than the
    // 4s a visitor-facing request is allowed to wait, and a timeout there fails the build.
    process.env.NEXT_PHASE === 'phase-production-build' ? 20000 : 4000,
  );
  // Swap bundled /images/live paths to their .webp copies once per snapshot (see webp.ts),
  // then attach each image's pixel size (see image-size.ts).
  return rows.map(toDocument).map((d) => withImageSizes(preferWebp(d)));
}

// At most one background refresh in flight per isolate, so an expired TTL under
// concurrent requests doesn't fire a fetch per request.
let refreshing: Promise<void> | null = null;
function refreshInBackground() {
  if (refreshing) return;
  refreshing = fetchPublishedDocuments()
    .then((docs) => {
      snap.__cmsPublished = { at: Date.now(), docs };
    })
    .catch(() => {
      // Keep serving the existing snapshot; it'll retry on the next expiry.
    })
    .finally(() => {
      refreshing = null;
    });
  // On Cloudflare Workers the isolate can be torn down right after the response is
  // sent, which would kill this fire-and-forget fetch before it finishes — waitUntil
  // keeps the worker alive until it settles. requestContext() is null on plain
  // Node.js (next dev/start), where there's no such teardown to worry about.
  try {
    requestContext()?.waitUntil(refreshing);
  } catch {
    // no-op
  }
}

/** Published documents, or null when no database is configured or it is unreachable. */
const publishedDocuments = cache(async (): Promise<Document[] | null> => {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!uri) return null;
  const current = snap.__cmsPublished;
  if (current) {
    // Stale-while-revalidate: an expired snapshot is still served immediately — the
    // request never blocks on a DB round-trip — while a background fetch refreshes
    // it for the requests that follow.
    if (Date.now() - current.at >= PUBLISHED_TTL_MS) refreshInBackground();
    return current.docs;
  }
  try {
    const docs = await fetchPublishedDocuments();
    snap.__cmsPublished = { at: Date.now(), docs };
    return docs;
  } catch {
    console.warn('[cms] Database unavailable, using static content fallback.');
    return null;
  }
});

export async function publicDocuments(kind: Kind) {
  const docs = await publishedDocuments();
  return docs ? docs.filter((d) => d.kind === kind) : null;
}

/**
 * Like publishedDocuments(), but never trusts a stale snapshot to say "not found" — only
 * to decide a slug is unknown, confirmed by a real, blocking read when the cached
 * snapshot is past its TTL (whereas the normal path serves stale data immediately and
 * refreshes in the background). A page published moments ago must never 404 just
 * because this isolate's snapshot hasn't caught up yet.
 */
const publishedDocumentsFresh = cache(async (maxAge: number = PUBLISHED_TTL_MS): Promise<Document[] | null> => {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!uri) return null;
  const current = snap.__cmsPublished;
  if (current && Date.now() - current.at < maxAge) return current.docs;
  try {
    const docs = await fetchPublishedDocuments();
    snap.__cmsPublished = { at: Date.now(), docs };
    return docs;
  } catch {
    return current ? current.docs : null;
  }
});

/**
 * Published documents for rendering a page. When a database is configured but didn't
 * answer, this throws instead of letting the page fall back to the bundled content:
 * pages are cached (revalidate = 60), and a render that throws during revalidation
 * makes Next.js keep serving the last good cached page, whereas a fallback render would
 * be cached and shown in place of the real CMS content until the next refresh.
 * Without a configured database (local dev, the CI build) the bundled content is used.
 *
 * Reads past the snapshot's TTL: what is rendered here gets cached, so rendering from an
 * expired snapshot would put the old text back on the page after a publish. Visitors don't
 * wait for it, they get the cached page. The build is the exception: ~100 pages at once.
 */
async function documentsForRender(): Promise<Document[] | null> {
  const building = process.env.NEXT_PHASE === 'phase-production-build';
  const docs = await (building ? publishedDocuments() : publishedDocumentsFresh(RENDER_TTL_MS));
  if (docs === null && (process.env.MONGODB_URI || process.env.DATABASE_URL)) {
    throw new Error('Content temporarily unavailable');
  }
  return docs;
}

/** True when a database is configured but didn't answer — distinguishes a real 404 from an outage. */
export async function databaseDown() {
  return Boolean(process.env.MONGODB_URI || process.env.DATABASE_URL) && (await publishedDocuments()) === null;
}

/**
 * Whether a single-segment slug is a real published custom page — for proxy.ts to decide
 * whether it's safe to answer a plain, non-React 404 for an unknown path (see the comment
 * there for why that matters). Reads the same already-cached snapshot everything else
 * uses, so this is normally free; returns null (meaning "don't know, don't guess") when
 * the database is unconfigured or hasn't answered yet, rather than ever risking a false
 * negative on a real page.
 */
export async function isKnownPageSlug(slug: string): Promise<boolean | null> {
  const docs = await publishedDocuments();
  if (docs === null) return null;
  if (docs.some((d) => d.kind === 'page' && d.slug === slug)) return true;
  // Looked unknown on a (possibly stale) snapshot — confirm with a fresh read before
  // ever answering 404, in case it was published in the last PUBLISHED_TTL_MS.
  const fresh = await publishedDocumentsFresh();
  if (fresh === null) return null;
  return fresh.some((d) => d.kind === 'page' && d.slug === slug);
}

/** Same as isKnownPageSlug, for /projects, /blog and /careers detail pages. */
export async function isKnownEntrySlug(kind: 'projects' | 'blog' | 'careers', slug: string): Promise<boolean | null> {
  const docs = await publishedDocuments();
  if (docs === null) return null;
  if (docs.some((d) => d.kind === kind && d.slug === slug)) return true;
  const fresh = await publishedDocumentsFresh();
  if (fresh === null) return null;
  return fresh.some((d) => d.kind === kind && d.slug === slug);
}

function parseItemTimestamp(item: { updated?: string | Date; date?: string }): number {
  if (item.updated) {
    const t = new Date(item.updated).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (item.date) {
    const t = Date.parse(item.date);
    if (!isNaN(t) && t > 0) return t;
  }
  return 0;
}

/**
 * Published entries of a kind, newest CMS items first. `preview: false` skips the
 * draft-mode check, for generateStaticParams, which runs at build time where request
 * APIs like draftMode() aren't allowed.
 */
export async function entries(kind: 'projects' | 'blog' | 'careers', { preview: withPreview = true } = {}) {
  const rows = (await documentsForRender())?.filter((d) => d.kind === kind) ?? null;
  const preview = withPreview ? await previewDocument() : null;
  const fallback = { projects, blog: articles, careers }[kind].map((e) => ({
    ...emptyContent(),
    ...e,
    alt: e.title,
  }));
  const result = rows
    ? rows
        .map((d) => ({
          ...d.published!,
          ...(kind === 'blog' ? { category: blogCategory(d.published!.category) } : {}),
          slug: d.slug,
          updated: d.updated,
        }))
        .sort((a, b) => {
          const ai = fallback.findIndex((e) => e.slug === a.slug);
          const bi = fallback.findIndex((e) => e.slug === b.slug);

          // 1. If BOTH are newly created CMS items (not in legacy static seed array),
          // sort the newer one on top (descending timestamp).
          if (ai < 0 && bi < 0) {
            return parseItemTimestamp(b) - parseItemTimestamp(a);
          }
          // 2. If 'a' is newly created in CMS, 'a' comes first (top of the list).
          if (ai < 0) return -1;
          // 3. If 'b' is newly created in CMS, 'b' comes first (top of the list).
          if (bi < 0) return 1;

          // 4. Both are legacy items: preserve the established curation order.
          return ai - bi;
        })
    : fallback;

  // In preview mode: place the draft being previewed on the very top of the list!
  if (preview?.kind === kind && preview.draft) {
    const previewItem = { ...preview.draft, slug: preview.slug };
    return [
      previewItem,
      ...result.filter((e) => e.slug !== preview.slug),
    ];
  }
  return result;
}

/** '/about/' → 'about', '/blog/x' → 'blog/x', '/' or '' → '/' (the slug format CMS page documents use). */
function toSlug(path: string) {
  const clean = path.replace(/^\/+|\/+$/g, '');
  return clean || '/';
}

/**
 * CMS content for one page. `path` is the page's own URL path (e.g. '/about', or
 * `/blog/${slug}`); each page passes it explicitly instead of it being read from a
 * request header, so pages can be prerendered.
 */
export const siteContent = cache(async (path: string) => {
  const slug = toSlug(path);
  const [docs, preview] = await Promise.all([documentsForRender(), previewDocument()]);
  let page = (docs?.find((d) => d.kind === 'page' && d.slug === slug)?.published ?? null) as Content | null;
  let global = (docs?.find((d) => d.kind === 'global' && d.slug === 'site')?.published ?? null) as Content | null;
  if (preview?.kind === 'page' && preview.slug === slug) page = preview.draft;
  if (preview?.kind === 'global') global = preview.draft;
  // Custom pages the editor chose to show in the main menu.
  const menu = (docs ?? [])
    .filter((d) => d.kind === 'page' && d.slug !== '/' && d.published?.fields['page.menu'] === 'show')
    .map((d) => ({ title: d.published!.fields['page.menuLabel'] || d.published!.title, href: `/${d.slug}` }))
    .sort((a, b) => a.title.localeCompare(b.title));
  return { page, global, previewId: preview?.id || null, menu };
});

/**
 * Site-wide content for the shared (site) layout: global sections, the menu and the
 * preview id. No page content: a layout isn't re-rendered on navigation, so it can't
 * know the current page; each page provides its own through <CmsPage path=...>.
 */
export async function siteChrome() {
  const { global, previewId, menu } = await siteContent('/');
  return { page: null, global, previewId, menu };
}

/** Active URL redirect rules configured in Admin Studio, cached for 15s. */
const publishedRedirects = cache(async (): Promise<RedirectRule[]> => {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!uri) return [];
  const current = snap.__cmsRedirects;
  // proxy.ts calls this on every request, so an expired snapshot is served at once while
  // a background fetch refreshes it, instead of every 15s making a visitor wait on MongoDB.
  if (current) {
    if (Date.now() - current.at >= PUBLISHED_TTL_MS) refreshRedirectsInBackground();
    return current.rules;
  }
  return fetchRedirects(null);
});

let refreshingRedirects: Promise<unknown> | null = null;
function refreshRedirectsInBackground() {
  if (refreshingRedirects) return;
  refreshingRedirects = fetchRedirects(snap.__cmsRedirects ?? null).finally(() => {
    refreshingRedirects = null;
  });
  try {
    requestContext()?.waitUntil(refreshingRedirects);
  } catch {
    // no-op
  }
}

async function fetchRedirects(current: RedirectSnapshot | null): Promise<RedirectRule[]> {
  try {
    const rows = await withQuickTimeout(
      getDb().then((db) =>
        db
          .collection('cms_redirects')
          .find({ enabled: { $ne: false } }, { projection: { _id: 0 } })
          .sort({ updatedAt: -1 })
          .toArray(),
      ),
      3000,
    );
    const rules: RedirectRule[] = rows.map((r) => ({
      id: String(r.id || ''),
      from: String(r.from || ''),
      to: String(r.to || ''),
      code: Number(r.code) === 302 ? 302 : 301,
      enabled: r.enabled !== false,
      note: typeof r.note === 'string' ? r.note : '',
      updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : String(r.updatedAt || ''),
    }));
    snap.__cmsRedirects = { at: Date.now(), rules };
    return rules;
  } catch {
    return current ? current.rules : [];
  }
}

/** Resolves an active redirect rule matching `rawPath` (trailing-slash and case-insensitive safe). */
export async function resolveRedirect(rawPath: string): Promise<RedirectRule | null> {
  if (!rawPath) return null;
  let clean = rawPath.split(/[?#]/)[0].trim();
  if (!clean.startsWith('/')) clean = '/' + clean;
  clean = clean.replace(/\/{2,}/g, '/');
  if (clean.length > 1) clean = clean.replace(/\/+$/, '');
  if (clean === '/') return null;

  const rules = await publishedRedirects();
  if (!rules.length) return null;
  const exact = rules.find((r) => r.enabled && r.from === clean);
  if (exact) return exact;
  const lower = clean.toLowerCase();
  return rules.find((r) => r.enabled && r.from.toLowerCase() === lower) ?? null;
}

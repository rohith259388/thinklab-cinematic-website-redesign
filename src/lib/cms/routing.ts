import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * What proxy.ts needs to know about the CMS on every request: the redirect rules and which
 * slugs are published.
 *
 * Keep this file, and anything proxy.ts imports, free of the MongoDB driver and the bundled
 * content. Loading the driver alone takes ~60ms of CPU, the Workers Free plan allows 10ms per
 * request, and going over it is Cloudflare's "error 1102". The database is read by
 * /api/cms-routing instead, in its own invocation with its own CPU allowance; if that one
 * fails, the page itself is still served.
 */
export type Routing = {
  at: number;
  redirects: { from: string; to: string; code: 301 | 302 }[];
  slugs: Record<'page' | 'projects' | 'blog' | 'careers', string[]>;
};

const FRESH_MS = 15_000;
// How long a region may still answer from an old copy (it refreshes it in the background).
const KEEP_S = 60 * 60;
const TIMEOUT_MS = 4000;

let memory: Routing | null = null;
let loading: Promise<Routing | null> | null = null;

const isFresh = (r: Routing) => Date.now() - r.at < FRESH_MS;

function cloudflare() {
  try {
    const { env, ctx } = getCloudflareContext();
    return { self: (env as { WORKER_SELF_REFERENCE?: { fetch: typeof fetch } }).WORKER_SELF_REFERENCE, ctx };
  } catch {
    return null; // next dev / next start
  }
}

const edgeCache = () => (globalThis as { caches?: { default?: Cache } }).caches?.default;

async function load(origin: string): Promise<Routing | null> {
  const url = `${origin}/api/cms-routing`;
  try {
    const init = { signal: AbortSignal.timeout(TIMEOUT_MS) };
    const self = cloudflare()?.self;
    const response = await (self ? self.fetch(url, init) : fetch(url, init));
    if (!response.ok) return null;
    const routing = (await response.json()) as Routing;
    memory = routing;
    await edgeCache()
      ?.put(url, new Response(JSON.stringify(routing), {
        headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${KEEP_S}` },
      }))
      .catch(() => {});
    return routing;
  } catch {
    return null;
  }
}

/** Current data, or null when the database is unconfigured or didn't answer. */
async function fresh(origin: string): Promise<Routing | null> {
  if (memory && isFresh(memory)) return memory;
  // Not shared between requests on Workers: one may not wait for another's I/O.
  if (cloudflare()) return load(origin);
  loading ??= load(origin).finally(() => { loading = null; });
  return loading;
}

/** The last known data at once, refreshed in the background when it is getting old. */
async function lastKnown(origin: string): Promise<Routing | null> {
  if (!memory || !isFresh(memory)) {
    const hit = await edgeCache()?.match(`${origin}/api/cms-routing`).catch(() => undefined);
    const cached = hit ? ((await hit.json().catch(() => null)) as Routing | null) : null;
    if (cached && (!memory || cached.at > memory.at)) memory = cached;
  }
  if (!memory) return fresh(origin);
  if (!isFresh(memory)) {
    const refresh = fresh(origin);
    cloudflare()?.ctx.waitUntil(refresh);
  }
  return memory;
}

/** Resolves an active redirect rule matching `rawPath` (trailing-slash and case-insensitive safe). */
export async function resolveRedirect(origin: string, rawPath: string) {
  let clean = rawPath.replace(/\/{2,}/g, '/');
  if (clean.length > 1) clean = clean.replace(/\/+$/, '');
  if (!clean || clean === '/') return null;
  const rules = (await lastKnown(origin))?.redirects ?? [];
  const lower = clean.toLowerCase();
  return rules.find((r) => r.from === clean) ?? rules.find((r) => r.from.toLowerCase() === lower) ?? null;
}

/**
 * Whether a slug is published, for proxy.ts to answer a plain 404. Null means "don't know":
 * the database is unconfigured or didn't answer. An unknown slug is confirmed with current
 * data first, so a page published moments ago is never a 404.
 */
export async function isKnownSlug(origin: string, kind: keyof Routing['slugs'], slug: string): Promise<boolean | null> {
  if ((await lastKnown(origin))?.slugs[kind].includes(slug)) return true;
  return (await fresh(origin))?.slugs[kind].includes(slug) ?? null;
}

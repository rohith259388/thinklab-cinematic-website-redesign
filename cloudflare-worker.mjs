/**
 * Worker entry point (wrangler.jsonc `main`): a light layer in front of the OpenNext worker.
 *
 * Why: on the Workers Free plan a request may use 10ms of CPU. Starting Next.js and reading
 * MongoDB on a cold isolate often needs more, and Cloudflare then answers "error 1102" with a
 * 503. Around a third of page requests failed that way, for visitors and for Googlebot (which
 * reports them as "Server error (5xx)" and slows down or stops crawling).
 *
 * For public pages this layer:
 *   1. answers from the region's edge cache without starting Next.js, refreshing the copy in
 *      the background once it is FRESH_MS old, so publishes still appear almost at once;
 *   2. otherwise answers from the copy in Workers KV, which every region shares, and refreshes
 *      it in the background the same way. The deploy loads every page once to fill it;
 *   3. otherwise renders in a separate invocation of this same worker, retried once when it
 *      runs out of CPU or is cut off half-way;
 *   4. as a last resort serves the KV copy an older deployment made.
 *
 * Signed-in editors, CMS previews, /admin, /api and anything that isn't a plain page view go
 * straight to Next.js, exactly as before.
 */
import app from './.open-next/worker.js';

export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js';

const PROD_HOST = 'www.thinklabdigitalsolutions.com';
const APEX_HOST = 'thinklabdigitalsolutions.com';

const INNER = 'x-tl-render'; // marks our own render requests, so they aren't intercepted again
const FRESH_MS = 15_000;
const EDGE_TTL_S = 7 * 24 * 60 * 60;
// Wait before each render attempt. Only one retry: more attempts from the same request were
// measured to fail along with the first, and each one uses up CPU allowance.
const ATTEMPT_DELAYS_MS = [0, 400];
// The only request headers a page depends on. Nothing personal is passed on, as the result is
// shared between visitors.
const FORWARD = ['accept', 'user-agent', 'sec-fetch-dest', 'rsc', 'next-url', 'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch'];
// The free plan has 1,000 KV writes a day in total, so a page's copy is only written when the
// page or the deployment changed (at most every BACKUP_EVERY_MS), or before the copy expires.
const BACKUP_EVERY_MS = 10 * 60 * 1000;
const BACKUP_RENEW_MS = 30 * 24 * 60 * 60 * 1000;
const BACKUP_PREFIX = 'last-good:3:';
const BACKUP_TTL_S = 60 * 24 * 60 * 60;

const versionOf = (env) => env.CF_VERSION_METADATA?.id || 'dev';

/** The edge-cache key for a plain public page view, or null when Next.js must handle it. */
function cacheKey(request, url, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (/^\/(admin|api|_next|cdn-cgi)(\/|$)/.test(url.pathname)) return null;
  // Draft mode and signed-in editors always see the live result.
  if (/(?:^|;\s*)(cms_session|__prerender_bypass|__next_preview_data)=/.test(request.headers.get('cookie') || '')) return null;
  // Next.js' own cache revalidation.
  if (request.headers.has('x-prerender-revalidate')) return null;

  // In-app navigation data. `_rsc` is Next.js' hash of the headers that change the answer.
  const isRsc = request.headers.get('rsc') === '1';
  const rsc = url.searchParams.get('_rsc');
  if (isRsc !== (rsc !== null)) return null;
  // No public page reads its query string on the server, so `/contact?x=1` is `/contact`. Only
  // CMS previews differ.
  for (const name of url.searchParams.keys()) {
    if (name.startsWith('__cms_')) return null;
  }

  // Per deployment: a page from an older one points at scripts and styles that no longer exist.
  const key = new URL(url.pathname, url.origin);
  key.searchParams.set('v', versionOf(env));
  if (isRsc) key.searchParams.set('rsc', rsc);
  return key.href;
}

/**
 * A second key for navigation data, shared by every page that links here. `_rsc` differs per
 * page the visitor comes from, so on its own nearly every click missed the cache. Answers from
 * the saved-page cache (marked x-opennext-cache) depend only on the path and the segment asked
 * for; see getBodyForAppRouter in @opennextjs/aws. Others are only stored under their own key.
 */
function sharedKey(key, request) {
  if (request.headers.get('rsc') !== '1') return null;
  const shared = new URL(key);
  shared.searchParams.set('rsc', 'shared');
  shared.searchParams.set('segment', request.headers.get('next-router-segment-prefetch') || '');
  return shared.href;
}

/**
 * A usable answer. An invocation killed mid-stream looks like a short or empty 200, and one
 * killed while loading its code can leave an isolate that answers 405 to every page.
 */
function isGood(response, body) {
  if (response.status >= 500 || response.status === 405) return false;
  if (response.status !== 200) return true;
  if (!body.byteLength) return false;
  if (!(response.headers.get('content-type') || '').includes('text/html')) return true;
  return new TextDecoder().decode(body.slice(-64)).trimEnd().endsWith('</html>');
}

/** Renders the page in its own invocation, retrying failures. Null when every attempt failed. */
async function render(request, url, env) {
  // Without Host, src/proxy.ts takes this for a stray preview address and marks it noindex.
  const headers = new Headers({ [INNER]: '1', 'accept-encoding': 'identity', host: url.host });
  for (const name of FORWARD) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  for (const delay of ATTEMPT_DELAYS_MS) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const inner = new Request(url, { headers, redirect: 'manual' });
      const response = await env.WORKER_SELF_REFERENCE.fetch(inner);
      const body = await response.arrayBuffer();
      if (isGood(response, body)) return { response: clean(response, url), body };
    } catch {
      // Out of CPU or cut off: try again.
    }
  }
  return null;
}

/**
 * The body has been read in full, so headers about how it was sent no longer apply. Public pages
 * on the live address are never noindex by header (missing pages say so in their HTML), and one
 * wrongly cached here would take the whole site out of Google.
 */
function clean(response, url) {
  const headers = new Headers(response.headers);
  for (const name of ['content-encoding', 'content-length', 'transfer-encoding', 'cf-ray', 'cf-cache-status', 'server', 'date', 'nel', 'report-to', 'alt-svc']) headers.delete(name);
  if (url.hostname === PROD_HOST) headers.delete('x-robots-tag');
  return { status: response.status, headers };
}

function isStorable(response) {
  if (![200, 301, 308].includes(response.status)) return false;
  if (response.headers.has('set-cookie')) return false;
  return !/private|no-store/i.test(response.headers.get('cache-control') || '');
}

/** Redirects carry the query string along, so with one they can't share a cached copy. */
const hasQuery = (url) => [...url.searchParams.keys()].some((name) => name !== '_rsc');

async function store(key, url, { response, body }, env) {
  const headers = new Headers(response.headers);
  // Kept aside and restored on the way out; the Cache API goes by Cache-Control and Vary.
  headers.set('x-tl-cache-control', headers.get('cache-control') || '');
  headers.set('x-tl-vary', headers.get('vary') || '');
  headers.set('x-tl-at', String(Date.now()));
  headers.set('cache-control', `public, max-age=${EDGE_TTL_S}`);
  headers.delete('vary');
  await caches.default.put(key, new Response(body, { status: response.status, headers }));

  const kv = env.NEXT_INC_CACHE_KV;
  const type = headers.get('content-type') || '';
  if (!kv || response.status !== 200 || !/text\/html|xml/.test(type) || url.hostname !== PROD_HOST) return;
  const name = BACKUP_PREFIX + url.pathname;
  const existing = await kv.getWithMetadata(name, 'stream');
  await existing.value?.cancel();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', body));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const { at = 0, v, hash: old } = existing.metadata || {};
  const version = versionOf(env);
  const age = Date.now() - at;
  if (v === version && age < (old === hash ? BACKUP_RENEW_MS : BACKUP_EVERY_MS)) return;
  await kv.put(name, body, { metadata: { at: Date.now(), type, v: version, hash }, expirationTtl: BACKUP_TTL_S });
}

/** The page's copy in KV, or null. `metadata.v` is the deployment that rendered it. */
async function backupOf(request, url, env) {
  if (request.headers.get('rsc') === '1' || url.hostname !== PROD_HOST) return null;
  const backup = await env.NEXT_INC_CACHE_KV?.getWithMetadata(BACKUP_PREFIX + url.pathname, 'stream').catch(() => null);
  return backup?.value ? backup : null;
}

function fromBackup(backup, state) {
  return new Response(backup.value, {
    headers: {
      'content-type': backup.metadata?.type || 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'x-edge-cache': state,
    },
  });
}

/** The page is gone: drop every copy, so it can't come back from a cache. */
async function forget(key, url, env) {
  await caches.default.delete(key);
  const name = BACKUP_PREFIX + url.pathname;
  const existing = await env.NEXT_INC_CACHE_KV?.getWithMetadata(name, 'stream');
  await existing?.value?.cancel();
  if (existing?.value) await env.NEXT_INC_CACHE_KV.delete(name);
}

async function remember(key, request, url, result, env) {
  const { status, headers } = result.response;
  if (status >= 300 && status < 400 && hasQuery(url)) return;
  const shared = sharedKey(key, request);
  if (shared && headers.has('x-opennext-cache')) key = shared;
  // Rendered afresh or gone: the shared copy is out of date, and it is looked up first.
  else if (shared) await caches.default.delete(shared);
  if (isStorable(result.response)) await store(key, url, result, env);
  else if ([404, 410].includes(result.response.status)) await forget(key, url, env);
  else await caches.default.delete(key);
}

// When each page's refresh started. A time, not a flag: a refresh that is killed never clears it.
const refreshing = new Map();
async function refresh(key, request, url, env) {
  if (Date.now() - (refreshing.get(key) || 0) < 30_000) return;
  refreshing.set(key, Date.now());
  try {
    const result = await render(request, url, env);
    if (result) await remember(key, request, url, result, env); // else keep serving the copy we have
  } finally {
    refreshing.delete(key);
  }
}

function fromEdge(hit, state) {
  const headers = new Headers(hit.headers);
  const cacheControl = headers.get('x-tl-cache-control');
  const vary = headers.get('x-tl-vary');
  if (cacheControl) headers.set('cache-control', cacheControl);
  else headers.delete('cache-control');
  if (vary) headers.set('vary', vary);
  for (const name of ['x-tl-cache-control', 'x-tl-vary', 'x-tl-at', 'age', 'cf-cache-status']) headers.delete(name);
  headers.set('x-edge-cache', state);
  return new Response(hit.body, { status: hit.status, headers });
}

async function page(key, request, url, env, ctx) {
  const shared = sharedKey(key, request);
  const hit = (shared && (await caches.default.match(shared).catch(() => undefined)))
    || (await caches.default.match(key).catch(() => undefined));
  if (hit && !(hit.status >= 300 && hit.status < 400 && hasQuery(url))) {
    const stale = Date.now() - Number(hit.headers.get('x-tl-at')) >= FRESH_MS;
    if (stale) ctx.waitUntil(refresh(key, request, url, env).catch(() => {}));
    return fromEdge(hit, stale ? 'STALE' : 'HIT');
  }

  // A copy from an older deployment points at styles that are gone, so it is only a last resort.
  const backup = await backupOf(request, url, env);
  if (backup?.metadata?.v === versionOf(env)) {
    ctx.waitUntil(refresh(key, request, url, env).catch(() => {}));
    return fromBackup(backup, 'KV');
  }

  const result = await render(request, url, env);
  if (result) {
    ctx.waitUntil(backup?.value.cancel().catch(() => {}));
    ctx.waitUntil(remember(key, request, url, result, env).catch(() => {}));
    const headers = new Headers(result.response.headers);
    headers.set('x-edge-cache', 'MISS');
    const empty = [204, 304].includes(result.response.status);
    return new Response(empty ? null : result.body, { status: result.response.status, headers });
  }

  if (backup) return fromBackup(backup, 'LAST-GOOD');
  // "Temporarily unavailable, come back soon", so Google keeps the page instead of dropping it.
  return new Response('Temporarily unavailable, please reload the page.', {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '30', 'cache-control': 'no-store' },
  });
}

const worker = {
  async fetch(request, env, ctx) {
    if (request.headers.has(INNER)) return app.fetch(request, env, ctx);
    const url = new URL(request.url);

    // One address for the whole site: https://www. (src/proxy.ts does the same for other hosts.)
    if (url.hostname === APEX_HOST || (url.hostname === PROD_HOST && url.protocol === 'http:')) {
      return Response.redirect(`https://${PROD_HOST}${url.pathname}${url.search}`, 301);
    }
    // Existing build files are served before the worker runs, so this one is from an old
    // deployment. Starting Next.js only to say "not found" is what returned 503s here.
    if (url.pathname.startsWith('/_next/static/')) {
      return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    }

    const key = cacheKey(request, url, env);
    return key ? page(key, request, url, env, ctx) : app.fetch(request, env, ctx);
  },
};

export default worker;

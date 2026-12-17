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
 *   2. otherwise renders in a separate invocation of this same worker, which can be retried
 *      when it runs out of CPU or is cut off half-way;
 *   3. as a last resort serves the last good copy of the page from Workers KV.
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
// Wait before each render attempt. The first goes through the service binding, which is quick
// but runs on this same machine; if that isolate is cold, instant retries all fail with it.
// The others go through the public address, so they can land on an isolate that is warm.
const ATTEMPT_DELAYS_MS = [0, 50, 250, 600, 1200, 2000];
// The only request headers a page depends on. Nothing personal is passed on, as the result is
// shared between visitors.
const FORWARD = ['accept', 'user-agent', 'sec-fetch-dest', 'rsc', 'next-url', 'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch'];
// One KV write per page per day at most: the free plan has 1,000 writes a day in total.
const BACKUP_EVERY_MS = 24 * 60 * 60 * 1000;
const BACKUP_PREFIX = 'last-good:2:';
const BACKUP_TTL_S = 60 * 24 * 60 * 60;

// Query parameters that only track where a visitor came from; the page is the same without them.
const TRACKING = /^(utm_\w+|gclid|gbraid|wbraid|fbclid|msclkid|igshid|srsltid|ref)$/;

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
  for (const name of url.searchParams.keys()) {
    if (name !== '_rsc' && !TRACKING.test(name)) return null;
  }

  // Per deployment: a page from an older one points at scripts and styles that no longer exist.
  const version = env.CF_VERSION_METADATA?.id || 'dev';
  const key = new URL(url.pathname, url.origin);
  key.searchParams.set('v', version);
  if (isRsc) key.searchParams.set('rsc', rsc);
  return key.href;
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
  const headers = new Headers({ [INNER]: '1', 'accept-encoding': 'identity' });
  for (const name of FORWARD) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  for (const [attempt, delay] of ATTEMPT_DELAYS_MS.entries()) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const inner = new Request(url, { headers, redirect: 'manual' });
      const viaPublic = attempt > 0 && url.hostname === PROD_HOST;
      const response = await (viaPublic ? fetch(inner) : env.WORKER_SELF_REFERENCE.fetch(inner));
      const body = await response.arrayBuffer();
      if (isGood(response, body)) return { response: withoutTransport(response), body };
    } catch {
      // Out of CPU or cut off: try again.
    }
  }
  return null;
}

/** The body has been read in full, so headers about how it was sent no longer apply. */
function withoutTransport(response) {
  const headers = new Headers(response.headers);
  for (const name of ['content-encoding', 'content-length', 'transfer-encoding', 'cf-ray', 'cf-cache-status', 'server', 'date', 'nel', 'report-to', 'alt-svc']) headers.delete(name);
  return { status: response.status, headers };
}

function isStorable(response) {
  if (![200, 301, 308].includes(response.status)) return false;
  if (response.headers.has('set-cookie')) return false;
  return !/private|no-store/i.test(response.headers.get('cache-control') || '');
}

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
  if (Date.now() - (existing.metadata?.at || 0) < BACKUP_EVERY_MS) return;
  await kv.put(name, body, { metadata: { at: Date.now(), type }, expirationTtl: BACKUP_TTL_S });
}

/** The page is gone: drop every copy, so it can't come back from a cache. */
async function forget(key, url, env) {
  await caches.default.delete(key);
  const name = BACKUP_PREFIX + url.pathname;
  const existing = await env.NEXT_INC_CACHE_KV?.getWithMetadata(name, 'stream');
  await existing?.value?.cancel();
  if (existing?.value) await env.NEXT_INC_CACHE_KV.delete(name);
}

async function remember(key, url, result, env) {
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
    if (result) await remember(key, url, result, env); // else keep serving the copy we have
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
  const hit = await caches.default.match(key).catch(() => undefined);
  if (hit) {
    const stale = Date.now() - Number(hit.headers.get('x-tl-at')) >= FRESH_MS;
    if (stale) ctx.waitUntil(refresh(key, request, url, env).catch(() => {}));
    return fromEdge(hit, stale ? 'STALE' : 'HIT');
  }

  const result = await render(request, url, env);
  if (result) {
    ctx.waitUntil(remember(key, url, result, env).catch(() => {}));
    const headers = new Headers(result.response.headers);
    headers.set('x-edge-cache', 'MISS');
    const empty = [204, 304].includes(result.response.status);
    return new Response(empty ? null : result.body, { status: result.response.status, headers });
  }

  if (request.headers.get('rsc') !== '1') {
    const backup = await env.NEXT_INC_CACHE_KV?.getWithMetadata(BACKUP_PREFIX + url.pathname, 'stream').catch(() => null);
    if (backup?.value) {
      return new Response(backup.value, {
        headers: {
          'content-type': backup.metadata?.type || 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=0, must-revalidate',
          'x-edge-cache': 'LAST-GOOD',
        },
      });
    }
  }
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

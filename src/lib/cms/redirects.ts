/**
 * URL Redirection rules stored in MongoDB (`cms_redirects`) and managed in Admin Studio.
 */

export type RedirectRule = {
  id: string;
  from: string;
  to: string;
  code: 301 | 302;
  enabled: boolean;
  note?: string;
  updatedAt: string;
};

const RESERVED_PREFIXES = ['/admin', '/api', '/_next', '/images'];

/** Normalizes a source path such as `/old-post/` or `https://site.com/old-post` -> `/old-post`. */
export function normalizeRedirectFrom(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('Source URL path is required');
  let val = raw.trim();
  if (!val) throw new Error('Source URL path is required');

  if (/^https?:\/\//i.test(val)) {
    try {
      val = new URL(val).pathname;
    } catch {
      throw new Error('Invalid source URL');
    }
  }

  // Drop query/hash and normalize slashes
  val = val.split(/[?#]/)[0].trim();
  if (!val.startsWith('/')) val = '/' + val;
  val = val.replace(/\/{2,}/g, '/');
  if (val.length > 1) val = val.replace(/\/+$/, '');

  if (val === '/') throw new Error('Cannot redirect the homepage (/)');
  if (val.length > 300) throw new Error('Source URL is too long');
  if (/[\s<>\\]/.test(val)) throw new Error('Source URL cannot contain spaces or invalid characters');
  if (RESERVED_PREFIXES.some((p) => val === p || val.startsWith(p + '/'))) {
    throw new Error(`Cannot create a redirect from reserved path "${val}"`);
  }

  return val;
}

/** Normalizes a destination path (`/new-page`) or external `https://...` URL. */
export function normalizeRedirectTo(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('Destination URL is required');
  let val = raw.trim();
  if (!val) throw new Error('Destination URL is required');

  if (/^https?:\/\//i.test(val)) {
    try {
      const u = new URL(val);
      return u.toString();
    } catch {
      throw new Error('Invalid destination URL');
    }
  }

  if (!val.startsWith('/')) val = '/' + val;
  val = val.replace(/\/{2,}/g, '/');
  if (val.length > 1) {
    const [pathPart, ...rest] = val.split(/([?#].*)/);
    const cleanPath = pathPart.length > 1 ? pathPart.replace(/\/+$/, '') : pathPart;
    val = cleanPath + rest.join('');
  }
  if (val.length > 500 || /[\s<>\\]/.test(val)) {
    throw new Error('Invalid destination URL');
  }
  return val;
}

export function validateRedirectInput(raw: Record<string, unknown>): {
  from: string;
  to: string;
  code: 301 | 302;
  enabled: boolean;
  note: string;
} {
  const from = normalizeRedirectFrom(raw.from);
  const to = normalizeRedirectTo(raw.to);

  // Guard against direct self-redirect
  const comparableTo = to.startsWith('http') ? '' : to.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (comparableTo && comparableTo.toLowerCase() === from.toLowerCase()) {
    throw new Error('Source and destination URLs cannot be identical');
  }

  const code: 301 | 302 = Number(raw.code) === 302 ? 302 : 301;
  const enabled = raw.enabled !== false;
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 240) : '';
  return { from, to, code, enabled, note };
}

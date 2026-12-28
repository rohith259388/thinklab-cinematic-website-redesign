import {
  randomBytes,
  timingSafeEqual,
  createHash,
  pbkdf2Sync,
} from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from './store';
import type { Role } from './schema';

export const hashToken = (s: string) =>
  createHash('sha256').update(s).digest('hex');

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = pbkdf2Sync(password, salt, 1000, 32, 'sha256').toString('hex');
  return `pbkdf2:${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !password) return false;

  // Modern PBKDF2 format (fast & 100% compatible with Cloudflare Workers / workerd)
  if (storedHash.startsWith('pbkdf2:')) {
    const parts = storedHash.split(':');
    const salt = parts[1];
    const key = parts[2];
    if (!salt || !key) return false;
    const actual = pbkdf2Sync(password, salt, 1000, 32, 'sha256');
    const expected = Buffer.from(key, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  // Legacy format: salt:key
  const parts = storedHash.split(':');
  if (parts.length === 2) {
    const [salt, key] = parts;
    try {
      const { scryptSync } = require('node:crypto');
      if (typeof scryptSync === 'function') {
        const actual = scryptSync(password, salt, 64);
        const expected = Buffer.from(key, 'hex');
        if (actual.length === expected.length && timingSafeEqual(actual, expected)) {
          return true;
        }
      }
    } catch {}

    try {
      const actualPbk = pbkdf2Sync(password, salt, 1000, 32, 'sha256');
      const expected = Buffer.from(key, 'hex');
      if (actualPbk.length === expected.length && timingSafeEqual(actualPbk, expected)) {
        return true;
      }
    } catch {}
  }

  return false;
}

export async function session(tokenOverride?: string) {
  let token = tokenOverride;
  if (!token) {
    try {
      const c = await cookies();
      token = c.get('cms_session')?.value;
    } catch {}
  }
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!token || !uri) return null;
  // Database errors propagate on purpose: callers must not treat an outage as
  // "logged out" (that would clear a valid 7-day session cookie).
  {
    const db = await getDb();
    const tokenHash = hashToken(token);
    const s = await db.collection('cms_sessions').findOne({
      token: tokenHash,
      expires: { $gt: new Date() },
    });
    if (!s) return null;
    const userQuery: any[] = [];
    if (s.user_id) {
      userQuery.push({ id: s.user_id });
      try {
        const { ObjectId } = await import('mongodb'); // on use only, see store.ts
        if (ObjectId.isValid(s.user_id)) {
          userQuery.push({ _id: new ObjectId(s.user_id) });
        }
      } catch {}
      userQuery.push({ _id: s.user_id });
    }
    if (s.email) {
      userQuery.push({ email: s.email });
    }
    const u = userQuery.length > 0 ? await db.collection('cms_users').findOne({ $or: userQuery }) : null;
    if (!u) return null;
    const userEmail = String(u.email || '').toLowerCase().trim();
    // All @thinklabdigitalsolutions.com users have full admin editing rights
    const isAdmin =
      u.role === 'admin' ||
      userEmail.endsWith('@thinklabdigitalsolutions.com') ||
      userEmail === (process.env.DEFAULT_ADMIN_EMAIL || 'admin@thinklab.com').toLowerCase().trim();
    const finalRole: Role = isAdmin ? 'admin' : ((u.role as Role) || 'editor');
    return { id: u.id || String(u._id), email: u.email, role: finalRole };
  }
}

/** Like session(), but treats a database outage as "unknown" (undefined) instead of throwing. */
export async function trySession(tokenOverride?: string) {
  try {
    return await session(tokenOverride);
  } catch {
    return undefined;
  }
}

export async function requireUser(publish = false, tokenOverride?: string) {
  const u = await session(tokenOverride);
  if (!u) throw new Error('Unauthorized');
  if (publish && u.role === 'editor') throw new Error('Forbidden');
  return u;
}

/** Claims from Google's tokeninfo endpoint for an ID token (not an opaque access token). */
export type GoogleIdTokenClaims = {
  aud?: string;
  email?: string;
  email_verified?: boolean | string;
  hd?: string;
  sub?: string;
};

/**
 * Pure validation, kept separate from the network call so it can be unit-tested with
 * mock payloads: a Google ID token only proves someone signed in with *some* Google
 * account unless we also check it was issued to OUR app (aud), the email is actually
 * verified (email_verified), and it belongs to our Workspace, not just an email string
 * that happens to look right (hd — Google sets this only for the real Workspace org
 * that owns the account, so it can't be spoofed via email formatting).
 */
export function isValidGoogleIdTokenClaims(
  claims: GoogleIdTokenClaims | null | undefined,
  expectedAudience: string,
  expectedHostedDomain: string,
): boolean {
  if (!claims || !expectedAudience || !expectedHostedDomain) return false;
  if (claims.aud !== expectedAudience) return false;
  if (claims.email_verified !== true && claims.email_verified !== 'true') return false;
  if (!claims.email) return false;
  if (claims.hd !== expectedHostedDomain) return false;
  return true;
}

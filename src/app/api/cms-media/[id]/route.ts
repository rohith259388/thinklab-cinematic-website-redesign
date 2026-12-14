import { getDb, releaseDb } from '@/lib/cms/store';
import { session } from '@/lib/cms/auth';

// Cloudflare's edge cache (Workers Cache API). Worker responses are not cached by the CDN on
// their own, so without this every first view in a region waited on MongoDB (~1.5s an image).
// Absent in `next dev` (Node), where this is simply skipped.
const edgeCache = (): Cache | undefined =>
  typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }).default : undefined;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const cache = edgeCache();
  const cacheKey = new Request(new URL(req.url).toString(), { method: 'GET' });
  try {
    const hit = await cache?.match(cacheKey);
    if (hit) return hit;
  } catch {
    // A cache failure must never block the image: fall through to the database.
  }
  try {
    const db = await getDb();
    const mediaDoc = await db.collection('cms_media').findOne({ id });
    if (!mediaDoc) return new Response(null, { status: 404 });

    const publicRef = await db.collection('cms_documents').findOne({
      deleted: false,
      $or: [
        { 'published.image': { $regex: id } },
        { 'published.sections.image': { $regex: id } },
        { 'published.blocks.text': { $regex: id } },
        { 'published.html': { $regex: id } },
      ],
    });

    if (!publicRef && !(await session())) {
      return new Response(null, { status: 404 });
    }

    const buffer = Buffer.isBuffer(mediaDoc.bytes)
      ? mediaDoc.bytes
      : mediaDoc.bytes?.buffer
        ? Buffer.from(mediaDoc.bytes.buffer)
        : Buffer.from(mediaDoc.bytes);

    const res = new Response(buffer, {
      headers: {
        'Content-Type': mediaDoc.mime,
        'X-Content-Type-Options': 'nosniff',
        // Asset ids are random UUIDs and their bytes never change, so published
        // images can be cached by browsers and Cloudflare's edge indefinitely.
        'Cache-Control': publicRef
          ? 'public, max-age=31536000, immutable'
          : 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
    // Only published images are shared from the edge; drafts stay private to the editor.
    if (publicRef && cache) {
      try {
        await cache.put(cacheKey, res.clone());
      } catch {
        // Not cached this time; the next request tries again.
      }
    }
    return res;
  } catch {
    return new Response(null, { status: 503 });
  } finally {
    await releaseDb();
  }
}

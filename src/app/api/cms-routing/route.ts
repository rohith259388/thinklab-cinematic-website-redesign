import { getDb, releaseDb } from '@/lib/cms/store';
import type { Routing } from '@/lib/cms/routing';

export const dynamic = 'force-dynamic';

/** Published slugs and redirect rules (all public information) for proxy.ts; see lib/cms/routing.ts. */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const db = await getDb();
    const [docs, rules] = await Promise.all([
      db
        .collection('cms_documents')
        .find({ deleted: false, published: { $ne: null } }, { projection: { _id: 0, kind: 1, slug: 1 } })
        .toArray(),
      db
        .collection('cms_redirects')
        .find({ enabled: { $ne: false } }, { projection: { _id: 0, from: 1, to: 1, code: 1 } })
        .sort({ updatedAt: -1 })
        .toArray(),
    ]);
    const slugs = (kind: string) => docs.filter((d) => d.kind === kind).map((d) => String(d.slug));
    const routing: Routing = {
      at: Date.now(),
      redirects: rules.map((r) => ({
        from: String(r.from || ''),
        to: String(r.to || ''),
        code: Number(r.code) === 302 ? 302 : 301,
      })),
      slugs: { page: slugs('page'), projects: slugs('projects'), blog: slugs('blog'), careers: slugs('careers') },
    };
    return Response.json(routing, { headers });
  } catch {
    return Response.json({ error: 'Unavailable' }, { status: 503, headers });
  } finally {
    await releaseDb();
  }
}

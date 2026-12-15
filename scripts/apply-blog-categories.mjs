#!/usr/bin/env node
/**
 * Files blog posts under the right journal category in the CMS.
 *
 *   node scripts/apply-blog-categories.mjs           dry run: prints the changes, writes nothing
 *   node scripts/apply-blog-categories.mjs --apply   backs up every affected document to
 *                                                    cms-backup-blog-categories-<time>.json (gitignored), then writes
 *
 * Only `category` is changed, on the published version and on the draft if one exists.
 * `updated` is left alone so list ordering and sitemap dates don't shift.
 */
import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

const MOVES = {
  'best-video-editing-agency-in-vijayawada': 'Marketing',
  'creative-marketing-agency-vijayawada': 'Marketing',
  'trusted-website-design-agency-vijayawada': 'Web development',
  'best-crm-services-in-vijayawada': 'CRM',
  'best-seo-marketing-agency-in-vijayawada': 'Digital marketing',
  'best-digital-marketing-agency-in-vijayawada': 'Digital marketing',
  'how-real-estate-businesses-in-vijayawada': 'Digital marketing',
  'digital-marketing-leads-vijayawada': 'Digital marketing',
  'digital-marketing-for-cafes-in-vijayawada-how-to-attract-more-customers-and-build-a-recognisable-cafe-brand': 'Digital marketing',
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (!uri) throw new Error('MONGODB_URI is not set (.env.local)');
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
await client.connect();
try {
  const col = client.db('thinklab').collection('cms_documents');
  const docs = await col.find({ kind: 'blog', deleted: false, published: { $ne: null } }).toArray();
  for (const slug of Object.keys(MOVES)) if (!docs.some((d) => d.slug === slug)) console.log(`SKIP ${slug}: not published`);

  const plan = docs.filter((d) => MOVES[d.slug] && (d.published.category !== MOVES[d.slug] || (d.draft && d.draft.category !== MOVES[d.slug])));
  for (const d of plan) console.log(`${d.published.category} -> ${MOVES[d.slug]}  |  ${d.published.title}`);

  const totals = {};
  for (const d of docs) {
    const c = MOVES[d.slug] ?? d.published.category;
    totals[c] = (totals[c] || 0) + 1;
  }
  console.log(`\n${plan.length} of ${docs.length} posts change. Totals afterwards:`, totals);

  if (!process.argv.includes('--apply')) {
    console.log('Dry run: nothing written. Re-run with --apply to write (a backup is taken first).');
  } else if (plan.length) {
    const backup = path.join(root, `cms-backup-blog-categories-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    await writeFile(backup, JSON.stringify(plan, null, 1));
    console.log(`Backup written: ${path.basename(backup)}`);
    for (const d of plan) {
      const set = { 'published.category': MOVES[d.slug] };
      if (d.draft) set['draft.category'] = MOVES[d.slug];
      await col.updateOne({ _id: d._id }, { $set: set });
    }
    console.log(`Updated ${plan.length} posts.`);
  }
} finally {
  await client.close();
}

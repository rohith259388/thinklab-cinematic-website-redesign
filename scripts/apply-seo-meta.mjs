#!/usr/bin/env node
/**
 * Sets seoTitle / seoDescription on CMS entries from scripts/seo-meta-proposals.json.
 *
 *   node scripts/apply-seo-meta.mjs           dry run: prints a before/after table, writes nothing
 *   node scripts/apply-seo-meta.mjs --apply   backs up every affected document to
 *                                             cms-backup-seo-meta-<time>.json (gitignored), then writes
 *
 * Only the two fields are changed, on the published version and on an unpublished draft if
 * one exists (so publishing that draft later doesn't bring the old values back). `updated` is
 * left alone so list ordering and sitemap dates don't shift. Reads MONGODB_URI from .env.local.
 * Pages pick the change up on their next background refresh (about a minute).
 */
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const apply = process.argv.includes('--apply');
const proposals = JSON.parse(await readFile(path.join(root, 'scripts/seo-meta-proposals.json'), 'utf8'));

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (!uri) throw new Error('MONGODB_URI is not set (.env.local)');
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
await client.connect();
const col = client.db('thinklab').collection('cms_documents');

const brand = ' | Thinklab Digital Solutions';
const stripBrand = (t) => (t || '').replace(/\s*—\s*(Thinklab|Careers at Thinklab).*$/i, '').trim();
const plan = [];
for (const p of proposals) {
  const [, kind, slug] = p.path.match(/^\/(blog|projects|careers)\/(.+)$/) || [];
  const doc = kind && (await col.findOne({ deleted: false, kind, slug }));
  if (!doc?.published) {
    console.log(`SKIP ${p.path}: no published CMS document`);
    continue;
  }
  const set = {};
  for (const field of ['seoTitle', 'seoDescription']) {
    if (p[field] === undefined) continue;
    set[`published.${field}`] = p[field];
    if (doc.draft) set[`draft.${field}`] = p[field];
  }
  plan.push({ p, doc, set });
}

const rows = plan.map(({ p, doc }) => {
  const pub = doc.published;
  const titleBefore = stripBrand(pub.seoTitle || pub.title) + brand;
  const descBefore = pub.seoDescription || (pub.summary || '').slice(0, 160);
  return [
    p.path,
    p.seoTitle ? `${titleBefore} (${titleBefore.length}) -> ${p.seoTitle + brand} (${(p.seoTitle + brand).length})` : '(title unchanged)',
    p.seoDescription ? `(${descBefore.length}) ${descBefore}\n      -> (${p.seoDescription.length}) ${p.seoDescription}` : '(description unchanged)',
  ];
});
for (const [pathName, t, d] of rows) console.log(`\n${pathName}\n  title: ${t}\n  desc:  ${d}`);
console.log(`\n${plan.length} documents, ${plan.filter((x) => x.doc.draft).length} with an unpublished draft (updated too).`);

if (!apply) {
  console.log('\nDry run: nothing written. Re-run with --apply to write (a backup is taken first).');
} else {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(root, `cms-backup-seo-meta-${stamp}.json`);
  await writeFile(backup, JSON.stringify(plan.map(({ doc }) => doc), null, 1));
  console.log(`\nBackup written: ${path.basename(backup)}`);
  for (const { doc, set } of plan) await col.updateOne({ _id: doc._id }, { $set: set });
  console.log(`Updated ${plan.length} documents.`);
}
await client.close();

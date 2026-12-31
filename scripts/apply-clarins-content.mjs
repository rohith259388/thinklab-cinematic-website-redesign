#!/usr/bin/env node
/**
 * Puts the Clarins case study from src/lib/live-content.json into the CMS database, which is
 * what the live site reads.
 *
 *   node scripts/apply-clarins-content.mjs           dry run: prints a before/after, writes nothing
 *   node scripts/apply-clarins-content.mjs --apply   backs up the document to
 *                                                    cms-backup-clarins-<time>.json, then writes
 *
 * Replaces the text (title, summary, category, tags, body, FAQ and SEO fields) on the published
 * version and on an unpublished draft if one exists. The logo, date and `updated` are left alone,
 * so the list order doesn't shift. Reads MONGODB_URI from .env.local.
 */
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const json = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));

const SLUG = 'clarins-australia-seo-ads';
const entry = (await json('src/lib/live-content.json')).projects.find((p) => p.slug === 'clarins');
const seo = (await json('scripts/seo-meta-proposals.json')).find((p) => p.path === `/projects/${SLUG}`);
const content = {
  title: entry.title,
  summary: entry.summary,
  category: entry.category,
  tags: 'Search Engine Optimisation · Social Media Marketing · Product Photography · Video Production',
  html: entry.html,
  blocks: [],
  seoTitle: seo.seoTitle,
  seoDescription: seo.seoDescription,
};

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (!uri) throw new Error('MONGODB_URI is not set (.env.local)');
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
try {
  await client.connect();
  const col = client.db('thinklab').collection('cms_documents');
  const doc = await col.findOne({ deleted: false, kind: 'projects', slug: SLUG });
  if (!doc?.published) throw new Error(`No published project "${SLUG}" in the database`);

  const versions = doc.draft ? ['published', 'draft'] : ['published'];
  const set = {}, unset = {};
  for (const v of versions) {
    for (const [field, value] of Object.entries(content)) set[`${v}.${field}`] = value;
    unset[`${v}.faq`] = '';
  }

  const short = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v ?? ''); return s.length > 160 ? `${s.slice(0, 160)}… (${s.length})` : s; };
  for (const [field, value] of Object.entries(content)) console.log(`\n${field}\n  before: ${short(doc.published[field])}\n  after:  ${short(value)}`);
  console.log(`\nfaq\n  before: ${doc.published.faq?.items?.length ?? 0} questions\n  after:  removed`);
  console.log(`\nVersions: ${versions.join(', ')}`);

  if (!process.argv.includes('--apply')) {
    console.log('\nDry run: nothing written. Re-run with --apply to write (a backup is taken first).');
  } else {
    const backup = `cms-backup-clarins-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    await writeFile(path.join(root, backup), JSON.stringify(doc, null, 1));
    console.log(`\nBackup written: ${backup}`);
    await col.updateOne({ _id: doc._id }, { $set: set, $unset: unset });
    console.log('Updated.');
  }
} finally {
  await client.close();
}

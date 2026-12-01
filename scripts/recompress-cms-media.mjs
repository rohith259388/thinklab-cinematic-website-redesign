#!/usr/bin/env node
/**
 * Re-encodes existing CMS media (cms_media collection) to WebP, resized to a max
 * dimension — the one-time cleanup for images uploaded before client-side
 * compression existed, or before it existed at all (sharp doesn't run on
 * Cloudflare Workers, so the server-side re-encode silently no-opped there; see
 * src/lib/image-compress.ts).
 *
 * This is a LOCAL script, not an API route: it talks to MongoDB directly and runs
 * sharp on your machine, where it actually works.
 *
 * Usage:
 *   node scripts/recompress-cms-media.mjs                  # dry run (default) — prints what would change
 *   node scripts/recompress-cms-media.mjs --backup out.json # dry run, and write a full backup of cms_media first
 *   node scripts/recompress-cms-media.mjs --backup out.json --apply   # actually re-encode and write back
 *   node scripts/recompress-cms-media.mjs --restore out.json          # undo: write every document in the backup back as-is
 *
 * --apply without --backup is refused: always take a backup first.
 */
import { MongoClient } from 'mongodb';
import sharp from 'sharp';
import dotenv from 'dotenv';
import path from 'node:path';
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(rootDir, '.env.local') });

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (!uri) {
  console.error('\n❌ ERROR: MONGODB_URI is not set in .env.local.\n');
  process.exit(1);
}

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const backupIdx = args.indexOf('--backup');
const backupPath = backupIdx >= 0 ? args[backupIdx + 1] : null;
const restoreIdx = args.indexOf('--restore');
const restorePath = restoreIdx >= 0 ? args[restoreIdx + 1] : null;
const MAX_DIMENSION = 2000;
const QUALITY = 82;

if (apply && !backupPath) {
  console.error('\n❌ ERROR: --apply requires --backup <file> — take a backup before writing.\n');
  process.exit(1);
}

function toBuffer(bytes) {
  if (Buffer.isBuffer(bytes)) return bytes;
  if (bytes?.buffer) return Buffer.from(bytes.buffer);
  return Buffer.from(bytes);
}

async function restore(col, filePath) {
  const docs = JSON.parse(await readFile(filePath, 'utf8'));
  console.log(`\nRestoring ${docs.length} document(s) from ${filePath}...\n`);
  for (const doc of docs) {
    await col.updateOne(
      { id: doc.id },
      { $set: { bytes: toBuffer(doc.bytes), mime: doc.mime } },
    );
    console.log(`  restored ${doc.id}  ${doc.name || '(no name)'}`);
  }
  console.log(`\nDone. ${docs.length} document(s) restored to their backed-up state.\n`);
}

async function main() {
  const client = new MongoClient(uri);
  await client.connect();
  // The app always uses the "thinklab" database explicitly (see getDb() in
  // src/lib/cms/store.ts) — client.db() with no name depends on the URI's path and
  // silently picks the wrong database ("test" or whatever else) when that's absent.
  const db = client.db('thinklab');
  const col = db.collection('cms_media');

  if (restorePath) {
    await restore(col, restorePath);
    await client.close();
    return;
  }

  const docs = await col.find({}).toArray();

  console.log(`\nFound ${docs.length} media document(s).\n`);

  if (backupPath) {
    await writeFile(backupPath, JSON.stringify(docs, null, 2));
    console.log(`Backup written to ${backupPath} (${docs.length} documents).\n`);
  }

  let changed = 0;
  let skipped = 0;
  let failed = 0;
  let savedBytes = 0;

  for (const doc of docs) {
    const original = toBuffer(doc.bytes);

    try {
      const recompressed = await sharp(original, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toBuffer();

      if (recompressed.length >= original.length) {
        console.log(`  skip   ${doc.id}  ${doc.name || '(no name)'} — already smaller as-is (${original.length} bytes)`);
        skipped++;
        continue;
      }

      const savedKb = ((original.length - recompressed.length) / 1024).toFixed(0);
      console.log(
        `  ${apply ? 'write' : 'would write'}  ${doc.id}  ${doc.name || '(no name)'}  ${(original.length / 1024).toFixed(0)}KB -> ${(recompressed.length / 1024).toFixed(0)}KB (saves ${savedKb}KB)`,
      );
      savedBytes += original.length - recompressed.length;
      changed++;

      if (apply) {
        await col.updateOne(
          { id: doc.id },
          { $set: { bytes: recompressed, mime: 'image/webp' } },
        );
      }
    } catch (err) {
      console.error(`  FAILED ${doc.id}  ${doc.name || '(no name)'}: ${err.message}`);
      failed++;
    }
  }

  console.log(
    `\n${apply ? 'Applied' : 'Dry run'}: ${changed} would shrink (${(savedBytes / 1024 / 1024).toFixed(1)}MB saved), ${skipped} already fine, ${failed} failed.\n`,
  );
  if (!apply) console.log('Re-run with --backup <file> --apply to write these changes.\n');

  await client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

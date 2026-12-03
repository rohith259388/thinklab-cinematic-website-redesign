#!/usr/bin/env node
/**
 * Records the pixel size of every image the site can show, in src/lib/image-sizes.json,
 * so pages can give each <img> a width and height (the browser then reserves the space
 * and nothing jumps while images load). src/lib/image-size.ts reads it on the server.
 *
 * Covers files under public/images, and, when MONGODB_URI is set (from .env.local),
 * images uploaded through the CMS (/api/cms-media/<id>). The database is only read.
 *
 * Usage: node scripts/image-sizes.mjs     (re-run after adding images or CMS uploads;
 * an image missing from the list still works, it just renders without width/height)
 */
import sharp from 'sharp';
import path from 'node:path';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const out = path.join(root, 'src/lib/image-sizes.json');

const sizes = {};

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(entry.name)) {
      try {
        const { width, height } = await sharp(full).metadata();
        if (width && height) {
          sizes['/' + path.relative(path.join(root, 'public'), full).split(path.sep).join('/')] = [width, height];
        }
      } catch {
        // not decodable: leave it out
      }
    }
  }
}
await walk(path.join(root, 'public/images'));
const local = Object.keys(sizes).length;

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
let remote = 0;
if (uri) {
  const { MongoClient } = await import('mongodb');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
    const media = client.db('thinklab').collection('cms_media').find({}, { projection: { _id: 0, id: 1, bytes: 1 } });
    for await (const m of media) {
      const bytes = Buffer.isBuffer(m.bytes) ? m.bytes : Buffer.from(m.bytes?.buffer ?? m.bytes);
      try {
        const { width, height } = await sharp(bytes).metadata();
        if (width && height) {
          sizes[`/api/cms-media/${m.id}`] = [width, height];
          remote++;
        }
      } catch {
        // not decodable: leave it out
      }
    }
  } finally {
    await client.close();
  }
} else {
  // Keep CMS entries from the previous run rather than dropping them.
  const previous = JSON.parse(await readFile(out, 'utf8').catch(() => '{}'));
  for (const [k, v] of Object.entries(previous)) if (k.startsWith('/api/cms-media/')) (sizes[k] = v), remote++;
}

const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(out, JSON.stringify(sorted, null, 0).replace(/\],"/g, '],\n"') + '\n');
console.log(`image-sizes.json: ${local} files, ${remote} CMS uploads`);

#!/usr/bin/env node
/**
 * Writes a WebP copy next to every PNG/JPEG in public/images/live (the originals stay,
 * because CMS documents in MongoDB may still reference them), and records which files
 * have one in src/lib/webp-images.json. src/lib/webp.ts reads that list to swap image
 * paths to the .webp version only where the file really exists.
 *
 * The originals are photos stored as palette PNGs (~300 KB each, 29 MB in total);
 * WebP at q80 is ~76% smaller with no visible difference at the sizes they're shown.
 *
 * Usage: node scripts/convert-live-images.mjs     (re-run after adding images)
 */
import sharp from 'sharp';
import path from 'node:path';
import { readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public/images/live');
const manifest = path.join(root, 'src/lib/webp-images.json');

const names = (await readdir(dir)).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
const converted = [];
let before = 0;
let after = 0;

for (const name of names) {
  const src = path.join(dir, name);
  const out = path.join(dir, name.replace(/\.(png|jpe?g)$/i, '.webp'));
  const srcStat = await stat(src);
  const outStat = await stat(out).catch(() => null);
  if (!outStat || outStat.mtimeMs < srcStat.mtimeMs) {
    await sharp(src).webp({ quality: 80, effort: 6 }).toFile(out);
  }
  const outSize = (await stat(out)).size;
  // Keep the original if WebP somehow isn't smaller (e.g. a tiny flat graphic).
  if (outSize < srcStat.size) {
    converted.push(name);
    before += srcStat.size;
    after += outSize;
  } else {
    await unlink(out); // unused — don't ship it
  }
}

await writeFile(manifest, JSON.stringify(converted, null, 2) + '\n');
console.log(
  `${converted.length}/${names.length} images have a smaller WebP: ` +
    `${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB. Wrote ${path.relative(root, manifest)}`,
);

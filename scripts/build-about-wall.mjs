/**
 * Packs the client work shown in the About hero's dome into one picture, so it is one download.
 *   node scripts/build-about-wall.mjs
 * Writes public/images/about/work-wall.webp (and -small for phones) and src/components/about/wallTiles.ts.
 * Only real client work belongs here: their websites, and their own brand marks. No stock photos.
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const IMAGES = 'public/images/';
const TALL = 440, PAD = 16, SHEET = 3600;
const elevex = 'projects/elevex/', shot = 'projects/shots/', live = 'live/';

/** crop: [left, top, width, height] in the file's own pixels. ratio: the tile's width over its height. */
const WIDE = 1.6, PHONE = 0.5;
const screens = [
  ['ELEVEX Rentals', 'elevex-rentals', `${elevex}homepage-desktop.webp`, WIDE, [0, 0, 1424, 890]],
  ['Clarins', 'clarins-australia-seo-ads', `${live}OWXnoWuvE9Jcca1sYi6Aa5xlOhY.webp`, WIDE, [12, 34, 666, 412]],
  ['Impact Grad', 'impactgrad', `${shot}impactgrad-desktop.webp`, WIDE, [0, 0, 1296, 810]],
  ['S & B Legal', 's-b-legal-australia', `${live}2VPWIC6OJpY0iTMCfGe8Yb02TKo.webp`, WIDE, [26, 40, 664, 415]],
  ['ELEVEX Rentals', 'elevex-rentals', `${elevex}homepage-phone.webp`, PHONE, [0, 0, 780, 1560]],
  ['All Aces', 'all-aces-australia', `${live}hdmpAntru6iHPZwXU4E9QRU.webp`, WIDE, [26, 52, 872, 545]],
  ['ELEVEX Rentals', 'elevex-rentals', `${elevex}equipment-page.webp`, WIDE, [0, 0, 1424, 890]],
  ['Impact Grad', 'impactgrad', `${shot}impactgrad-mobile.webp`, PHONE, [0, 0, 390, 780]],
  ['Amigo AI', 'amigo-ai', `${live}amigo-ai-banner.webp`, WIDE, null],
  ['ELEVEX Rentals', 'elevex-rentals', `${elevex}equipment-on-site.webp`, 4 / 3, null],
  ['Impact Grad', 'impactgrad', `${shot}impactgrad-desktop.webp`, WIDE, [86, 810, 1268, 792]],
  ['ELEVEX Rentals', 'elevex-rentals', `${elevex}industry-page.webp`, WIDE, [0, 0, 1424, 890]],
];
/** A brand mark on its own colour; `wide` is the share of the tile it takes up. */
const brands = [
  ['Sandhatri Group', 'sandhatri-amaraone', `${live}U8TxeZoK2dz6XPFZt989GYdnX4.webp`, null],
  ['Ray White', 'ray-white', 'clients/ray-white.webp', '#fde633', 0.8],
  ['Forge Arc', 'forge-arc-shopify-website-development', `${live}rnydTu9E5y37pKM8sMn5pdM4ySM.webp`, null],
  ['Geeta Home Appliances', 'geeta-home-appliances', 'clients/geeta-home-appliances.webp', '#ffffff', 0.62],
  ['Udyaan Projects', 'udyaan-projects', `${live}LjBwsfsr7IQVM8biK2ru2IJVU.webp`, null],
  ['Bliss Valley', 'bliss-valley', 'clients/bliss-valley.webp', '#ffffff', 0.74],
  ['UrbanFit Gym', 'urbanfit-gym', `${live}RseAzojxEJ7rH44kuxsmN1WoOgU.webp`, null],
  ['Reform Studios', 'reform-studios', 'clients/reform-studios.webp', '#ffffff', 0.7],
  ['Avocado & Brownies', 'avocado-brownies', 'clients/avocado-brownies.webp', '#000000', 0.82],
];

const tiles = [];
for (const [name, slug, file, ratio, crop] of screens) {
  const w = Math.round(TALL * ratio);
  let image = sharp(IMAGES + file);
  if (crop) image = image.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
  tiles.push({ name, slug, w, screen: true, data: await image.resize(w, TALL, { fit: 'cover', position: crop ? 'top' : 'centre' }).flatten({ background: '#fff' }).png().toBuffer() });
}
for (const [name, slug, file, back, wide] of brands) {
  const data = back
    ? await sharp({ create: { width: TALL, height: TALL, channels: 3, background: back } })
      .composite([{ input: await sharp(IMAGES + file).resize({ width: Math.round(TALL * wide) }).png().toBuffer() }]).png().toBuffer()
    : await sharp(IMAGES + file).resize(TALL, TALL, { fit: 'cover' }).png().toBuffer();
  tiles.push({ name, slug, w: TALL, screen: false, data });
}

// Shelves of equal height. Each tile's edge pixels run on into its margin, so none shows its neighbour's colour when small.
let x = 0, y = 0, width = 0;
const layers = [];
for (const t of tiles) {
  if (x + t.w + PAD * 2 > SHEET) { x = 0; y += TALL + PAD * 2; }
  Object.assign(t, { x: x + PAD, y: y + PAD });
  layers.push({ input: await sharp(t.data).extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: 'copy' }).png().toBuffer(), left: x, top: y });
  x += t.w + PAD * 2;
  width = Math.max(width, x);
}
const height = y + TALL + PAD * 2;
const sheet = await sharp({ create: { width, height, channels: 3, background: '#fff' } }).composite(layers).png().toBuffer();
await mkdir(`${IMAGES}about`, { recursive: true });
const big = await sharp(sheet).webp({ quality: 78, smartSubsample: true }).toFile(`${IMAGES}about/work-wall.webp`);
const small = await sharp(sheet).resize({ width: Math.round(width * 0.6) }).webp({ quality: 74 }).toFile(`${IMAGES}about/work-wall-small.webp`);

const n = (v) => +v.toFixed(5);
const row = (t) => `  { name: ${JSON.stringify(t.name)}, slug: ${JSON.stringify(t.slug)}, ratio: ${n(t.w / TALL)}, uv: [${n(t.x / width)}, ${n(1 - (t.y + TALL) / height)}, ${n((t.x + t.w) / width)}, ${n(1 - t.y / height)}] },`;
await writeFile('src/components/about/wallTiles.ts', `// Written by scripts/build-about-wall.mjs: change the list there.
export type Tile = {
  name: string;
  /** The project's page, where there is one. */
  slug: string;
  ratio: number;
  /** Its place in the picture: left, bottom, right, top. */
  uv: [number, number, number, number];
};

/** Clients' websites and covers. */
export const SCREENS: Tile[] = [
${tiles.filter((t) => t.screen).map(row).join('\n')}
];

/** Clients' brand marks. */
export const BRANDS: Tile[] = [
${tiles.filter((t) => !t.screen).map(row).join('\n')}
];
`);
console.log(`${tiles.length} tiles, ${width}x${height}, ${Math.round(big.size / 1024)} KB, small ${Math.round(small.size / 1024)} KB`);

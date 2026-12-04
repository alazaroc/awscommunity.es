// Sizes the seasonal artwork for the screens that really show it, then writes config/theme-assets.json so the
// markup can declare width/height and a srcset.
//
//   node scripts/optimize-theme-assets.mjs
//
// Two kinds of work, both idempotent:
//  - MASTER_WIDTHS: downscale a file in place when it is larger than any screen needs (CSS size x 3 DPR).
//  - VARIANT_WIDTHS: add `<name>-<width>w.avif` smaller copies for low-density screens, derived from the master.
// Sizing basis: the rendered size of every asset at 1440 and 1920 px wide, at 1x/2x, and on a 390 px phone at 3x.

import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');
const THEME_FOLDERS = ['autumn', 'christmas', 'community', 'halloween', 'spring', 'summer', 'winter'];
const AVIF_OPTIONS = { quality: 60, effort: 6 };
/** A smaller copy is kept only when it weighs at most this share of its master. */
const MAX_VARIANT_RATIO = 0.8;

/** Files whose master is larger than any screen needs: [path under public/, max width]. */
const MASTER_WIDTHS = {
  'summer/divider.avif': 700,
  'autumn/divider.avif': 1050,
  'winter/drift-divider.avif': 1250,
  'summer/sun.avif': 240,
  'christmas/moon.avif': 320,
  'halloween/broom.avif': 420,
};

/** Smaller copies served to low-density screens: [path under public/, widths]. Full-width landscapes are not listed:
 *  at 1280 px they weigh the same as the master, so a copy would only add a request. */
const VARIANT_WIDTHS = {
  'community/autumn.avif': [640],
  'community/christmas.avif': [640],
  'community/kiroween.avif': [640],
  'community/summer.avif': [640],
  'community/winter.avif': [640],
  'community/spring.avif': [640],
  'autumn/fox.avif': [240],
  'autumn/sign.avif': [240],
  'christmas/sign.avif': [240],
  'halloween/ghost.avif': [240],
  'halloween/tombstone.avif': [240],
  'summer/flamingo.avif': [240],
  'summer/umbrella.avif': [240],
  'spring/stork.avif': [240],
  'spring/sign.avif': [240],
  'winter/snowman.avif': [240],
  'winter/sign.avif': [240],
  'halloween/moon.avif': [256],
  'christmas/moon.avif': [160],
  'christmas/sleigh.avif': [350],
  'autumn/divider.avif': [525],
  'summer/divider.avif': [350],
  'winter/drift-divider.avif': [625],
  'halloween/vine-divider.avif': [830],
  'christmas/garland.avif': [600],
};

const isVariant = (name) => /-\d+w\.avif$/.test(name);
const variantName = (path, width) => path.replace(/\.avif$/, `-${width}w.avif`);

async function resize(path, width) {
  const input = await readFile(join(publicDir, path));
  const buffer = await sharp(input).resize({ width, withoutEnlargement: true }).avif(AVIF_OPTIONS).toBuffer();
  return buffer;
}

async function widthOf(path) {
  return (await sharp(join(publicDir, path)).metadata()).width;
}

for (const [path, width] of Object.entries(MASTER_WIDTHS)) {
  if ((await widthOf(path)) <= width) continue;
  await writeFile(join(publicDir, path), await resize(path, width));
  console.log(`master  ${path} -> ${width}px`);
}

for (const [path, widths] of Object.entries(VARIANT_WIDTHS)) {
  const master = await widthOf(path);
  for (const width of widths) {
    if (width >= master) continue;
    const file = join(publicDir, variantName(path, width));
    const buffer = await resize(path, width);
    // A copy that is not clearly lighter (busy artwork compresses no better when smaller) is not worth a request.
    if (buffer.length > (await stat(join(publicDir, path))).size * MAX_VARIANT_RATIO) {
      await rm(file, { force: true });
      console.log(`skipped ${variantName(path, width)}: ${buffer.length} B is not lighter enough than the master`);
      continue;
    }
    await writeFile(file, buffer);
    console.log(`variant ${variantName(path, width)}`);
  }
}

// Manifest: master size and the variant widths found on disk, so markup never hard-codes either.
const manifest = {};
for (const folder of THEME_FOLDERS) {
  const names = (await readdir(join(publicDir, folder))).filter((name) => name.endsWith('.avif')).sort();
  for (const name of names.filter((file) => !isVariant(file))) {
    const path = `${folder}/${name}`;
    const { width, height } = await sharp(join(publicDir, path)).metadata();
    const variants = names
      .map((file) => file.match(new RegExp(`^${name.replace('.avif', '')}-(\\d+)w\\.avif$`))?.[1])
      .filter(Boolean)
      .map(Number)
      .sort((a, b) => a - b);
    manifest[path] = variants.length ? { width, height, variants } : { width, height };
  }
}
await writeFile(join(root, 'config/theme-assets.json'), `${JSON.stringify(manifest, null, 2)}\n`);
const total = (await Promise.all(Object.keys(manifest).map((path) => stat(join(publicDir, path))))).reduce((sum, file) => sum + file.size, 0);
console.log(`manifest: ${Object.keys(manifest).length} assets, masters ${(total / 1024).toFixed(0)} KB`);

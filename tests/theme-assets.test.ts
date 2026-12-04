import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { THEME_PRELOADS, themeAssetInfo, themePreloadLinks, themeSrcset } from '../src/lib/theme-assets';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');

/** Image weight allowed per theme folder (they load lazily, only while the theme is active). */
const MAX_THEME_BYTES = 400_000;
const MAX_CHRISTMAS_BYTES = 350_000;
const MAX_WINTER_BYTES = 250_000;
const MAX_SEASON_BYTES = 250_000;

/** Files a component draws with <ThemeImage path="folder/file.avif">. */
function referencedAssets(component: string, folder: string): string[] {
  return [...read(component).matchAll(new RegExp(`path="${folder}/([^"]+\\.avif)"`, 'g'))].map((match) => match[1]);
}

function folderBytes(folder: string): number {
  const dir = resolve(root, 'public', folder);
  return readdirSync(dir).reduce((total, name) => total + statSync(resolve(dir, name)).size, 0);
}

describe('seasonal theme assets', () => {
  const cases = [
    { folder: 'halloween', components: ['src/components/HalloweenAtmosphere.astro', 'src/components/ThemeDivider.astro'] },
    { folder: 'christmas', components: ['src/components/ChristmasAtmosphere.astro', 'src/components/ThemeDivider.astro'] },
    { folder: 'autumn', components: ['src/components/SeasonalAtmosphere.astro', 'src/components/ThemeDivider.astro'] },
    { folder: 'summer', components: ['src/components/SeasonalAtmosphere.astro', 'src/components/ThemeDivider.astro'] },
    { folder: 'winter', components: ['src/components/WinterAtmosphere.astro', 'src/components/ThemeDivider.astro'] },
  ];

  for (const { folder, components } of cases) {
    it(`${folder}: every referenced image exists in public/${folder}`, () => {
      const assets = components.flatMap((component) => referencedAssets(component, folder));
      expect(assets.length).toBeGreaterThan(0);
      for (const file of assets) {
        expect(existsSync(resolve(root, 'public', folder, file)), `${folder}/${file}`).toBe(true);
      }
    });
  }

  it('keeps every theme folder within its image budget', () => {
    expect(folderBytes('halloween')).toBeLessThanOrEqual(MAX_THEME_BYTES);
    expect(folderBytes('christmas')).toBeLessThanOrEqual(MAX_CHRISTMAS_BYTES);
    expect(folderBytes('winter')).toBeLessThanOrEqual(MAX_WINTER_BYTES);
    expect(folderBytes('autumn')).toBeLessThanOrEqual(MAX_SEASON_BYTES);
    expect(folderBytes('summer')).toBeLessThanOrEqual(MAX_SEASON_BYTES);
  });

  it('never loads a theme image eagerly: assets use data-theme-src and declare their theme', () => {
    const components = ['HalloweenAtmosphere', 'ChristmasAtmosphere', 'WinterAtmosphere', 'SeasonalAtmosphere', 'ThemeDivider', 'ThemeCommunity'];
    // Every seasonal image goes through <ThemeImage>, the only place that writes the <img>.
    for (const component of components) expect(read(`src/components/${component}.astro`), component).not.toMatch(/<img\b/);
    const [image] = [...read('src/components/ThemeImage.astro').matchAll(/<img\b[\s\S]*?\/>/g)].map((match) => match[0]);
    expect(image).toMatch(/data-theme-src=/);
    expect(image).toMatch(/data-theme-for=/);
    expect(image).toMatch(/data-theme-srcset=/);
    expect(image).not.toMatch(/\ssrc=/);
    expect(image).not.toMatch(/\ssrcset=/);
  });

  it('ships one community illustration per seasonal theme within budget', () => {
    const files = [...read('src/components/ThemeCommunity.astro').matchAll(/path="community\/([^"]+\.avif)"/g)].map((match) => match[1]);
    expect(files).toHaveLength(6);
    for (const file of files) {
      expect(statSync(resolve(root, 'public/community', file)).size, file).toBeLessThanOrEqual(80_000);
    }
  });
});

describe('theme asset manifest', () => {
  const manifest = JSON.parse(read('config/theme-assets.json')) as Record<string, { width: number; height: number; variants?: number[] }>;
  const THEME_FOLDERS = ['autumn', 'christmas', 'community', 'halloween', 'spring', 'summer', 'winter'];
  const isVariant = (name: string) => /-\d+w\.avif$/.test(name);

  it('lists every master image and every smaller copy exists on disk', () => {
    for (const folder of THEME_FOLDERS) {
      const masters = readdirSync(resolve(root, 'public', folder)).filter((name) => name.endsWith('.avif') && !isVariant(name));
      for (const name of masters) expect(manifest[`${folder}/${name}`], `${folder}/${name}`).toBeDefined();
    }
    for (const [path, { width, variants = [] }] of Object.entries(manifest)) {
      for (const variant of variants) {
        expect(variant, path).toBeLessThan(width);
        expect(existsSync(resolve(root, 'public', path.replace(/\.avif$/, `-${variant}w.avif`))), `${path} ${variant}w`).toBe(true);
      }
    }
  });

  it('serves each smaller copy at its declared width and lighter than the master', () => {
    for (const [path, { variants = [] }] of Object.entries(manifest)) {
      for (const variant of variants) {
        const copy = statSync(resolve(root, 'public', path.replace(/\.avif$/, `-${variant}w.avif`))).size;
        expect(copy, `${path} ${variant}w`).toBeLessThan(statSync(resolve(root, 'public', path)).size);
      }
    }
  });
});

describe('theme srcset and preloads', () => {
  it('builds a srcset from the smaller copies and the master', () => {
    const srcset = themeSrcset('halloween/moon.avif', '/');
    expect(srcset).toMatch(/^\/halloween\/moon-\d+w\.avif \d+w, \/halloween\/moon\.avif \d+w$/);
    expect(themeSrcset('summer/sun.avif')).toBeUndefined();
  });

  it('honours a base path', () => {
    expect(themeSrcset('halloween/moon.avif', '/site/')).toContain('/site/halloween/moon.avif');
  });

  it('rejects an asset that is not in the manifest', () => {
    expect(() => themeAssetInfo('halloween/missing.avif')).toThrow(/Unknown theme asset/);
  });

  it('preloads only known assets, with the sizes of the image that will actually be drawn', () => {
    for (const [theme, entries] of Object.entries(THEME_PRELOADS)) {
      for (const { path, sizes } of entries) {
        const hasCopies = Boolean(themeAssetInfo(path).variants?.length);
        expect(Boolean(sizes), `${theme}: ${path}`).toBe(hasCopies);
      }
    }
  });

  it('writes the preload links that the head script injects', () => {
    const halloween = themePreloadLinks('/').halloween;
    expect(halloween.length).toBeGreaterThan(0);
    for (const link of halloween) expect(link.href).toMatch(/^\/halloween\/.+\.avif$/);
    expect(halloween.find((link) => link.href.endsWith('tombstone.avif'))?.media).toBe('(min-width: 1400px)');
  });
});

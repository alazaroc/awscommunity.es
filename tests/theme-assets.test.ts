import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');

/** Image weight allowed per theme folder (they load lazily, only while the theme is active). */
const MAX_THEME_BYTES = 400_000;
const MAX_CHRISTMAS_BYTES = 350_000;
const MAX_WINTER_BYTES = 250_000;
const MAX_SEASON_BYTES = 250_000;

function referencedAssets(component: string, folder: string): string[] {
  const source = read(component);
  const oneArg = [...source.matchAll(/asset\('([^']+\.avif)'\)/g)].map((match) => match[1]);
  const twoArgs = [...source.matchAll(new RegExp(`asset\\('${folder}', '([^']+\\.avif)'\\)`, 'g'))].map((match) => match[1]);
  return [...oneArg, ...twoArgs];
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
    for (const component of ['src/components/HalloweenAtmosphere.astro', 'src/components/ChristmasAtmosphere.astro', 'src/components/WinterAtmosphere.astro', 'src/components/SeasonalAtmosphere.astro', 'src/components/ThemeDivider.astro', 'src/components/ThemeCommunity.astro']) {
      const images = [...read(component).matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
      for (const image of images) {
        expect(image, component).toMatch(/data-theme-src=/);
        expect(image, component).toMatch(/data-theme-for="[a-z -]+"/);
        expect(image, component).not.toMatch(/\ssrc=/);
      }
    }
  });

  it('ships one community illustration per seasonal theme within budget', () => {
    const files = [...read('src/components/ThemeCommunity.astro').matchAll(/asset\('([^']+\.avif)'\)/g)].map((match) => match[1]);
    expect(files).toHaveLength(5);
    for (const file of files) {
      expect(statSync(resolve(root, 'public/community', file)).size, file).toBeLessThanOrEqual(80_000);
    }
  });
});

// Dimensions and responsive candidates of the seasonal artwork. config/theme-assets.json is written by
// scripts/optimize-theme-assets.mjs, so the markup never hard-codes an image size or a variant.

import manifest from '../../config/theme-assets.json';

export interface ThemeAssetInfo {
  width: number;
  height: number;
  /** Widths of the smaller `<name>-<width>w.avif` copies, ascending. */
  variants?: number[];
}

const assets = manifest as Record<string, ThemeAssetInfo>;

const normalize = (path: string) => path.replace(/^\/+/, '');
const withBase = (base: string, path: string) => `${base}/${path}`.replace(/\/{2,}/g, '/');

/** Manifest entry for `folder/file.avif`; throws so a typo fails the build instead of shipping a broken image. */
export function themeAssetInfo(path: string): ThemeAssetInfo {
  const info = assets[normalize(path)];
  if (!info) throw new Error(`Unknown theme asset: ${path}. Run scripts/optimize-theme-assets.mjs.`);
  return info;
}

/** `srcset` listing each smaller copy and the master, or undefined when the asset has a single size. */
export function themeSrcset(path: string, base = '/'): string | undefined {
  const { width, variants } = themeAssetInfo(path);
  if (!variants?.length) return undefined;
  const clean = normalize(path);
  return [
    ...variants.map((variant) => `${withBase(base, clean.replace(/\.avif$/, `-${variant}w.avif`))} ${variant}w`),
    `${withBase(base, clean)} ${width}w`,
  ].join(', ');
}

/** `sizes` shared by the markup and the head preloads: a preload that disagrees with its <img> downloads the file twice. */
export const THEME_IMAGE_SIZES = {
  /** Mascots and signs in the bottom corners (shown from 1400 px, never wider than 240 px). */
  corner: '240px',
  halloweenMoon: '(max-width: 768px) 110px, 250px',
  christmasMoon: '(max-width: 768px) 110px, 160px',
} as const;

export interface ThemePreload {
  path: string;
  sizes?: string;
  /** Only worth fetching when the image is shown; corner props are hidden below 1400 px. */
  media?: string;
}

const CORNERS_ONLY = '(min-width: 1400px)';
const corner = (path: string): ThemePreload => ({ path, sizes: THEME_IMAGE_SIZES.corner, media: CORNERS_ONLY });

/** What each theme paints in the first screen. Anything not listed (dividers, illustration) loads lazily as it nears the viewport. */
export const THEME_PRELOADS: Record<string, ThemePreload[]> = {
  halloween: [
    { path: 'halloween/landscape.avif' },
    { path: 'halloween/moon.avif', sizes: THEME_IMAGE_SIZES.halloweenMoon },
    corner('halloween/tombstone.avif'),
    corner('halloween/ghost.avif'),
  ],
  christmas: [
    { path: 'christmas/village.avif' },
    { path: 'christmas/moon.avif', sizes: THEME_IMAGE_SIZES.christmasMoon },
    corner('christmas/sign.avif'),
    { path: 'christmas/elf.avif', media: CORNERS_ONLY },
  ],
  winter: [
    { path: 'winter/landscape.avif' },
    corner('winter/snowman.avif'),
    corner('winter/sign.avif'),
  ],
  autumn: [
    { path: 'autumn/landscape.avif' },
    corner('autumn/fox.avif'),
    corner('autumn/sign.avif'),
  ],
  summer: [
    { path: 'summer/landscape.avif' },
    { path: 'summer/sun.avif' },
    corner('summer/flamingo.avif'),
    corner('summer/umbrella.avif'),
  ],
};

export interface PreloadLink { href: string; imagesrcset?: string; imagesizes?: string; media?: string }

/** The <link rel="preload"> attributes of each theme, ready to be serialized into the head script. */
export function themePreloadLinks(base = '/'): Record<string, PreloadLink[]> {
  return Object.fromEntries(Object.entries(THEME_PRELOADS).map(([theme, entries]) => [
    theme,
    entries.map(({ path, sizes, media }) => {
      const srcset = themeSrcset(path, base);
      return {
        href: withBase(base, normalize(path)),
        ...(srcset ? { imagesrcset: srcset, imagesizes: sizes } : {}),
        ...(media ? { media } : {}),
      };
    }),
  ]));
}

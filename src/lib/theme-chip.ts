// Pure data and helpers for the header theme chip. No DOM: the client script in
// ThemeChip.astro receives the results as serialized data attributes.

import { getThemeDefinition, THEMES, type ThemeName } from '../../config/themes';
import { localeTag, type Locale, type TranslationKey } from './i18n';

/**
 * Sort key: the window's start (MM-DD) in the calendar year, from January. Windows that wrap
 * the year end (christmas, 12-08 to 01-06) sort by their start, so they come last; winter
 * starts on 01-07 so that it does not overlap christmas.
 */
const FIXED_THEMES_IN_CALENDAR_ORDER = THEMES
  .filter((theme): theme is typeof theme & { window: NonNullable<typeof theme.window> } => theme.windowKind === 'fixed' && !!theme.window)
  .sort((a, b) => a.window.start.localeCompare(b.window.start))
  .map((theme) => theme.name);

/**
 * Manual choices offered by the menu: 'auto' (follows the date), then the fixed-window
 * themes in calendar order, derived from config/themes.ts. The dynamic community-day theme is not listed.
 */
export const THEME_CHOICES = ['auto', ...FIXED_THEMES_IN_CALENDAR_ORDER] as ['auto', ...ThemeName[]];
export type ThemeChoice = 'auto' | ThemeName;

const DAYS_PER_YEAR = 365;
const MS_PER_DAY = 86_400_000;
const dayOfYear = (month: number, day: number) => Date.UTC(2001, month - 1, day) / MS_PER_DAY;

/**
 * Menu order seen by the visitor: 'auto', the theme running today, then the others by how soon
 * their window starts (the next one first). `current` is the theme auto mode resolves to today.
 */
export function themeChoicesFromToday(today: Date, current: string): ThemeChoice[] {
  const todayIndex = dayOfYear(today.getMonth() + 1, today.getDate());
  const daysUntilStart = (name: ThemeName) => {
    const [month, day] = getThemeDefinition(name)!.window!.start.split('-').map(Number);
    return (dayOfYear(month, day) - todayIndex + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  };
  const themes = FIXED_THEMES_IN_CALENDAR_ORDER.filter((name) => name !== current);
  themes.sort((a, b) => daysUntilStart(a) - daysUntilStart(b));
  const first = FIXED_THEMES_IN_CALENDAR_ORDER.includes(current as ThemeName) ? [current as ThemeName] : [];
  return ['auto', ...first, ...themes];
}

const THEME_ICONS: Record<ThemeName | 'auto', string> = {
  auto: '📅',
  default: '🎨',
  halloween: '🎃',
  christmas: '🎄',
  winter: '❄️',
  autumn: '🍂',
  spring: '🌸',
  summer: '☀️',
  'community-day': '🎤',
};

const THEME_LABEL_KEYS: Record<ThemeName | 'auto', TranslationKey> = {
  auto: 'themeAuto',
  default: 'themeLabel',
  halloween: 'themeHalloween',
  christmas: 'themeChristmas',
  winter: 'themeWinter',
  autumn: 'themeAutumn',
  spring: 'themeSpring',
  summer: 'themeSummer',
  'community-day': 'navCommunityDay',
};

export const THEME_HINT_STORAGE_KEY = 'theme-hint-seen';
export const THEME_HINT_DURATION_MS = 8000;

export const themeIcon = (theme: ThemeName | 'auto'): string => THEME_ICONS[theme];
export const themeLabelKey = (theme: ThemeName | 'auto'): TranslationKey => THEME_LABEL_KEYS[theme];

/** "22 sept - 7 dic" for a fixed window, from config/themes.ts; null when the theme has none. */
export function formatThemeWindow(theme: ThemeName, locale: Locale): string | null {
  const window = getThemeDefinition(theme)?.window;
  if (!window) return null;
  const format = new Intl.DateTimeFormat(localeTag(locale), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const render = (monthDay: string) => {
    const [month, day] = monthDay.split('-').map(Number);
    return format.format(new Date(Date.UTC(2001, month - 1, day)));
  };
  return `${render(window.start)} - ${render(window.end)}`;
}

/**
 * True only the first time it is called for a given storage: the flag is written at once,
 * so the hint never comes back even if the visitor does not dismiss it. Without usable
 * storage the hint is skipped rather than repeated on every page.
 * `forced` (the ?hint=1 URL parameter) shows it regardless and leaves the flag untouched.
 */
export function shouldShowThemeHint(storage: Pick<Storage, 'getItem' | 'setItem'> | null, forced = false): boolean {
  if (forced) return true;
  try {
    if (!storage || storage.getItem(THEME_HINT_STORAGE_KEY)) return false;
    storage.setItem(THEME_HINT_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

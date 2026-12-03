import { describe, expect, it } from 'vitest';
import { THEMES } from '../config/themes';
import { t } from '../src/lib/i18n';
import { formatThemeWindow, shouldShowThemeHint, themeIcon, themeLabelKey, themeChoicesFromToday, THEME_CHOICES, THEME_HINT_STORAGE_KEY } from '../src/lib/theme-chip';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => { data[key] = value; },
  };
}

describe('theme chip names and icons', () => {
  it('has an icon and a translated name for every theme and for automatic mode', () => {
    for (const name of [...THEMES.map((theme) => theme.name), 'auto' as const]) {
      expect(themeIcon(name)).not.toBe('');
      expect(t('es', themeLabelKey(name))).not.toBe('');
      expect(t('en', themeLabelKey(name))).not.toBe('');
    }
  });

  it('names the themes per language and falls back to a neutral "Theme" for the default', () => {
    expect(t('en', themeLabelKey('halloween'))).toBe('Kiroween');
    expect(t('es', themeLabelKey('christmas'))).toBe('Navidad');
    expect(themeIcon('halloween')).toBe('🎃');
    expect(t('es', themeLabelKey('default'))).toBe('Tema');
    expect(t('en', themeLabelKey('default'))).toBe('Theme');
  });

  it('offers automatic plus the six themed modes in calendar order of their windows', () => {
    // Fails if a window in config/themes.ts moves enough to change the order.
    expect([...THEME_CHOICES]).toEqual(['auto', 'winter', 'spring', 'summer', 'autumn', 'halloween', 'christmas']);
  });

  it('puts the running theme first and then the next ones to start', () => {
    expect(themeChoicesFromToday(new Date(2026, 10, 30), 'autumn')).toEqual(['auto', 'autumn', 'christmas', 'winter', 'spring', 'summer', 'halloween']);
    expect(themeChoicesFromToday(new Date(2026, 11, 20), 'christmas')).toEqual(['auto', 'christmas', 'winter', 'spring', 'summer', 'autumn', 'halloween']);
    expect(themeChoicesFromToday(new Date(2026, 0, 3), 'christmas')[1]).toBe('christmas');
  });

  it('does not list the dynamic community-day theme', () => {
    expect(THEME_CHOICES).not.toContain('community-day');
  });
});

describe('formatThemeWindow', () => {
  it('formats the window from config/themes.ts per language', () => {
    expect(formatThemeWindow('autumn', 'en')).toMatch(/^22 Sep\w* - 7 Dec$/);
    expect(formatThemeWindow('autumn', 'es')).toMatch(/^22 sep\w* - 7 dic$/);
  });

  it('handles windows that wrap the year end', () => {
    expect(formatThemeWindow('christmas', 'en')).toBe('8 Dec - 6 Jan');
  });

  it('returns null for themes without a fixed window', () => {
    expect(formatThemeWindow('default', 'es')).toBeNull();
    expect(formatThemeWindow('community-day', 'es')).toBeNull();
  });
});

describe('shouldShowThemeHint', () => {
  it('shows once and never again', () => {
    const storage = memoryStorage();
    expect(shouldShowThemeHint(storage)).toBe(true);
    expect(storage.getItem(THEME_HINT_STORAGE_KEY)).toBe('1');
    expect(shouldShowThemeHint(storage)).toBe(false);
  });

  it('shows again when forced with ?hint=1, without touching the flag', () => {
    const storage = memoryStorage({ [THEME_HINT_STORAGE_KEY]: '1' });
    expect(shouldShowThemeHint(storage, true)).toBe(true);
    expect(shouldShowThemeHint(null, true)).toBe(true);
    expect(shouldShowThemeHint(storage)).toBe(false);
  });

  it('stays hidden when storage is missing or throws', () => {
    expect(shouldShowThemeHint(null)).toBe(false);
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(shouldShowThemeHint(broken)).toBe(false);
  });
});

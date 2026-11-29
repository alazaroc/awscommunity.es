import { describe, expect, it } from 'vitest';
import { normalizeOverride, parseRemoteOverride, resolveTheme, themeForDate } from '../src/lib/theme';

// Helper: a Date whose Europe/Madrid calendar day is (y, m, d) at noon, to avoid
// DST/edge-of-day ambiguity in the tests.
const madrid = (y: number, m: number, d: number) => new Date(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00:00+01:00`);

describe('normalizeOverride', () => {
  it('accepts Halloween and its legacy internal alias without exposing the alias', () => {
    expect(normalizeOverride('halloween')).toBe('halloween');
    expect(normalizeOverride('kiroween')).toBe('halloween');
  });

  it('is case- and whitespace-insensitive', () => {
    expect(normalizeOverride('  KIROWEEN ')).toBe('halloween');
    expect(normalizeOverride('Summer')).toBe('summer');
  });

  it('returns null for junk, empty, or unknown values', () => {
    expect(normalizeOverride('')).toBeNull();
    expect(normalizeOverride(null)).toBeNull();
    expect(normalizeOverride(undefined)).toBeNull();
    expect(normalizeOverride('spooky')).toBeNull();
    expect(normalizeOverride('kiro')).toBeNull();
  });

  it('accepts every valid canonical theme', () => {
    for (const name of ['default', 'winter', 'summer', 'autumn', 'halloween', 'christmas', 'community-day']) {
      expect(normalizeOverride(name)).toBe(name);
    }
  });
});

describe('themeForDate (Europe/Madrid)', () => {
  it('returns default outside any window', () => {
    expect(themeForDate(madrid(2026, 4, 10))).toBe('default');
  });

  it('autumn fills the gap between halloween and christmas', () => {
    expect(themeForDate(madrid(2026, 11, 3))).toBe('autumn');
    expect(themeForDate(madrid(2026, 11, 20))).toBe('autumn');
    expect(themeForDate(madrid(2026, 11, 27))).toBe('autumn');
  });

  it('applies halloween inside its window including boundaries', () => {
    expect(themeForDate(madrid(2026, 10, 18))).toBe('halloween');
    expect(themeForDate(madrid(2026, 10, 31))).toBe('halloween');
    expect(themeForDate(madrid(2026, 11, 2))).toBe('halloween');
  });

  it('autumn applies the day before halloween starts', () => {
    expect(themeForDate(madrid(2026, 10, 17))).toBe('autumn');
  });

  it('christmas overrides winter during the festive overlap', () => {
    expect(themeForDate(madrid(2026, 12, 21))).toBe('christmas');
    expect(themeForDate(madrid(2027, 1, 6))).toBe('christmas');
  });

  it('winter covers the quiet season around christmas', () => {
    expect(themeForDate(madrid(2027, 1, 7))).toBe('winter');
    expect(themeForDate(madrid(2027, 3, 19))).toBe('winter');
    expect(themeForDate(madrid(2027, 3, 20))).toBe('default');
  });


  it('autumn runs until the day before christmas so no date is left without a theme', () => {
    expect(themeForDate(madrid(2026, 11, 28))).toBe('autumn');
    expect(themeForDate(madrid(2026, 12, 7))).toBe('autumn');
    expect(themeForDate(madrid(2026, 12, 8))).toBe('christmas');
  });

  it('uses the neutral theme outside curated seasonal windows', () => {
    expect(themeForDate(madrid(2026, 12, 20))).toBe('christmas');
    expect(themeForDate(madrid(2027, 3, 19))).toBe('winter');
    expect(themeForDate(madrid(2027, 3, 20))).toBe('default');
  });

  it('community-day dynamic window wins when a date is present', () => {
    const eventDate = '2026-05-15T09:00:00+02:00';
    // Within -10/+2 of May 15 -> community-day (priority 70 beats the neutral theme).
    expect(themeForDate(madrid(2026, 5, 10), eventDate)).toBe('community-day');
    expect(themeForDate(madrid(2026, 5, 15), eventDate)).toBe('community-day');
    expect(themeForDate(madrid(2026, 5, 17), eventDate)).toBe('community-day');
    // Outside the window -> falls back to the neutral theme.
    expect(themeForDate(madrid(2026, 5, 1), eventDate)).toBe('default');
    expect(themeForDate(madrid(2026, 5, 18), eventDate)).toBe('default');
  });

  it('community-day stays inactive when no date (preparing)', () => {
    expect(themeForDate(madrid(2026, 5, 15), null)).toBe('default');
    expect(themeForDate(madrid(2026, 5, 15), undefined)).toBe('default');
  });

  it('community-day outranks other themes on overlap (priority 70)', () => {
    // An edition on 2026-11-30 overlaps autumn (09-22..12-07). community-day wins.
    const eventDate = '2026-11-30T09:00:00+01:00';
    expect(themeForDate(madrid(2026, 11, 30), eventDate)).toBe('community-day');
    // One day past the +2 margin -> back to autumn.
    expect(themeForDate(madrid(2026, 12, 3), eventDate)).toBe('autumn');
  });
});

describe('resolveTheme precedence', () => {
  it('override beats date', () => {
    expect(resolveTheme({ now: madrid(2026, 7, 1), override: 'halloween' })).toBe('halloween');
  });

  it('invalid override is ignored and falls back to date', () => {
    expect(resolveTheme({ now: madrid(2026, 7, 1), override: 'nonsense' })).toBe('summer');
  });

  it('remote is used only when no valid override (future hook; null today)', () => {
    expect(resolveTheme({ now: madrid(2026, 11, 20), remote: 'christmas' })).toBe('christmas');
    expect(resolveTheme({ now: madrid(2026, 11, 20), remote: null })).toBe('autumn');
  });

  it('manual override beats remote', () => {
    expect(resolveTheme({ now: madrid(2026, 11, 20), override: 'summer', remote: 'halloween' })).toBe('summer');
  });

  it('falls back to default when nothing applies', () => {
    expect(resolveTheme({ now: madrid(2026, 4, 10) })).toBe('default');
  });
});

describe('parseRemoteOverride', () => {
  const now = madrid(2026, 12, 15);

  it('forces a valid theme, accepting the legacy alias', () => {
    expect(parseRemoteOverride({ force: 'halloween' }, now)).toBe('halloween');
    expect(parseRemoteOverride({ force: 'Kiroween' }, now)).toBe('halloween');
  });

  it('treats until as inclusive in Europe/Madrid', () => {
    expect(parseRemoteOverride({ force: 'halloween', until: '2026-12-15' }, now)).toBe('halloween');
    expect(parseRemoteOverride({ force: 'halloween', until: '2026-12-14' }, now)).toBeNull();
    // 23:30 UTC on the 15th is already the 16th in Madrid.
    expect(parseRemoteOverride({ force: 'halloween', until: '2026-12-15' }, new Date('2026-12-15T23:30:00Z'))).toBeNull();
  });

  it('returns null for cleared, unknown or malformed files', () => {
    expect(parseRemoteOverride({ force: null }, now)).toBeNull();
    expect(parseRemoteOverride({ force: 'auto' }, now)).toBeNull();
    expect(parseRemoteOverride({ force: 'spooky' }, now)).toBeNull();
    expect(parseRemoteOverride({ force: 'halloween', until: 'soon' }, now)).toBeNull();
    expect(parseRemoteOverride({ force: 'halloween', until: 20261231 }, now)).toBeNull();
    expect(parseRemoteOverride('halloween', now)).toBeNull();
    expect(parseRemoteOverride(null, now)).toBeNull();
  });
});

describe('effective theme calendar of a whole year', () => {
  // [first day, last day, theme] as MM-DD; fails if any window in config/themes.ts moves.
  const CALENDAR: Array<[string, string, string]> = [
    ['01-01', '01-06', 'christmas'],
    ['01-07', '03-19', 'winter'],
    ['03-20', '06-20', 'default'],
    ['06-21', '09-21', 'summer'],
    ['09-22', '10-17', 'autumn'],
    ['10-18', '11-02', 'halloween'],
    ['11-03', '12-07', 'autumn'],
    ['12-08', '12-31', 'christmas'],
  ];

  for (const year of [2027, 2028]) {
    it(`resolves every day of ${year} (${year === 2028 ? 'leap' : 'non-leap'} year) to the expected theme`, () => {
      const actual: Array<[string, string]> = [];
      for (let time = Date.UTC(year, 0, 1, 12); new Date(time).getUTCFullYear() === year; time += 86_400_000) {
        actual.push([new Date(time).toISOString().slice(5, 10), themeForDate(new Date(time))]);
      }
      const expected = actual.map(([monthDay]) => {
        const [, , theme] = CALENDAR.find(([from, to]) => monthDay >= from && monthDay <= to)!;
        return [monthDay, theme];
      });
      expect(actual).toEqual(expected);
      expect(actual).toHaveLength(year === 2028 ? 366 : 365);
    });
  }
});

import { describe, expect, it } from 'vitest';
import { currentYearInSpain, eventsInYear, groupEventsInYear, yearEventTotal } from '../src/lib/events';
import { tCount, switchLocalePath, t } from '../src/lib/i18n';
import type { CommunityEvent } from '../src/lib/types';

const at = (startDate: string, timezone = 'Europe/Madrid') => ({ startDate, timezone }) as CommunityEvent;

describe('eventsInYear', () => {
  it('counts only events starting in the given year', () => {
    const snapshot = { events: [at('2026-01-15T19:30:00.000Z'), at('2026-11-20T18:00:00.000Z'), at('2025-12-10T18:00:00.000Z'), at('2027-02-01T18:00:00.000Z')] };
    expect(eventsInYear(snapshot, 2026)).toBe(2);
    expect(eventsInYear(snapshot, 2025)).toBe(1);
    expect(eventsInYear(snapshot, 2024)).toBe(0);
  });

  it('returns 0 for an empty snapshot', () => {
    expect(eventsInYear({ events: [] }, 2026)).toBe(0);
  });

  it('uses the event time zone at the year boundary', () => {
    expect(eventsInYear({ events: [at('2025-12-31T23:30:00.000Z')] }, 2026)).toBe(1);
  });
});

describe('groupEventsInYear', () => {
  const event = (userGroupId: string, startDate: string, status: string) => ({ userGroupId, startDate, status, timezone: 'Europe/Madrid' }) as CommunityEvent;
  const snapshot = {
    events: [
      event('madrid', '2026-03-10T18:00:00.000Z', 'PAST'),
      event('madrid', '2026-12-10T18:00:00.000Z', 'AUTO_PUBLISHED'),
      event('madrid', '2026-04-10T18:00:00.000Z', 'CANCELLED'),
      event('madrid', '2026-05-10T18:00:00.000Z', 'PENDING_REVIEW'),
      event('madrid', '2025-03-10T18:00:00.000Z', 'PAST'),
      event('sevilla', '2026-03-10T18:00:00.000Z', 'PAST'),
    ],
  };

  it('counts held and announced events of one group in the year', () => {
    expect(groupEventsInYear(snapshot, 'madrid', 2026)).toBe(2);
    expect(groupEventsInYear(snapshot, 'sevilla', 2026)).toBe(1);
  });

  it('returns 0 for a group without events', () => {
    expect(groupEventsInYear(snapshot, 'galicia', 2026)).toBe(0);
  });
});

describe('yearEventTotal', () => {
  const snapshot = { events: [at('2026-01-15T19:30:00.000Z'), at('2026-11-20T18:00:00.000Z')] };
  const editions = [
    { date: '2026-10-17', url: 'https://2026.awscommunity.es' },
    { date: '2025-11-15', url: 'https://2025.awscommunity.es' },
    { url: 'https://2023.awscommunity.es' },
  ];

  it('adds the Community Day edition held in the year', () => {
    expect(yearEventTotal(snapshot, editions, 2026)).toBe(3);
  });

  it('counts only the User Group events when no edition falls in the year', () => {
    expect(yearEventTotal(snapshot, [editions[1]], 2026)).toBe(2);
  });

  it('ignores editions without a date', () => {
    expect(yearEventTotal({ events: [] }, [editions[2]], 2023)).toBe(0);
  });

  it('counts the edition of another year for that year only', () => {
    expect(yearEventTotal(snapshot, editions, 2025)).toBe(1);
  });

  it('returns 0 for an empty snapshot and no editions', () => {
    expect(yearEventTotal({ events: [] }, [], 2026)).toBe(0);
  });

  it('does not double count a Community Day already in the snapshot', () => {
    const withCommunityDay = { events: [...snapshot.events, { ...at('2026-10-17T08:00:00.000Z'), url: 'https://2026.awscommunity.es/agenda' } as CommunityEvent] };
    expect(yearEventTotal(withCommunityDay, editions, 2026)).toBe(3);
  });
});

describe('currentYearInSpain', () => {
  it('flips at Spanish midnight, not at UTC midnight', () => {
    expect(currentYearInSpain(new Date('2026-12-31T22:59:00.000Z'))).toBe(2026);
    expect(currentYearInSpain(new Date('2026-12-31T23:00:00.000Z'))).toBe(2027);
  });
});

describe('hero events stat copy', () => {
  it('pluralizes in both languages', () => {
    expect(tCount('es', 'heroStatEvents', 36, { count: 36, year: 2026 })).toBe('36 eventos en 2026');
    expect(tCount('es', 'heroStatEvents', 1, { count: 1, year: 2026 })).toBe('1 evento en 2026');
    expect(tCount('en', 'heroStatEvents', 36, { count: 36, year: 2026 })).toBe('36 events in 2026');
    expect(tCount('en', 'heroStatEvents', 1, { count: 1, year: 2026 })).toBe('1 event in 2026');
  });
});

describe('language chip', () => {
  it('has a label per language and keeps the route when switching', () => {
    expect(t('es', 'languageChip', { language: 'Español' })).toBe('Idioma: Español');
    expect(t('en', 'languageChip', { language: 'English' })).toBe('Language: English');
    expect(switchLocalePath('/events', 'en')).toBe('/en/events');
    expect(switchLocalePath('/en/user-groups/madrid/', 'es')).toBe('/user-groups/madrid/');
  });
});

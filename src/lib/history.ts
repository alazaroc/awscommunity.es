// Presentation helpers for event history, shared by the static HTML and the
// browser refresh so both always render the same values.

import type { CommunityEvent } from './types';
import { eventYear, groupByMonth } from './events';

import type { Locale } from './i18n';
import { canonicalCity } from './city';

export const SITE_TIMEZONE = 'Europe/Madrid';

/** Current calendar year in the site's time zone. */
export function currentYear(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: SITE_TIMEZONE }).format(now));
}

/** Splits a newest-first history into years, preserving order. */
export function historyByYear(events: CommunityEvent[]): { year: number; events: CommunityEvent[] }[] {
  const years: { year: number; events: CommunityEvent[] }[] = [];
  for (const event of events) {
    const year = eventYear(event);
    const current = years.at(-1);
    if (current?.year === year) current.events.push(event);
    else years.push({ year, events: [event] });
  }
  return years;
}

export interface ArchiveYear {
  year: number;
  count: number;
  months: { label: string; events: CommunityEvent[] }[];
}

/** Newest-first events split into years and, inside each year, months. Nothing ages out: every year stays. */
export function archiveByYear(events: CommunityEvent[], locale: Locale = 'es'): ArchiveYear[] {
  return historyByYear(events).map(({ year, events: yearEvents }) => ({
    year,
    count: yearEvents.length,
    months: groupByMonth(yearEvents, locale),
  }));
}

/** A year with more events than this starts folded: the page opens on the announced events, not on a long list. */
export const FOLDED_YEAR_MIN_EVENTS = 13;

/** Whether a year of the held-events history is open before the visitor touches it. */
export const yearStartsOpen = (eventCount: number): boolean => eventCount < FOLDED_YEAR_MIN_EVENTS;

/** City as the site writes it: one spelling per place (see canonicalCity). */
export const cityLabel = canonicalCity;

/** On a group's own page the group's city is implied, so only events held elsewhere name their city. */
export const showsCity = (eventCity: string, groupCity?: string): boolean => !groupCity || canonicalCity(eventCity) !== canonicalCity(groupCity);

export const shortDate = (event: CommunityEvent, locale: Locale = 'es') => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
  day: 'numeric', month: 'short', timeZone: event.timezone,
}).format(new Date(event.startDate)).replace('.', '');

export const dayOfMonth = (event: CommunityEvent, locale: Locale = 'es') => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
  day: '2-digit', timeZone: event.timezone,
}).format(new Date(event.startDate));

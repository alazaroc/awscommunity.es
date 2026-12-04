// AWS Community Day Spain as an event of its own, so it shows up (highlighted) in the same lists as the
// User Group events. The editions live in config/community-day.ts; nothing here is scraped or invented.

import type { CommunityEvent, EventsSnapshot } from './types';
import { localeTag, type Locale } from './i18n';

export const COMMUNITY_DAY_ID = 'community-day';
const SITE_TIMEZONE = 'Europe/Madrid';

/** Minimal shape of a dated Community Day edition (see `communityDayEventEditions`). */
export interface CommunityDayEdition {
  year: number;
  location: string;
  date?: string;
  url: string;
  userGroupId?: string;
}

/** True for the national Community Day, whether it is ours or a User Group's own listing of it. */
export const isCommunityDayEvent = (event: Pick<CommunityEvent, 'userGroupId' | 'title'>): boolean =>
  event.userGroupId === COMMUNITY_DAY_ID || /aws community day/i.test(event.title);

/** Calendar day (YYYY-MM-DD) of an instant in Spain. */
export const madridDay = (iso: string): string => new Intl.DateTimeFormat('en-CA', { timeZone: SITE_TIMEZONE }).format(new Date(iso));

/** "17 de octubre de 2026" for a YYYY-MM-DD edition date; empty when the edition has none. */
export const editionDate = (date: string | undefined, locale: Locale = 'es'): string =>
  date ? new Intl.DateTimeFormat(localeTag(locale), { day: 'numeric', month: 'long', year: 'numeric', timeZone: SITE_TIMEZONE }).format(new Date(`${date}T12:00:00Z`)) : '';

/** The next edition, once its city is announced; undefined before that. Drives the site-wide notice. */
export function announcedCommunityDay<T extends { year: number; location?: string }>(next: T): (T & { location: string }) | undefined {
  return next.location?.trim() ? (next as T & { location: string }) : undefined;
}

/** One all-day event per edition that has a known date and city. `asGroupId` files them under a User Group instead of the national listing. */
export function communityDayEvents(editions: readonly CommunityDayEdition[], asGroupId?: string): CommunityEvent[] {
  return editions
    .filter((edition) => edition.date && edition.location)
    .map((edition) => {
      // Noon UTC falls on the same calendar day in Spain all year, so the date never shifts.
      const startDate = `${edition.date}T12:00:00.000Z`;
      return {
        id: `${COMMUNITY_DAY_ID}:${edition.year}`,
        sourceId: `${COMMUNITY_DAY_ID}:${edition.year}`,
        source: 'manual',
        userGroupId: asGroupId ?? COMMUNITY_DAY_ID,
        title: `AWS Community Day Spain ${edition.year}`,
        startDate,
        timezone: SITE_TIMEZONE,
        city: edition.location,
        url: edition.url,
        status: 'MANUAL',
        firstSeen: startDate,
        lastSeen: startDate,
        contentHash: '',
        allDay: true,
      } satisfies CommunityEvent;
    });
}

/**
 * Adds the Community Day editions to a snapshot, unless the snapshot already lists that day's event
 * (for example the Galicia group's own Meetup page for it), so it is never shown twice.
 */
export function withCommunityDay(snapshot: EventsSnapshot, editions: readonly CommunityDayEdition[]): EventsSnapshot {
  const listed = new Set(snapshot.events.filter((event) => isCommunityDayEvent(event)).map((event) => madridDay(event.startDate)));
  const missing = communityDayEvents(editions).filter((event) => !listed.has(madridDay(event.startDate)));
  return missing.length ? { ...snapshot, events: [...snapshot.events, ...missing] } : snapshot;
}

/**
 * The snapshot as each User Group sees it: an edition also counts as an event of the group of its host city
 * (highlighted by its title, like in the national lists). The co-listings of that day on other groups' Meetup
 * pages are left out of their views, and the host's own listing, when it has one, is not repeated.
 */
export function withHostedCommunityDay(snapshot: EventsSnapshot, editions: readonly CommunityDayEdition[]): EventsSnapshot {
  // Many groups co-list the national event on their own Meetup page, but it belongs to the host city only.
  const hostByDay = new Map(editions.filter((edition) => edition.date && edition.userGroupId).map((edition) => [edition.date as string, edition.userGroupId as string]));
  const kept = snapshot.events.filter((event) => {
    if (!isCommunityDayEvent(event) || event.userGroupId === COMMUNITY_DAY_ID) return true;
    const host = hostByDay.get(madridDay(event.startDate));
    return !host || host === event.userGroupId;
  });
  // Per host group: another group's listing of the same day does not stand in for the host's own entry.
  const listed = new Set(kept.filter((event) => isCommunityDayEvent(event)).map((event) => `${event.userGroupId}|${madridDay(event.startDate)}`));
  const hosted = editions
    .filter((edition) => edition.userGroupId)
    .flatMap((edition) => communityDayEvents([edition], edition.userGroupId))
    .filter((event) => !listed.has(`${event.userGroupId}|${madridDay(event.startDate)}`));
  return hosted.length || kept.length !== snapshot.events.length ? { ...snapshot, events: [...kept, ...hosted] } : snapshot;
}

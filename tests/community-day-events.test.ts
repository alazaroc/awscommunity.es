import { describe, expect, it } from 'vitest';
import { announcedCommunityDay, communityDayEvents, isCommunityDayEvent, withCommunityDay, withHostedCommunityDay } from '../src/lib/community-day-events';
import { archiveEvents, groupEventsInYear, pastEvents, upcomingEvents, yearEventTotal } from '../src/lib/events';
import type { CommunityEvent, EventsSnapshot } from '../src/lib/types';

const editions = [
  { year: 2026, location: 'Santiago de Compostela', date: '2026-10-17', url: 'https://2026.awscommunity.es' },
  { year: 2023, location: 'Barcelona', url: 'https://2023.awscommunity.es' },
];

const meetupEvent = (overrides: Partial<CommunityEvent> = {}): CommunityEvent => ({
  id: 'meetup:316794503',
  sourceId: 'meetup:316794503',
  source: 'meetup-public-page',
  userGroupId: 'galicia',
  title: 'AWS Community Day 2026',
  startDate: '2026-10-17T07:00:00.000Z',
  timezone: 'Europe/Madrid',
  city: 'Santiago de Compostela',
  url: 'https://www.meetup.com/aws-ug-galicia/events/316794503/',
  status: 'PAST',
  firstSeen: '2026-10-01T00:00:00.000Z',
  lastSeen: '2026-10-01T00:00:00.000Z',
  contentHash: 'hash',
  ...overrides,
});

const snapshot = (events: CommunityEvent[] = []): EventsSnapshot => ({ generatedAt: '2026-11-10T07:00:00.000Z', events });
const now = new Date('2026-12-03T12:00:00.000Z');

describe('Community Day as an event', () => {
  it('turns each dated edition into an all-day event in its own city', () => {
    const [event, ...rest] = communityDayEvents(editions);
    expect(rest).toEqual([]);
    expect(event).toMatchObject({ title: 'AWS Community Day Spain 2026', city: 'Santiago de Compostela', allDay: true, url: 'https://2026.awscommunity.es' });
  });

  it('lists the edition among the events held, on the right Spanish day', () => {
    const [held] = pastEvents(withCommunityDay(snapshot(), editions), now);
    expect(held.title).toBe('AWS Community Day Spain 2026');
    expect(held.startDate.slice(0, 10)).toBe('2026-10-17');
  });

  it('does not list it twice when a User Group already has the event on that day', () => {
    const merged = withCommunityDay(snapshot([meetupEvent()]), editions);
    expect(merged.events).toHaveLength(1);
    expect(pastEvents(merged, now).filter(isCommunityDayEvent)).toHaveLength(1);
  });

  it('counts the edition once in the year total, with or without the group listing', () => {
    expect(yearEventTotal(snapshot(), editions, 2026)).toBe(1);
    expect(yearEventTotal(snapshot([meetupEvent()]), editions, 2026)).toBe(1);
  });

  it('shows an announced future edition as upcoming', () => {
    const future = [...editions, { year: 2027, location: 'Valencia', date: '2027-10-16', url: 'https://2027.awscommunity.es' }];
    expect(upcomingEvents(withCommunityDay(snapshot(), future), now).map((event) => event.title)).toEqual(['AWS Community Day Spain 2027']);
  });

  it('recognises a User Group listing of the Community Day by its title', () => {
    expect(isCommunityDayEvent(meetupEvent())).toBe(true);
    expect(isCommunityDayEvent(meetupEvent({ title: 'Serverless meetup' }))).toBe(false);
  });
});

describe('announcedCommunityDay', () => {
  it('shows the notice only once the next edition has a city', () => {
    expect(announcedCommunityDay({ year: 2027 })).toBeUndefined();
    expect(announcedCommunityDay({ year: 2027, location: '  ' })).toBeUndefined();
    expect(announcedCommunityDay({ year: 2027, location: 'Valencia' })).toEqual({ year: 2027, location: 'Valencia' });
  });
});

describe('Community Day as an event of its host User Group', () => {
  const hosted = [
    { year: 2025, location: 'Zaragoza', date: '2025-11-15', url: 'https://2025.awscommunity.es', userGroupId: 'zaragoza' },
    { year: 2026, location: 'Santiago de Compostela', date: '2026-10-17', url: 'https://2026.awscommunity.es', userGroupId: 'galicia' },
    { year: 2023, location: 'Barcelona', date: '2023-09-23', url: 'https://2023.awscommunity.es' },
  ];

  it('files each edition under the group of its host city, and only there', () => {
    const view = withHostedCommunityDay(snapshot(), hosted);
    const titles = (groupId: string) => archiveEvents(view, now, groupId).map((event) => event.title);
    expect(titles('zaragoza')).toEqual(['AWS Community Day Spain 2025']);
    expect(titles('galicia')).toEqual(['AWS Community Day Spain 2026']);
    expect(titles('madrid')).toEqual([]);
    expect(groupEventsInYear(view, 'zaragoza', 2025)).toBe(1);
  });

  it('does not repeat the edition when the group already lists it', () => {
    const view = withHostedCommunityDay(snapshot([meetupEvent()]), hosted);
    expect(archiveEvents(view, now, 'galicia')).toHaveLength(1);
  });

  it('leaves the national event out of the groups that only co-list it', () => {
    const madridListing = meetupEvent({ id: 'meetup:1', sourceId: 'meetup:1', userGroupId: 'madrid', title: '3º AWS Community Day', startDate: '2025-11-15T08:00:00.000Z' });
    const view = withHostedCommunityDay(snapshot([madridListing]), hosted);
    expect(archiveEvents(view, now, 'madrid')).toEqual([]);
    expect(archiveEvents(view, now, 'zaragoza').map((event) => event.title)).toEqual(['AWS Community Day Spain 2025']);
  });

  it('keeps the host entry when only another group lists that day', () => {
    const elsewhere = meetupEvent({ userGroupId: 'barcelona', startDate: '2026-10-17T07:00:00.000Z' });
    const view = withHostedCommunityDay(snapshot([elsewhere]), hosted);
    expect(archiveEvents(view, now, 'galicia').map((event) => event.title)).toEqual(['AWS Community Day Spain 2026']);
  });

  it('highlights it like in the national lists', () => {
    const [event] = archiveEvents(withHostedCommunityDay(snapshot(), hosted), now, 'zaragoza');
    expect(isCommunityDayEvent(event)).toBe(true);
  });
});

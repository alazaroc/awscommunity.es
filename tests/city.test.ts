import { describe, expect, it } from 'vitest';
import { canonicalCity } from '../src/lib/city';
import { showsCity } from '../src/lib/history';
import { filterEvents } from '../src/lib/events';
import type { CommunityEvent } from '../src/lib/types';

describe('canonicalCity', () => {
  it.each([
    ['Alacant', 'Alicante'], ['València', 'Valencia'], ['MADRID', 'Madrid'], ['madrid', 'Madrid'],
    ['Bilbo', 'Bilbao'], ['Palma', 'Palma de Mallorca'],
    ['Burjassot', 'Valencia'], ['Inca', 'Palma de Mallorca'], ['Las Palmas de Gran Canaria', 'Las Palmas'], ['  Valencia ', 'Valencia'],
  ])('writes %s as %s', (raw, expected) => expect(canonicalCity(raw)).toBe(expected));

  it('keeps other cities as they are', () => {
    expect(canonicalCity('Santiago de Compostela')).toBe('Santiago de Compostela');
    expect(canonicalCity('Málaga')).toBe('Málaga');
    expect(canonicalCity('Andorra la Vella')).toBe('Andorra la Vella');
  });
});

describe('city filter', () => {
  const event = (city: string): CommunityEvent => ({
    id: city, sourceId: city, source: 'meetup-public-page', userGroupId: 'g', title: 't', startDate: '2026-01-01T10:00:00Z',
    timezone: 'Europe/Madrid', city, status: 'PAST', url: 'https://example.com/e',
  } as CommunityEvent);

  it('matches every spelling of the same city', () => {
    const events = [event('Alacant'), event('Alicante'), event('Madrid')];
    expect(filterEvents(events, { city: 'Alicante' })).toHaveLength(2);
  });
});

describe('showsCity', () => {
  it('names every city outside a group page', () => expect(showsCity('Madrid')).toBe(true));
  it('hides the group city, whatever its spelling', () => {
    expect(showsCity('Alacant', 'Alicante')).toBe(false);
    expect(showsCity('Burjassot', 'Valencia')).toBe(false);
  });
  it('keeps events held elsewhere', () => expect(showsCity('Gijón', 'Madrid')).toBe(true));
});

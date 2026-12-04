import { describe, expect, it } from 'vitest';
import { communityDay, communityDayEditions, communityDayEventEditions, validateCommunityDay } from '../config/community-day';

describe('Community Day configuration', () => {
  it('is valid as shipped', () => {
    expect(validateCommunityDay(communityDay)).toEqual([]);
  });

  it('describes an unannounced edition without inventing details', () => {
    expect(communityDay.location).toBeUndefined();
    expect(communityDay.date).toBeUndefined();
    expect(communityDay.url).toBeUndefined();
  });

  it('lists only past editions as events until the next one has a city, a date and a website', () => {
    expect(communityDayEventEditions()).toEqual(communityDayEditions);
    expect(communityDayEventEditions({ year: 2027, url: 'https://2027.awscommunity.es' })).toEqual(communityDayEditions);
    const announced = { year: 2027, location: 'Valencia', date: '2027-10-16', url: 'https://2027.awscommunity.es' };
    expect(communityDayEventEditions(announced)[0]).toEqual(announced);
  });

  it('rejects a website that is not an absolute https URL and a malformed date', () => {
    expect(validateCommunityDay({ year: 2027, url: 'not-a-url' })).toContain('url must be absolute');
    expect(validateCommunityDay({ year: 2027, url: 'http://2027.awscommunity.es' })).toContain('url must be https');
    expect(validateCommunityDay({ year: 2027, date: '17/10/2027' })).toContain('date must be YYYY-MM-DD');
  });
});

import { describe, expect, it } from 'vitest';
import { userGroups } from '../config/user-groups';
import { groupChannels, groupLocation } from '../src/lib/groups';

const labels = { website: 'Web oficial', meetup: 'Meetup' };

describe('group card helpers', () => {
  it('collapses a website that is the same Meetup page into one link', () => {
    const channels = groupChannels({
      website: 'https://www.meetup.com/es-ES/awszgz/',
      meetupUrl: 'https://www.meetup.com/awszgz',
    }, labels);
    expect(channels).toEqual([{ label: 'Meetup', url: 'https://www.meetup.com/awszgz' }]);
  });

  it('keeps a distinct official website next to Meetup', () => {
    const channels = groupChannels({ website: 'https://example.org', meetupUrl: 'https://www.meetup.com/x/' }, labels);
    expect(channels.map((channel) => channel.label)).toEqual(['Meetup', 'Web oficial']);
  });

  it('never repeats a link for any configured group', () => {
    for (const group of userGroups) {
      const urls = groupChannels(group, labels).map((channel) => channel.url);
      expect(new Set(urls).size, group.id).toBe(urls.length);
    }
  });

  it('does not repeat the place when city and region match', () => {
    expect(groupLocation({ city: 'Galicia', region: 'Galicia' })).toBe('Galicia');
    expect(groupLocation({ city: 'Málaga', region: 'Andalucía' })).toBe('Málaga, Andalucía');
  });
});

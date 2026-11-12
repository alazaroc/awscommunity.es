// Presentation helpers for User Group cards, shared by the Spanish and English pages.

import type { UserGroup } from './types';

export interface GroupChannel {
  label: string;
  url: string;
}

const normalizeUrl = (value: string) => {
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/^\/[a-z]{2}-[A-Z]{2}(?=\/)/, '').replace(/\/+$/, '');
    return `${url.hostname.replace(/^www\./, '')}${path}`.toLowerCase();
  } catch {
    return value;
  }
};

const isMeetup = (value: string) => {
  try { return new URL(value).hostname.endsWith('meetup.com'); } catch { return false; }
};

/** "City, Region", or just the city when both are the same place. */
export const groupLocation = (group: Pick<UserGroup, 'city' | 'region'>) =>
  group.city === group.region ? group.city : `${group.city}, ${group.region}`;

/**
 * Public channels of a group without duplicates. A group whose website is its Meetup page
 * gets a single "Meetup" link instead of two links to the same place.
 */
export function groupChannels(
  group: Pick<UserGroup, 'website' | 'meetupUrl'>,
  labels: { website: string; meetup: string },
): GroupChannel[] {
  const channels: GroupChannel[] = [];
  const seen = new Set<string>();
  const add = (url: string | undefined, label: string) => {
    if (!url) return;
    const key = normalizeUrl(url);
    if (seen.has(key)) return;
    seen.add(key);
    channels.push({ label, url });
  };
  add(group.meetupUrl, labels.meetup);
  add(group.website, isMeetup(group.website) ? labels.meetup : labels.website);
  return channels;
}

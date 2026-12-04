// AWS Community Day Spain is organised on its own websites, one per edition. This site never manages the event:
// it only points to those websites. Lifecycle of the data below:
//   1. Until the next edition publishes its website, `communityDay` has only the `year`.
//   2. When it does, add its `url` (and the `location` and `date` once announced); the home page then links to it.
//   3. After the event, move it to the top of `communityDayEditions` and set `communityDay` to the following year.

export interface CommunityDayEdition {
  year: number;
  location: string;
  date?: string;
  url: string;
  /** Id (config/user-groups.ts) of the User Group of the host city: the edition also shows up as one of its events. */
  userGroupId?: string;
}

export interface NextCommunityDay {
  year: number;
  location?: string;
  date?: string;
  /** The edition's own website. Unset until it exists. */
  url?: string;
  /** Id of the User Group of the host city, once known. */
  userGroupId?: string;
}

export const communityDay: NextCommunityDay = {
  year: 2027,
};

/** Past editions, newest first. `date` is YYYY-MM-DD in the Spanish calendar. */
export const communityDayEditions: CommunityDayEdition[] = [
  { year: 2026, location: 'Santiago de Compostela', date: '2026-10-17', url: 'https://2026.awscommunity.es', userGroupId: 'galicia' },
  { year: 2025, location: 'Zaragoza', date: '2025-11-15', url: 'https://2025.awscommunity.es', userGroupId: 'zaragoza' },
  { year: 2024, location: 'Gijón', date: '2024-10-19', url: 'https://2024.awscommunity.es', userGroupId: 'asturias' },
  { year: 2023, location: 'Barcelona', date: '2023-09-23', url: 'https://2023.awscommunity.es', userGroupId: 'barcelona' },
];

/** Editions that count as events in the lists: the past ones plus the next one once its city, date and website are known. */
export function communityDayEventEditions(
  next: NextCommunityDay = communityDay,
  past: readonly CommunityDayEdition[] = communityDayEditions,
): CommunityDayEdition[] {
  const announced = next.location && next.date && next.url
    ? [{ year: next.year, location: next.location, date: next.date, url: next.url, userGroupId: next.userGroupId }]
    : [];
  return [...announced, ...past];
}

export function validateCommunityDay(next: NextCommunityDay): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(next.year) || next.year < 2023) errors.push('year must be a valid edition year');
  if (next.url) {
    try {
      if (new URL(next.url).protocol !== 'https:') errors.push('url must be https');
    } catch {
      errors.push('url must be absolute');
    }
  }
  if (next.date && !/^\d{4}-\d{2}-\d{2}$/.test(next.date)) errors.push('date must be YYYY-MM-DD');
  return errors;
}

// Read-only quality audit of the event history. It only reports entries that deserve a human
// look; it never edits, hides or deletes anything. Rules are deterministic and explainable.

import type { CommunityEvent } from './types';

export type AuditReason =
  | 'placeholder-title'
  | 'provisional-status'
  | 'duplicate-url'
  | 'duplicate-same-day'
  | 'similar-title-nearby'
  | 'missing-venue'
  | 'community-day-listing';

export interface AuditFinding {
  eventId: string;
  userGroupId: string;
  title: string;
  startDate: string;
  url: string;
  reason: AuditReason;
  detail: string;
}

const PLACEHOLDER = /^[\s?¿!¡.\-–—]*$|^(pr[oó]ximos?\s+eventos?|upcoming\s+events?|tbd|tba|por\s+(confirmar|anunciar)|test|prueba|borrador|draft)\b|\?\s*$/i;
const PUBLISHED_STATUSES = new Set(['PAST', 'AUTO_PUBLISHED', 'MANUAL']);
const NEARBY_DAYS = 3;

const day = (event: CommunityEvent) => event.startDate.slice(0, 10);
const normalizedTitle = (title: string) =>
  title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const normalizedUrl = (url: string) => url.replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
const daysBetween = (a: CommunityEvent, b: CommunityEvent) =>
  Math.abs(new Date(a.startDate).getTime() - new Date(b.startDate).getTime()) / 86_400_000;

export function auditHistory(events: CommunityEvent[]): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const report = (event: CommunityEvent, reason: AuditReason, detail: string) =>
    findings.push({
      eventId: event.id, userGroupId: event.userGroupId, title: event.title,
      startDate: event.startDate, url: event.url, reason, detail,
    });

  for (const event of events) {
    if (PLACEHOLDER.test(event.title.trim())) report(event, 'placeholder-title', 'The title looks like a placeholder, not an event name.');
    if (!PUBLISHED_STATUSES.has(event.status)) report(event, 'provisional-status', `Status is ${event.status}.`);
    if (!event.venue?.trim()) report(event, 'missing-venue', 'No venue was published for this event.');
    if (/community\s+day/i.test(event.title)) report(event, 'community-day-listing', 'Appears in a User Group history; confirm it belongs there and is not a duplicate of the Community Day archive.');
  }

  const byUrl = new Map<string, CommunityEvent[]>();
  for (const event of events) {
    const key = normalizedUrl(event.url);
    byUrl.set(key, [...(byUrl.get(key) ?? []), event]);
  }
  for (const group of byUrl.values()) {
    if (group.length > 1) for (const event of group) report(event, 'duplicate-url', `${group.length} entries share this URL.`);
  }

  const sameGroup = Map.groupBy(events, (event) => event.userGroupId);
  for (const groupEvents of sameGroup.values()) {
    const sorted = [...groupEvents].sort((a, b) => a.startDate.localeCompare(b.startDate));
    sorted.forEach((event, index) => {
      for (const other of sorted.slice(index + 1)) {
        if (daysBetween(event, other) > NEARBY_DAYS) break;
        if (normalizedUrl(event.url) === normalizedUrl(other.url)) continue;
        if (day(event) === day(other)) {
          report(event, 'duplicate-same-day', `Same group and day as "${other.title}".`);
          report(other, 'duplicate-same-day', `Same group and day as "${event.title}".`);
        } else if (normalizedTitle(event.title) === normalizedTitle(other.title)) {
          report(event, 'similar-title-nearby', `Same title as an entry on ${day(other)}.`);
          report(other, 'similar-title-nearby', `Same title as an entry on ${day(event)}.`);
        }
      }
    });
  }
  return findings;
}

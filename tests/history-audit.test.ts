import { describe, expect, it } from 'vitest';
import { auditHistory } from '../src/lib/history-audit';
import type { CommunityEvent } from '../src/lib/types';

const event = (overrides: Partial<CommunityEvent>): CommunityEvent => ({
  id: 'e1', sourceId: 's1', source: 'meetup-public-page', userGroupId: 'madrid',
  title: 'Serverless en producción', startDate: '2026-03-01T17:00:00.000Z', timezone: 'Europe/Madrid',
  city: 'Madrid', venue: 'Sala A', url: 'https://www.meetup.com/g/events/1/', status: 'PAST',
  firstSeen: '2026-01-01T00:00:00.000Z', lastSeen: '2026-01-01T00:00:00.000Z', contentHash: 'h',
  ...overrides,
});
const reasons = (events: CommunityEvent[]) => auditHistory(events).map((finding) => finding.reason);

describe('history audit', () => {
  it('reports nothing for a complete entry', () => {
    expect(auditHistory([event({})])).toEqual([]);
  });

  it('flags placeholder titles, provisional status and missing venue', () => {
    expect(reasons([event({ title: 'Proximos eventos ?', venue: undefined })]))
      .toEqual(expect.arrayContaining(['placeholder-title', 'missing-venue']));
    expect(reasons([event({ status: 'PENDING_REVIEW' })])).toContain('provisional-status');
  });

  it('does not flag capitals-only titles or capitalised cities', () => {
    expect(auditHistory([event({ title: 'PORRA AWS UG GALICIA', city: 'BARCELONA' })])).toEqual([]);
  });

  it('flags duplicates by URL, same day and repeated nearby title', () => {
    const a = event({ id: 'a', url: 'https://www.meetup.com/g/events/1/' });
    expect(reasons([a, event({ id: 'b', url: 'https://www.meetup.com/g/events/1' })])).toContain('duplicate-url');
    expect(reasons([a, event({ id: 'c', title: 'Otro', url: 'https://www.meetup.com/g/events/2/' })])).toContain('duplicate-same-day');
    expect(reasons([a, event({ id: 'd', startDate: '2026-03-02T17:00:00.000Z', url: 'https://www.meetup.com/g/events/3/' })]))
      .toContain('similar-title-nearby');
  });

  it('does not compare events of different groups', () => {
    expect(auditHistory([event({ id: 'a' }), event({ id: 'b', userGroupId: 'bilbao', url: 'https://www.meetup.com/h/events/9/' })])).toEqual([]);
  });

  it('never removes or alters its input', () => {
    const input = [event({ title: '???' })];
    const copy = structuredClone(input);
    auditHistory(input);
    expect(input).toEqual(copy);
  });
});

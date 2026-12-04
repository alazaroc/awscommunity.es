# Event discovery and moderation

How events are found, validated, published and corrected.

## Automatic discovery
```text
EventBridge Scheduler (21:00 Europe/Madrid, once a day)
  → Discovery Lambda
  → RSS + public JSON-LD pages
  → validation + normalization + deduplication
  → DynamoDB (events, history and reviews)
  → S3 events.json (upcoming and past public events)
  → SNS (new, changed and cancelled events, reviews and errors)
```

DynamoDB keeps past events. `events.json` contains upcoming events with `AUTO_PUBLISHED` or `MANUAL` status plus `PAST` events, which power the event history. Only `AUTO_PUBLISHED` and `MANUAL` events ever become `PAST`, so an event that was pending review is never published just because its date has gone by. Ambiguous, cancelled or pending-review events are not published. The stable identity made of User Group and Meetup ID means a new run updates the same record without duplicating it and preserves `firstSeen`.

HTTP sources use `If-None-Match`, `If-Modified-Since` and a SHA-256 hash. A parser that does not find a title, official URL, explicit date with offset, valid end or consistent organizer fails closed. Already-known future pages are re-queried to detect changes and cancellations; transient failures keep the last valid data and raise alerts.

### Meetup

No GraphQL, OAuth consumers, `__NEXT_DATA__`, internal endpoints or private Meetup APIs are used.

1. `MeetupRssSource` uses the public feed only to discover URLs. `pubDate` is treated as the announcement date and never as the event date.
2. The Lambda visits the canonical public page and processes only its Schema.org `Event` JSON-LD.
3. An event is marked `AUTO_PUBLISHED` only if its ID and slug belong to the configured group, the organizer matches, the dates include a time zone and `eventStatus` is `EventScheduled`. `EventCancelled` removes it from the snapshot.
4. The image stays as an HTTPS URL on a supported public CDN. Speakers are shown only when JSON-LD provides them as `performer` or `speaker`; they are never inferred from free text.
5. Tracked pages are re-validated daily until they finish. Finished records remain in DynamoDB even when they are no longer queried.
6. On first deployment, the backfill walks the visible links on the public past-events page and stores only events since `2026-01-01`. The stored summary reports visible public coverage; it does not claim that Meetup exposed its whole history. Download failures are recorded as `PARTIAL` and retried on the next `backfill` run; only structured information that was downloaded but is ambiguous goes to moderation.

The current configuration enables this flow for all 12 active groups with public Meetup sources. Sevilla was added after its public Meetup feed and canonical event pages were verified; run the normal backfill/discovery workflow before expecting its events in the published snapshot.

### Adding an adapter

1. Implement `EventSource` from [`backend/sources/types.ts`](../backend/sources/types.ts).
2. Return `RawEvent[]`, optional review candidates and a `SourceState`.
3. Add the type to the model and register it in `backend/handlers/discover.ts`.
4. Explicitly decide whether its results are `AUTO_PUBLISHED` or require review.
5. Add parser fixtures and tests, including incomplete input.

Never repair ambiguous content with silent heuristics. V1 does not use LLMs.


## Moderation and manual events
Reviews, exceptions and corrections live in DynamoDB; the backend never modifies Git. The table holds automatic events (`EVENT#`), reviews (`REVIEW#`), administrative corrections (`OVERRIDE#`) and source/backfill state. A correction takes priority when generating `events.json`, while the latest automatic version is still kept for audit.

The private CLI uses AWS credentials and invokes a Lambda with no public URL:

```bash
npm run events:admin -- reviews list
npm run events:admin -- reviews approve <review-id>
npm run events:admin -- reviews dismiss <review-id>
npm run events:admin -- events import-url zaragoza https://www.meetup.com/awszgz/events/316949236/
cat /tmp/verified-event.json | npm run events:admin -- events upsert --stdin
npm run events:admin -- overrides clear <event-id>
```

The `events upsert` JSON is read from stdin and is not stored in the repository. It must include `sourceId`, `userGroupId`, title, dates with time zone, city and an HTTPS URL. To correct a Meetup event keep `sourceId: "meetup:<numeric-id>"`, so the override replaces the same event instead of creating another. Never invent dates or locations: if they cannot be verified, leave the review open or dismiss it.

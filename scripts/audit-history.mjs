#!/usr/bin/env node
// Read-only report of event-history entries that deserve a human review.
// Usage: npm run events:audit [-- path/to/snapshot.json]
// It never changes the snapshot or DynamoDB; decide each case with `events:admin`.
import { readFileSync } from 'node:fs';
import { auditHistory } from '../src/lib/history-audit.ts';

const path = process.argv[2] ?? new URL('../src/data/events.json', import.meta.url);
const snapshot = JSON.parse(readFileSync(path, 'utf8'));
const findings = auditHistory(snapshot.events);

if (findings.length === 0) {
  console.log('No entries need review.');
} else {
  for (const finding of findings) {
    console.log(`${finding.userGroupId.padEnd(11)} ${finding.startDate.slice(0, 10)}  [${finding.reason}] ${finding.title}`);
    console.log(`            ${finding.detail}  ${finding.url}`);
  }
  console.log(`\n${findings.length} finding(s) across ${new Set(findings.map((f) => f.eventId)).size} of ${snapshot.events.length} events. Nothing was modified.`);
}

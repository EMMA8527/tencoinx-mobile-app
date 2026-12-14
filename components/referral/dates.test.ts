import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDay, formatDayTime, spokenDay } from './dates.ts';

// Run: node --test components/referral/dates.test.ts
// Mid-day times, so no time zone moves a date.

const now = new Date(2026, 11, 14, 12, 0);

test('the current year has no year, an earlier one does', () => {
  assert.equal(formatDay(new Date(2026, 11, 12, 12, 0).toISOString(), now), '12 Dec');
  assert.equal(formatDay(new Date(2025, 11, 8, 12, 0).toISOString(), now), '8 Dec 2025');
});

test('date and time in the device zone, with a two-digit clock', () => {
  assert.equal(formatDayTime(new Date(2026, 11, 13, 9, 5).toISOString(), now), '13 Dec, 09:05');
});

test('a screen reader hears the whole date', () => {
  assert.equal(spokenDay(new Date(2025, 0, 3, 12, 0).toISOString()), '3 January 2025');
});

test('an unreadable date is empty, not "Invalid Date"', () => {
  assert.equal(formatDay('not a date', now), '');
  assert.equal(formatDayTime('', now), '');
  assert.equal(spokenDay('x'), '');
});

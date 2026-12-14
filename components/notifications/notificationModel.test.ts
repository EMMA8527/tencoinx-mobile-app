import assert from 'node:assert/strict';
import test from 'node:test';
import {
  READ_IDS_LIMIT,
  dayKey,
  describeNotification,
  groupByDay,
  parseNotifications,
  parseReadIds,
  rememberRead,
} from './notificationModel.ts';

// Run: node --experimental-strip-types --test components/notifications/notificationModel.test.ts

const raw = (id: string, createdAt: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'GENERAL',
  title: `Title ${id}`,
  body: 'Body',
  read: false,
  metaData: {},
  createdAt,
  ...extra,
});

test('describeNotification maps each money event to its list and direction', () => {
  assert.deepEqual(describeNotification({ event: 'deposit.credited' }), {
    kind: 'moneyIn',
    target: { pathname: '/transaction/transactions', params: { category: 'fiat' } },
  });
  assert.equal(describeNotification({ event: 'receive.completed' }).kind, 'moneyIn');
  assert.equal(describeNotification({ event: 'withdraw.failed' }).kind, 'moneyOut');
  assert.equal(describeNotification({ event: 'send.completed' }).kind, 'moneyOut');
  assert.deepEqual(describeNotification({ event: 'crypto.withdraw.completed' }).target?.params, { category: 'crypto' });
  assert.equal(describeNotification({ event: 'crypto.deposit.credited' }).kind, 'moneyIn');
  assert.deepEqual(describeNotification({ event: 'crypto.sell.refunded' }).target?.params, { category: 'trade' });
  assert.equal(describeNotification({ event: 'crypto.buy.initiated' }).kind, 'trade');
});

test('describeNotification sends identity results to verification and leaves unknown shapes without a target', () => {
  assert.deepEqual(describeNotification({ kycLevel: 2, verifiedAt: 'x' }), {
    kind: 'identity',
    target: { pathname: '/kyc-verification/verification' },
  });
  assert.equal(describeNotification({ underReviewAt: 'x' }).kind, 'identity');
  assert.equal(describeNotification({ failedAt: 'x', reason: 'y' }).kind, 'identity');
  assert.deepEqual(describeNotification(null), { kind: 'general', target: null });
  assert.deepEqual(describeNotification({ event: 'something.new' }), { kind: 'general', target: null });
  assert.deepEqual(describeNotification({ event: 42 }), { kind: 'general', target: null });
});

test('parseNotifications sorts newest first and drops rows it cannot show', () => {
  const items = parseNotifications([
    raw('a', '2026-12-10T09:00:00Z'),
    raw('b', '2026-12-12T09:00:00Z', { read: true }),
    raw('no-title', '2026-12-11T09:00:00Z', { title: '  ' }),
    raw('bad-date', 'not a date'),
    { title: 'no id', createdAt: '2026-12-11T09:00:00Z' },
    null,
    'text',
  ]);
  assert.deepEqual(
    items.map((item) => item.id),
    ['b', 'a'],
  );
  assert.equal(items[0].serverRead, true);
  assert.equal(items[1].serverRead, false);
  assert.deepEqual(parseNotifications({ data: [] }), []);
  assert.deepEqual(parseNotifications(undefined), []);
});

test('parseNotifications tolerates a missing body and null metaData', () => {
  const [item] = parseNotifications([raw('a', '2026-12-10T09:00:00Z', { body: undefined, metaData: null })]);
  assert.equal(item.body, '');
  assert.equal(item.target, null);
});

test('groupByDay groups by local calendar day and labels today and yesterday', () => {
  const now = new Date(2026, 11, 14, 15, 0).getTime();
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0).toISOString();
  const items = parseNotifications([
    raw('t1', at(14, 12)),
    raw('t2', at(14, 8)),
    raw('y1', at(13, 23)),
    raw('old', at(8, 10)),
  ]);
  const days = groupByDay(items, now);
  assert.deepEqual(
    days.map((day) => [day.label, day.items.map((item) => item.id)]),
    [
      ['Today', ['t1', 't2']],
      ['Yesterday', ['y1']],
      ['Tue 8 Dec', ['old']],
    ],
  );
  assert.equal(days[0].key, dayKey(now));
});

test('groupByDay adds the year for a day in another year and handles an empty list', () => {
  const now = new Date(2026, 0, 5, 12, 0).getTime();
  const [item] = parseNotifications([raw('a', new Date(2025, 11, 30, 10, 0).toISOString())]);
  const [day] = groupByDay([item], now);
  assert.match(day.label, /2025/);
  assert.deepEqual(groupByDay([], now), []);
});

test('rememberRead keeps the newest ids within the limit and returns the same list when nothing is new', () => {
  const start = ['a', 'b'];
  assert.equal(rememberRead(start, ['a']), start);
  assert.deepEqual(rememberRead(start, ['c', 'a', 'd']), ['a', 'b', 'c', 'd']);
  const many = Array.from({ length: READ_IDS_LIMIT }, (_, i) => `id${i}`);
  const next = rememberRead(many, ['fresh']);
  assert.equal(next.length, READ_IDS_LIMIT);
  assert.equal(next[next.length - 1], 'fresh');
  assert.equal(next.includes('id0'), false);
});

test('parseReadIds reads a stored list and treats anything else as empty', () => {
  assert.deepEqual(parseReadIds('["a","b"]'), ['a', 'b']);
  assert.deepEqual(parseReadIds('["a",1,null]'), ['a']);
  assert.deepEqual(parseReadIds('{"a":1}'), []);
  assert.deepEqual(parseReadIds('not json'), []);
  assert.deepEqual(parseReadIds(null), []);
});

test('a support reply is a support notice, and opens its conversation only with a real ticket id', () => {
  const ticketId = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b7c';
  assert.deepEqual(describeNotification({ event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId }), {
    kind: 'support',
    target: { pathname: '/support/request', params: { id: ticketId } },
  });
  for (const bad of [undefined, 5, 'abc', '/support/request?id=1', `${ticketId}\n`]) {
    assert.deepEqual(describeNotification({ event: 'support.replied', ticketId: bad }), { kind: 'support', target: null });
  }
  const [item] = parseNotifications([raw('n1', '2026-12-14T10:00:00Z', { metaData: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId } })]);
  assert.equal(item.kind, 'support');
  assert.equal(item.target?.pathname, '/support/request');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { describeNotification } from './notificationModel.ts';
import { foregroundText, pushTarget, readPush, staleQueries, supportOnlyTarget } from './pushMessage.ts';

// Run: node --experimental-strip-types --import ./components/transaction/register-ts-imports.mjs --test components/notifications/pushMessage.test.ts

const raw = (...sources: unknown[]) => readPush({ id: 'n1', title: 'Deposit received', body: 'Your deposit was credited.', sources });

test('the event is read from Android data or from the iOS payload', () => {
  assert.equal(raw({ event: 'deposit.credited', reference: 'TCX-1' }).event, 'deposit.credited');
  assert.equal(raw(null, { aps: {}, event: 'crypto.buy.completed' }).event, 'crypto.buy.completed');
});

test('only events the server sends lead anywhere', () => {
  const hostile: unknown[] = [
    undefined, null, 'deposit.credited', 7, [], {}, { event: null }, { event: ['deposit.credited'] }, { event: 'deposit.' },
    { event: 'deposit.credited/../../settings' }, { event: 'Deposit.Credited' }, { event: '__proto__' }, { event: 'constructor' },
    { url: 'https://example.test', route: '/settings', pathname: '/profile/reset-pin' }, { event: 'kyc.approved', kycLevel: 2 },
  ];
  for (const data of hostile) assert.equal(pushTarget(raw(data)), null, JSON.stringify(data));
});

test('extra fields never change where a known event leads', () => {
  const message = raw({ event: 'withdraw.failed', url: 'https://example.test', route: '/settings', params: { category: 'trade' } });
  assert.deepEqual(pushTarget(message), { pathname: '/transaction/transactions', params: { category: 'fiat' } });
});

test('each kind of event opens its own list', () => {
  const category = (event: string) => pushTarget(raw({ event }))?.params?.category;
  assert.equal(category('receive.completed'), 'fiat');
  assert.equal(category('crypto.deposit.credited'), 'crypto');
  assert.equal(category('crypto.withdraw.completed'), 'crypto');
  assert.equal(category('crypto.buy.cancelled'), 'trade');
  assert.equal(category('crypto.sell.failed_after_resume'), 'trade');
});

test('text is flattened and cut, and anything else is dropped', () => {
  const message = readPush({ id: 'n', title: { a: 1 }, body: `Paid\n\n  ${'x'.repeat(500)}`, sources: [] });
  assert.equal(message.title, '');
  assert.equal(message.body.length, 200);
  assert.ok(message.body.startsWith('Paid x') && message.body.endsWith('…'));
});

test('in the app, the body is said; what the customer just did is not repeated', () => {
  assert.equal(foregroundText(raw({ event: 'deposit.credited' })), 'Your deposit was credited.');
  assert.equal(foregroundText(raw({ event: 'withdraw.initiated' })), null);
  assert.equal(foregroundText(readPush({ id: 'n', title: 'Hello', body: null, sources: [] })), 'Hello');
  assert.equal(foregroundText(readPush({ id: 'n', title: null, body: null, sources: [] })), null);
});

test('every push refreshes the list and the balances, and the transactions it touches', () => {
  const keys = (event: string) => staleQueries(raw({ event }).event).map((key) => key[1]);
  assert.deepEqual(keys('unknown'), ['get-notification', 'overview']);
  assert.deepEqual(keys('deposit.credited'), ['get-notification', 'overview', 'pay-transactions']);
  assert.ok(keys('crypto.deposit.credited').includes('withdrawable-assets-query'));
  assert.ok(keys('crypto.sell.completed').includes('pay-transactions'));
  assert.ok(keys('crypto.buy.completed').includes('trade-transactions'));
});

const TICKET = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b7c';

test('a support reply opens its conversation, and only for an id that looks like one of ours', () => {
  assert.deepEqual(pushTarget(raw({ event: 'support.replied', ticketId: TICKET })), { pathname: '/support/request', params: { id: TICKET } });
  assert.deepEqual(pushTarget(raw(null, { aps: {}, event: 'support.replied', ticketId: TICKET.toUpperCase() })), {
    pathname: '/support/request',
    params: { id: TICKET.toUpperCase() },
  });
  for (const ticketId of [undefined, null, 7, '', 'abc', `${TICKET}/../..`, '../settings', ['x'], { id: TICKET }, `${TICKET} `]) {
    assert.equal(pushTarget(raw({ event: 'support.replied', ticketId })), null, JSON.stringify(ticketId));
  }
  // A ticket id on any other event is not a way into a conversation
  assert.notEqual(pushTarget(raw({ event: 'deposit.credited', ticketId: TICKET }))?.pathname, '/support/request');
});

test('a support reply refreshes the requests and the notice, and nothing about money', () => {
  assert.deepEqual(staleQueries(raw({ event: 'support.replied' }).event), [
    ['api', 'get-notification'],
    ['api', 'support'],
  ]);
});

test('money taken back opens the money transactions and refreshes them', () => {
  const message = raw({ event: 'withdraw.recovered', reference: 'WD-1', amount: '5000.00', currency: 'NGN' });
  assert.deepEqual(pushTarget(message), { pathname: '/transaction/transactions', params: { category: 'fiat' } });
  assert.equal(describeNotification({ event: 'withdraw.recovered' }).kind, 'moneyOut');
  assert.ok(staleQueries(message.event).some((key) => key.includes('pay-transactions')));
  assert.equal(foregroundText(message), 'Your deposit was credited.');
});

test('signed in to support only, a tap opens a request or nothing', () => {
  const id = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b01';
  const reply = pushTarget(raw({ event: 'support.replied', ticketId: id }));
  assert.deepEqual(supportOnlyTarget(reply), { pathname: '/support/request', params: { id } });
  for (const event of ['deposit.credited', 'withdraw.recovered', 'crypto.sell.completed']) assert.equal(supportOnlyTarget(pushTarget(raw({ event }))), null);
  assert.equal(supportOnlyTarget({ pathname: '/kyc-verification/verification' }), null);
  assert.equal(supportOnlyTarget(pushTarget(raw({ event: 'support.replied', ticketId: '../settings' }))), null);
});

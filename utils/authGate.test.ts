// Run: node --experimental-strip-types --test utils/authGate.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gateMove, loadsPublicData, type AppSession } from './authGate.ts';

const support: AppSession = { kind: 'support', credential: { scope: 'SUPPORT', token: 't' }, userId: 'u1', firstName: 'Emma', endsAt: 1 };
const full: AppSession = { kind: 'full', userId: 'u1' };
const none: AppSession = { kind: 'none', supportEnded: null };
const move = (session: AppSession, path: string) => gateMove(session, path.split('/').filter(Boolean)).kind;

const CLOSED = [
  '', '(tabs)', '(tabs)/pay', '(tabs)/cards', 'settings', 'notifications', 'profile', 'profile/reset-pin', 'security-safety', 'device-switch', 'pay/fiat-receipt',
  'transaction/transactions', 'crypto/buy', 'support/service-status', 'support', 'auth/login', 'auth/signup', 'auth/support-ended', '+not-found', 'a-screen-added-later',
];
const REQUESTS = ['support/requests', 'support/request', 'support/new'];

test('a support-only sign-in sees help and support and its requests, and nothing else', () => {
  for (const path of ['support/contact-support', ...REQUESTS]) assert.equal(move(support, path), 'stay', path);
  for (const path of CLOSED) assert.equal(move(support, path), 'support', path);
});

test('a full session is as it was', () => {
  for (const path of ['', '(tabs)/pay', 'settings', 'support/contact-support', 'support/service-status', ...REQUESTS]) assert.equal(move(full, path), 'stay', path);
  assert.equal(move(full, 'auth/login'), 'home');
});

test('signed out, the requests lead to the log-in and the ways to reach us stay open', () => {
  for (const path of ['support/contact-support', 'support/service-status', 'security-safety', 'device-switch', 'auth/login', '+not-found']) assert.equal(move(none, path), 'stay', path);
  for (const path of ['', 'settings', 'a-screen-added-later', ...REQUESTS]) assert.equal(move(none, path), 'login', path);
});

test('a support sign-in that ended is told of wherever they were', () => {
  for (const reason of ['expired', 'refused'] as const) {
    const ended: AppSession = { kind: 'none', supportEnded: reason };
    for (const path of ['', 'support/contact-support', ...REQUESTS]) {
      assert.deepEqual(gateMove(ended, path.split('/').filter(Boolean)), { kind: 'supportEnded', reason }, path);
    }
    assert.equal(move(ended, 'auth/support-ended'), 'stay');
    assert.equal(move(ended, 'auth/login'), 'stay');
  }
});

test('nothing moves, and no price is asked for, before the session is known', () => {
  for (const kind of ['opening', 'resuming'] as const) assert.equal(move({ kind }, 'support/request'), 'wait');
  assert.deepEqual([{ kind: 'opening' } as const, support, { kind: 'resuming' } as const, full, none].map(loadsPublicData), [false, false, true, true, true]);
});

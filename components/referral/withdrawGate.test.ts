import assert from 'node:assert/strict';
import test from 'node:test';
import { OFFLINE_REASON, UNKNOWN_BALANCE_REASON, withdrawGate, type GateAvailability } from './withdrawGate.ts';

// Run: node --test components/referral/withdrawGate.test.ts

const allowed: GateAvailability = { allowed: true };
const below: GateAvailability = {
  allowed: false,
  reason: 'below_minimum',
  message: 'The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more.',
};
const unverified: GateAvailability = { allowed: false, reason: 'not_verified', message: 'Verify your identity to withdraw.' };

test('an allowed balance opens Withdraw', () => {
  assert.deepEqual(withdrawGate({ offline: false, summaryPending: false, availability: allowed }), { kind: 'open' });
});

test('the server reason is shown as sent', () => {
  assert.deepEqual(withdrawGate({ offline: false, summaryPending: false, availability: below }), {
    kind: 'blocked',
    message: below.allowed ? '' : below.message,
    verifyIdentity: false,
  });
});

test('only an identity block offers verification', () => {
  const gate = withdrawGate({ offline: false, summaryPending: false, availability: unverified });
  assert.equal(gate.kind === 'blocked' && gate.verifyIdentity, true);
});

test('offline wins over everything, even a cached "allowed": money actions wait for a connection', () => {
  for (const availability of [allowed, below, unverified, null]) {
    assert.deepEqual(withdrawGate({ offline: true, summaryPending: false, availability }), {
      kind: 'blocked',
      message: OFFLINE_REASON,
      verifyIdentity: false,
    });
  }
});

test('a balance that never loaded is loading, then "we could not load it", never open', () => {
  assert.deepEqual(withdrawGate({ offline: false, summaryPending: true, availability: null }), { kind: 'loading' });
  assert.deepEqual(withdrawGate({ offline: false, summaryPending: false, availability: null }), {
    kind: 'blocked',
    message: UNKNOWN_BALANCE_REASON,
    verifyIdentity: false,
  });
});

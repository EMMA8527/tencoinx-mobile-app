import assert from 'node:assert/strict';
import test from 'node:test';
import { createSendAttempts, describeSendError, isRecordedAsFailed } from './sendAttempts.ts';

// Run: node --experimental-strip-types --test components/crypto/transfer/sendAttempts.test.ts

const a = { token: 'USDT', chain: 'tron', address: 'TAbc', amount: '5' };
const b = { ...a, amount: '6' };

function counter() {
  let n = 0;
  return () => `key-${(n += 1)}`;
}

test('every try at one send uses one key, even after editing away and back', () => {
  const attempts = createSendAttempts(counter());
  const first = attempts.keyFor(a);
  assert.equal(attempts.keyFor({ ...a }), first);
  assert.notEqual(attempts.keyFor(b), first);
  assert.equal(attempts.keyFor(a), first);
});

test('any changed detail is another send', () => {
  const attempts = createSendAttempts(counter());
  const keys = [a, { ...a, token: 'USDC' }, { ...a, chain: 'bsc' }, { ...a, address: 'TAbd' }, b].map(attempts.keyFor);
  assert.equal(new Set(keys).size, 5);
});

test('a settled send frees its details for a new one, and only its own', () => {
  const attempts = createSendAttempts(counter());
  const first = attempts.keyFor(a);
  const other = attempts.keyFor(b);
  attempts.settle(a);
  assert.notEqual(attempts.keyFor(a), first);
  assert.equal(attempts.keyFor(b), other);
});

test('only the recorded-as-failed answer asks for a new key', () => {
  assert.equal(isRecordedAsFailed(new Error('This withdrawal did not go through. Please start a new withdrawal.')), true);
  for (const text of ['Incorrect transaction PIN', 'Your previous attempt with this request did not go through. Please try again.']) {
    assert.equal(isRecordedAsFailed(new Error(text)), false);
  }
  assert.equal(isRecordedAsFailed('x'), false);
});

test('only the balance refusal is explained; everything else goes through untouched', () => {
  const low = describeSendError(new Error('Insufficient balance'));
  assert.ok(low instanceof Error && low.message.startsWith('Insufficient balance. '));
  for (const error of [new Error('Incorrect transaction PIN'), Object.assign(new Error('Down'), { status: 500 }), 'x']) {
    assert.equal(describeSendError(error), error);
  }
});

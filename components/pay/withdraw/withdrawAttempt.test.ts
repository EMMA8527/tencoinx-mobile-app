import assert from 'node:assert/strict';
import test from 'node:test';
import { attemptFor, isPinRefusal, refusalSettles } from './withdrawAttempt.ts';

// Run: node --experimental-strip-types --test components/pay/withdraw/withdrawAttempt.test.ts

const keys = () => {
  let next = 0;
  return () => `key-${(next += 1)}`;
};

test('a retry of the same withdrawal keeps its key; another amount or account gets a new one', () => {
  const newKey = keys();
  const first = attemptFor(null, '5000.00', 'a', newKey);
  assert.equal(attemptFor({ ...first, unanswered: true }, '5000.00', 'a', newKey).key, first.key);
  assert.notEqual(attemptFor(first, '5000.01', 'a', newKey).key, first.key);
  assert.notEqual(attemptFor(first, '5000.00', 'b', newKey).key, first.key);
});

test('after no answer, only "did not go through" settles the attempt', () => {
  const attempt = attemptFor(null, '5000.00', 'a', keys());
  const unanswered = { ...attempt, unanswered: true };
  assert.equal(refusalSettles(attempt, 'This exceeds your daily limit'), true);
  assert.equal(refusalSettles(unanswered, 'This exceeds your daily limit'), false);
  assert.equal(refusalSettles(unanswered, 'This withdrawal did not go through. Please start a new withdrawal.'), true);
});

test('PIN refusals stay on the PIN pad', () => {
  assert.equal(isPinRefusal('Incorrect transaction PIN'), true);
  assert.equal(isPinRefusal('Too many incorrect PIN attempts. Try again in 15 minutes.'), true);
  assert.equal(isPinRefusal('Please wait for your previous request to finish.'), true);
  assert.equal(isPinRefusal('Shipping details are missing'), false);
  assert.equal(isPinRefusal('Amount must be between ₦1,000 and ₦2,000,000'), false);
});

test('a hold is never a wrong PIN, even when it names the PIN', () => {
  const hold = 'Withdrawals are locked after a PIN reset. Please try again in 12 hours.';
  assert.equal(isPinRefusal(hold, 403), false);
  assert.equal(isPinRefusal('Withdrawals are locked on new devices. Please try again in 5 hours.', 403), false);
  assert.equal(isPinRefusal('Incorrect transaction PIN', 401), true);
  assert.equal(isPinRefusal('Too many incorrect PIN attempts. Try again in 15 minutes.', 429), true);
});

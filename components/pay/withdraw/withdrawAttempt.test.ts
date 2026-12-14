import assert from 'node:assert/strict';
import test from 'node:test';
import { isPinRefusal, isSameWithdrawal, parseWithdrawAttempt } from './withdrawAttempt.ts';

// Run: node --experimental-strip-types --test components/pay/withdraw/withdrawAttempt.test.ts

const attempt = {
  key: 'k1', sentAt: 1000, amount: '5000.00', accountId: 'a', accountLabel: 'GTBank •• 4821', fee: '50.00', total: '5050.00', feePercent: 1, currencySymbol: '₦',
};

test('another amount or account is another withdrawal; a new fee is not', () => {
  assert.equal(isSameWithdrawal(attempt, { ...attempt, fee: '75.00', total: '5075.00', feePercent: 1.5 }), true);
  assert.equal(isSameWithdrawal(attempt, { ...attempt, amount: '5000.01' }), false);
  assert.equal(isSameWithdrawal(attempt, { ...attempt, accountId: 'b' }), false);
});

test('a stored withdrawal is read back whole or not at all', () => {
  assert.deepEqual(parseWithdrawAttempt({ ...attempt, pin: '1234' }), attempt);
  for (const bad of [null, 'x', { ...attempt, key: undefined }, { ...attempt, amount: 'abc' }, { ...attempt, total: 5050 }]) {
    assert.equal(parseWithdrawAttempt(bad), null);
  }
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
